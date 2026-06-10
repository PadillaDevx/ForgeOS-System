/**
 * minimax.fetch.ts
 *
 * Integración con la API de MiniMax para consultar el uso del Token Plan.
 *
 * Endpoint oficial (fuente: MiniMax CLI oficial):
 *   GET https://api.minimax.io/v1/api/openplatform/coding_plan/remains   (global)
 *   GET https://api.minimaxi.com/v1/api/openplatform/coding_plan/remains  (China)
 *
 * Autenticación: Bearer <Subscription Key>
 *   ⚠️  Se necesita la SUBSCRIPTION KEY, NO la API Key de pago por uso.
 *   - Global: https://platform.minimax.io/user-center/payment/token-plan
 *   - China:  https://platform.minimaxi.com/user-center/payment/token-plan
 *
 * Formato de respuesta (JSON):
 *   { model_remains: [{ model_name, current_interval_total_count,
 *     current_interval_usage_count (= remaining, misnamed),
 *     current_interval_remaining_percent, ... }] }
 *
 * Para planes basados en tiempo (caso común): current_interval_total_count === 0,
 * usar current_interval_remaining_percent en su lugar.
 *
 * Esta función NUNCA lanza excepción — cualquier error de red o HTTP se
 * captura y se devuelve como un UsageData con campos en cero y `error` poblado.
 */

import type { UsageData } from '../../../src/services/ai/ai-types'

/**
 * Cuota de un modelo individual en la respuesta de MiniMax.
 * Fuente: https://github.com/MiniMax-AI/cli/blob/main/src/types/api.ts
 *
 * NOTA: `current_interval_usage_count` está mal nombrado — el servidor devuelve
 * el RESTANTE, no el usado. Ver bug conocido: MiniMax-AI/cli#68.
 *
 * NOTA sobre `remains_time` y `weekly_remains_time`: la API los emite en
 * **milisegundos** (no segundos). Típicamente ~18.000.000 (5h) y ~604.800.000 (7d).
 * `formatResetTime` los autoconvierte a segundos antes de formatear.
 */
interface QuotaModelRemain {
    model_name: string
    /** Total de tokens del intervalo (0 para planes basados en tiempo). */
    current_interval_total_count: number
    /** Tokens RESTANTES del intervalo (mal nombrado como "usage"). */
    current_interval_usage_count: number
    /** Porcentaje restante (0-100). Solo en planes basados en tiempo. */
    current_interval_remaining_percent?: number
    current_weekly_total_count?: number
    current_weekly_usage_count?: number
    current_weekly_remaining_percent?: number
    /** Ms restantes hasta el reinicio del período principal (5h). */
    remains_time?: number
    /** Ms restantes hasta el reinicio del período semanal. */
    weekly_remains_time?: number
}

interface MiniMaxQuotaResponse {
    model_remains: QuotaModelRemain[]
}

/** URL del endpoint de cuota Token Plan para usuarios globales. */
const MINIMAX_QUOTA_URL_GLOBAL = 'https://api.minimax.io/v1/api/openplatform/coding_plan/remains'

/** URL alternativa para usuarios de China continental. */
const MINIMAX_QUOTA_URL_CN = 'https://api.minimaxi.com/v1/api/openplatform/coding_plan/remains'

/**
 * Consulta el uso del Token Plan de MiniMax usando la Subscription Key.
 *
 * @param apiKey - Subscription Key del usuario en MiniMax (leída del archivo
 *   encriptado en el proceso principal, nunca desde el renderer).
 * @param region - 'global' (por defecto) o 'cn' para China continental.
 * @returns Objeto `UsageData` con los datos de uso, o con campos en cero y
 *   `error` descriptivo si la llamada falla (sin lanzar excepción).
 */
export async function fetchMiniMaxUsage(apiKey: string, region: 'global' | 'cn' = 'global'): Promise<UsageData> {
    const url = region === 'cn' ? MINIMAX_QUOTA_URL_CN : MINIMAX_QUOTA_URL_GLOBAL

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
        })

        if (!response.ok) {
            return buildErrorUsage(
                `Error HTTP ${response.status}: ${response.statusText}. ` +
                `Verifica que estás usando la Subscription Key (no la API Key de pago por uso). ` +
                `Encuéntrala en: https://platform.minimax.io/user-center/payment/token-plan`,
            )
        }

        const data = (await response.json()) as MiniMaxQuotaResponse

        const modelRemains = data.model_remains ?? []
        // Usar el modelo "general" (uso de texto/agente) o el primero disponible
        const model = modelRemains.find((m) => m.model_name === 'general') ?? modelRemains[0]

        if (!model) {
            return buildErrorUsage('MiniMax no devolvió datos de cuota. Verifica que tu Subscription Key es válida.')
        }

        const totalCount = model.current_interval_total_count ?? 0
        const isTimeBased = totalCount === 0

        if (isTimeBased) {
            // Planes basados en tiempo (caso más común): usar porcentaje restante
            const remaining = model.current_interval_remaining_percent ?? 0
            const used = Math.max(0, 100 - remaining)
            const percentageUsed = used

            // Período semanal (opcional, si la API lo expone)
            const weeklyRemainingPct = model.current_weekly_remaining_percent
            const weeklyPercentageUsed =
                weeklyRemainingPct !== undefined ? Math.max(0, 100 - weeklyRemainingPct) : undefined
            const weeklyRemaining = weeklyRemainingPct

            return {
                providerName: 'MiniMax',
                percentageUsed,
                used,
                limit: 100,
                remaining,
                unit: '%',
                lastSync: new Date().toISOString(),
                resetInSeconds: model.remains_time,
                weeklyResetInSeconds: model.weekly_remains_time,
                weeklyPercentageUsed,
                weeklyRemaining,
            }
        } else {
            // Planes basados en conteo: usage_count es en realidad el RESTANTE (bug de naming)
            const remaining = model.current_interval_usage_count ?? 0
            const used = totalCount - remaining
            const percentageUsed = totalCount > 0 ? (used / totalCount) * 100 : 0

            return {
                providerName: 'MiniMax',
                percentageUsed,
                used,
                limit: totalCount,
                remaining,
                unit: 'tokens',
                lastSync: new Date().toISOString(),
                resetInSeconds: model.remains_time,
                weeklyResetInSeconds: model.weekly_remains_time,
            }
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
