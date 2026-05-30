/**
 * openai.fetch.ts
 *
 * Obtención de datos de uso mensual desde la API de facturación de OpenAI.
 * Llama al endpoint de billing y mapea `total_usage` (en centavos) a USD.
 * Los errores HTTP o de red se devuelven en el campo `error` de UsageData,
 * nunca se lanza una excepción.
 */

import type { UsageData } from '../../../src/services/ai/ai-provider.interface'

/** Respuesta cruda del endpoint de uso de facturación de OpenAI. */
interface OpenAIBillingUsageResponse {
    total_usage?: number
}

/**
 * Obtiene los datos de uso del mes actual desde la API de facturación de OpenAI.
 *
 * @param apiKey - API key de OpenAI usada como Bearer token.
 * @returns Datos de uso mapeados a `UsageData`. Si ocurre un error HTTP o de red,
 *          devuelve un objeto `UsageData` con el campo `error` relleno.
 */
export async function fetchOpenAIUsage(apiKey: string): Promise<UsageData> {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const startDate = `${year}-${month}-01`
    const endDate = `${year}-${month}-${day}`
    const lastSync = now.toISOString()

    const base: UsageData = {
        providerName: 'OpenAI',
        percentageUsed: 0,
        used: 0,
        limit: 0,
        remaining: 0,
        unit: 'usd',
        lastSync,
    }

    try {
        const url =
            `https://api.openai.com/v1/dashboard/billing/usage` +
            `?start_date=${startDate}&end_date=${endDate}`

        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${apiKey}` },
        })

        if (!response.ok) {
            return {
                ...base,
                error: `Error HTTP ${response.status}: ${response.statusText}`,
            }
        }

        const data = (await response.json()) as OpenAIBillingUsageResponse
        // total_usage viene en centavos de USD → convertir a USD
        const usedUSD = (data.total_usage ?? 0) / 100

        return {
            ...base,
            used: usedUSD,
            estimatedCost: usedUSD,
        }
    } catch (err) {
        return {
            ...base,
            error:
                err instanceof Error
                    ? err.message
                    : 'Error desconocido al obtener uso de OpenAI',
        }
    }
}
