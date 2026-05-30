/**
 * minimax.fetch.ts
 *
 * Integración con la API de MiniMax para consultar el uso de tokens del plan.
 * Endpoint: GET https://www.minimax.io/v1/token_plan/remains
 * Autenticación: Bearer token (API key del usuario).
 *
 * Esta función NUNCA lanza excepción — cualquier error de red o HTTP se
 * captura y se devuelve como un UsageData con campos en cero y `error` poblado.
 */

import type { UsageData } from '../../../src/services/ai/ai-types'

/**
 * Estructura de la respuesta JSON de MiniMax para el endpoint
 * `GET /v1/token_plan/remains`.
 */
interface MiniMaxRemainsResponse {
    /** Total de tokens del plan contratado. */
    total_tokens: number
    /** Tokens ya consumidos en el período actual. */
    used_tokens: number
    /** Tokens restantes disponibles. */
    remain_tokens: number
}

/** URL del endpoint de uso de MiniMax. */
const MINIMAX_USAGE_URL = 'https://www.minimax.io/v1/token_plan/remains'

/**
 * Consulta el uso de tokens del plan MiniMax para la API key proporcionada.
 *
 * @param apiKey - API key del usuario en MiniMax (nunca llega desde el renderer,
 *   siempre se lee del archivo encriptado en el proceso principal).
 * @returns Objeto `UsageData` con los datos de uso, o con campos en cero y
 *   `error` descriptivo si la llamada falla (sin lanzar excepción).
 */
export async function fetchMiniMaxUsage(apiKey: string): Promise<UsageData> {
    try {
        const response = await fetch(MINIMAX_USAGE_URL, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
        })

        if (!response.ok) {
            return buildErrorUsage(
                `Error HTTP ${response.status}: ${response.statusText}. Verifica que la API key sea válida.`,
            )
        }

        const data = (await response.json()) as MiniMaxRemainsResponse

        const limit = data.total_tokens ?? 0
        const used = data.used_tokens ?? 0
        const remaining = data.remain_tokens ?? 0
        const percentageUsed = limit > 0 ? (used / limit) * 100 : 0

        return {
            providerName: 'MiniMax',
            percentageUsed,
            used,
            limit,
            remaining,
            unit: 'tokens',
            lastSync: new Date().toISOString(),
        }
    } catch (error) {
        const message =
            error instanceof Error
                ? `No se pudo conectar con MiniMax: ${error.message}`
                : 'No se pudo conectar con MiniMax: error desconocido.'
        return buildErrorUsage(message)
    }
}

/**
 * Construye un UsageData de error con todos los campos numéricos en cero.
 *
 * @param errorMessage - Descripción del error en español.
 */
function buildErrorUsage(errorMessage: string): UsageData {
    return {
        providerName: 'MiniMax',
        percentageUsed: 0,
        used: 0,
        limit: 0,
        remaining: 0,
        unit: 'tokens',
        lastSync: new Date().toISOString(),
        error: errorMessage,
    }
}
