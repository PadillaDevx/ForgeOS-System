/**
 * openai.fetch.ts
 *
 * Integración con el Usage Dashboard API oficial de OpenAI para consultar
 * el uso de tokens y costos del mes actual.
 *
 * Endpoints utilizados (SOLO lectura de uso — nunca genera texto):
 *   GET https://api.openai.com/v1/organization/usage/completions
 *   GET https://api.openai.com/v1/organization/costs
 *
 * La API key debe tener el permiso "usage dashboard read".
 * Esta función NUNCA lanza excepción — cualquier error se devuelve como
 * UsageData con campos en cero y `error` descriptivo.
 */

import type { UsageData } from '../../../src/services/ai/ai-types'

// ─── Tipos locales de respuesta ───────────────────────────────────────────────

/** Estructura de respuesta del endpoint /v1/organization/usage/completions */
interface OpenAIUsageResponse {
    object: 'page'
    data: Array<{
        object: 'bucket'
        results: Array<{
            input_tokens: number
            output_tokens: number
            num_model_requests: number
        }>
    }>
}

/** Estructura de respuesta del endpoint /v1/organization/costs */
interface OpenAICostsResponse {
    object: 'page'
    data: Array<{
        object: 'bucket'
        results: Array<{
            amount: {
                value: number
                currency: string
            }
        }>
    }>
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const OPENAI_USAGE_URL = 'https://api.openai.com/v1/organization/usage/completions'
const OPENAI_COSTS_URL = 'https://api.openai.com/v1/organization/costs'

// ─── Función principal ────────────────────────────────────────────────────────

/**
 * Consulta el uso de tokens y costos del mes actual en la cuenta API de OpenAI.
 *
 * @param apiKey          - API key del usuario (necesita permiso usage dashboard read).
 *                          Nunca llega desde el renderer; se lee del archivo encriptado.
 * @param monthlyBudgetUsd - Presupuesto mensual en USD configurado por el usuario.
 * @returns Objeto `UsageData` con los datos de uso, o con campos en cero y
 *          `error` descriptivo si la llamada falla (sin lanzar excepción).
 */
export async function fetchOpenAIUsage(apiKey: string, monthlyBudgetUsd: number): Promise<UsageData> {
    try {
        const now = Math.floor(Date.now() / 1000)
        const startOfMonth = Math.floor(
            new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() / 1000,
        )

        const headers = {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        }

        // ── Consulta de tokens usados ──────────────────────────────────────────
        const usageRes = await fetch(
            `${OPENAI_USAGE_URL}?start_time=${startOfMonth}&end_time=${now}&page_size=100`,
            { method: 'GET', headers },
        )

        if (!usageRes.ok) {
            return buildErrorUsage(mapHttpError(usageRes.status, usageRes.statusText), monthlyBudgetUsd)
        }

        const usageData = (await usageRes.json()) as OpenAIUsageResponse

        // ── Consulta de costos ─────────────────────────────────────────────────
        const costsRes = await fetch(
            `${OPENAI_COSTS_URL}?start_time=${startOfMonth}&end_time=${now}`,
            { method: 'GET', headers },
        )

        if (!costsRes.ok) {
            return buildErrorUsage(mapHttpError(costsRes.status, costsRes.statusText), monthlyBudgetUsd)
        }

        const costsData = (await costsRes.json()) as OpenAICostsResponse

        // ── Suma de tokens ─────────────────────────────────────────────────────
        let totalTokens = 0
        for (const bucket of usageData.data ?? []) {
            for (const result of bucket.results ?? []) {
                totalTokens += (result.input_tokens ?? 0) + (result.output_tokens ?? 0)
            }
        }

        // ── Suma de costos en USD ──────────────────────────────────────────────
        let currentMonthCostUsd = 0
        for (const bucket of costsData.data ?? []) {
            for (const result of bucket.results ?? []) {
                currentMonthCostUsd += result.amount?.value ?? 0
            }
        }

        // ── Mapeo a UsageData ──────────────────────────────────────────────────
        const percentageUsed =
            monthlyBudgetUsd > 0
                ? Math.min(Math.round((currentMonthCostUsd / monthlyBudgetUsd) * 100), 100)
                : 0

        const resetDate = (() => {
            const d = new Date()
            d.setMonth(d.getMonth() + 1, 1)
            d.setHours(0, 0, 0, 0)
            return d.toISOString()
        })()

        return {
            providerName: 'OpenAI',
            percentageUsed,
            used: Math.round(currentMonthCostUsd * 100) / 100,
            limit: monthlyBudgetUsd,
            remaining: Math.max(0, Math.round((monthlyBudgetUsd - currentMonthCostUsd) * 100) / 100),
            unit: 'usd',
            totalTokens,
            monthlyBudgetUsd,
            resetDate,
            estimatedCost: Math.round(currentMonthCostUsd * 100) / 100,
            lastSync: new Date().toISOString(),
        }
    } catch (error) {
        const message =
            error instanceof Error
                ? `No se pudo conectar con OpenAI: ${error.message}`
                : 'No se pudo conectar con OpenAI: error desconocido.'
        return buildErrorUsage(message, monthlyBudgetUsd)
    }
}

// ─── Helpers privados ─────────────────────────────────────────────────────────

/**
 * Mapea códigos de error HTTP a mensajes descriptivos en español.
 *
 * @param status     - Código de estado HTTP recibido.
 * @param statusText - Texto de estado HTTP recibido.
 */
function mapHttpError(status: number, statusText: string): string {
    if (status === 401 || status === 403) {
        return 'API key sin permisos para Usage API. Necesita: usage dashboard read'
    }
    if (status === 404 || status === 422) {
        return 'Endpoint no disponible para esta cuenta de OpenAI'
    }
    return `Error HTTP ${status}: ${statusText}`
}

/**
 * Construye un UsageData de error con todos los campos numéricos en cero.
 *
 * @param errorMessage    - Descripción del error en español.
 * @param monthlyBudgetUsd - Presupuesto mensual para preservarlo en el objeto de error.
 */
function buildErrorUsage(errorMessage: string, monthlyBudgetUsd: number): UsageData {
    return {
        providerName: 'OpenAI',
        percentageUsed: 0,
        used: 0,
        limit: monthlyBudgetUsd,
        remaining: monthlyBudgetUsd,
        unit: 'usd',
        totalTokens: 0,
        monthlyBudgetUsd,
        lastSync: new Date().toISOString(),
        error: errorMessage,
    }
}
