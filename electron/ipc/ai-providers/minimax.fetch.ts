/**
 * minimax.fetch.ts
 *
 * Obtención de datos de uso de tokens desde la API de MiniMax.
 * Llama al endpoint de plan/tokens y mapea total, usados y restantes a UsageData.
 * Los errores HTTP o de red se devuelven en el campo `error` de UsageData,
 * nunca se lanza una excepción.
 */

import type { UsageData } from '../../../src/services/ai/ai-provider.interface'

/** Respuesta cruda del endpoint de tokens de MiniMax. */
interface MiniMaxTokenPlanResponse {
    total_tokens?: number
    used_tokens?: number
    remain_tokens?: number
}

/**
 * Obtiene los datos de tokens disponibles desde la API de MiniMax.
 *
 * @param apiKey - API key de MiniMax usada como Bearer token.
 * @returns Datos de uso mapeados a `UsageData`. Si ocurre un error HTTP o de red,
 *          devuelve un objeto `UsageData` con el campo `error` relleno.
 */
export async function fetchMiniMaxUsage(apiKey: string): Promise<UsageData> {
    const lastSync = new Date().toISOString()

    const base: UsageData = {
        providerName: 'MiniMax',
        percentageUsed: 0,
        used: 0,
        limit: 0,
        remaining: 0,
        unit: 'tokens',
        lastSync,
    }

    try {
        const response = await fetch('https://www.minimax.io/v1/token_plan/remains', {
            headers: { Authorization: `Bearer ${apiKey}` },
        })

        if (!response.ok) {
            return {
                ...base,
                error: `Error HTTP ${response.status}: ${response.statusText}`,
            }
        }

        const data = (await response.json()) as MiniMaxTokenPlanResponse
        const total = data.total_tokens ?? 0
        const used = data.used_tokens ?? 0
        const remaining = data.remain_tokens ?? 0
        const percentageUsed = total > 0 ? Math.round((used / total) * 100) : 0

        return {
            ...base,
            used,
            limit: total,
            remaining,
            percentageUsed,
        }
    } catch (err) {
        return {
            ...base,
            error:
                err instanceof Error
                    ? err.message
                    : 'Error desconocido al obtener uso de MiniMax',
        }
    }
}
