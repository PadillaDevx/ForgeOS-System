/**
 * ai-call-wrapper.ts
 *
 * Wrapper centralizado para envoltura de llamadas a proveedores de IA.
 * Intercepta las respuestas para actualizar el estado de disponibilidad
 * sin modificar el comportamiento original de las llamadas.
 *
 * Esta función permite tracking pasivo: no interfiere con el flujo
 * existente, solo observa y registra.
 */

import { calculateCost } from './ai-pricing'
import type { ProviderStatus, AICallableResponse, AIUsageBlock } from './ai-types'
import { isSaturated, isTechnicalError } from './ai-status.utils'

/** ID de proveedor soportado por el wrapper. */
export type AIProviderId = 'claude' | 'chatgpt' | 'gemini' | 'minimax' | 'openai' | 'copilot' | 'codex'

/** Tipo de evento registrado. */
export type AIEventType = 'success' | 'failure' | 'saturated'

/** Resultado de una llamada envuelta. */
export interface AIWrapperResult {
    /** Indica si la llamada fue exitosa. */
    success: boolean
    /** Mensaje de error si falló. */
    errorMessage?: string
    /** Estado inferido del proveedor después de la llamada. */
    inferredStatus: ProviderStatus
    /** Timestamp ISO de la llamada. */
    timestamp: string
    /** Tipo de evento generado. */
    eventType: AIEventType
    /** Costo en USD de la llamada (opcional, para tracking de gasto). */
    costUSD?: number
    /** Modelo usado en la llamada. */
    model?: string
    /** Tokens consumidos como entrada (prompt). */
    inputTokens?: number
    /** Tokens generados como salida (respuesta). */
    outputTokens?: number
    /** Tokens totales (input + output). */
    totalTokens?: number
}

/**
 * Función de callback para notificar el resultado al store.
 * Recibe el providerId y el resultado de la llamada.
 */
export type AIResultCallback = (providerId: AIProviderId, result: AIWrapperResult) => void

/** Callback global para notificar resultados. */
let globalCallback: AIResultCallback | null = null

/**
 * Registra el callback global para recibir resultados de todas las llamadas envueltas.
 * Debe llamarse una vez al inicializar la aplicación.
 */
export function registerAIResultCallback(callback: AIResultCallback): void {
    globalCallback = callback
}

/**
 * Envuelve una llamada a una IA y notifica el resultado al store.
 * No modifica el comportamiento de la llamada — solo la observa.
 *
 * @param provider - ID del proveedor de IA
 * @param model - ID del modelo (ej. 'claude-sonnet-4-6') para tracking de gasto
 * @param callFn - Función asíncrona que realiza la llamada real
 * @returns El resultado original de la llamada (sin modificar)
 * @throws El error original si la llamada falla
 */
export async function aiCallWrapper<T>(
    provider: AIProviderId,
    model: string,
    callFn: () => Promise<T>,
): Promise<T> {
    const now = new Date().toISOString()

    try {
        const result = await callFn()

        // Track spending if model was provided
        let costUSD: number | undefined
        let inputTokens: number | undefined
        let outputTokens: number | undefined
        let totalTokens: number | undefined
        const usage = extractUsage(result)
        if (model && usage) {
            inputTokens = Number(usage.inputTokens ?? 0)
            outputTokens = Number(usage.outputTokens ?? 0)
            totalTokens = inputTokens + outputTokens
            costUSD = calculateCost(model, inputTokens, outputTokens)
        }

        const wrapperResult: AIWrapperResult = {
            success: true,
            inferredStatus: 'AVAILABLE',
            timestamp: now,
            eventType: 'success',
            costUSD,
            model,
            inputTokens,
            outputTokens,
            totalTokens,
        }

        globalCallback?.(provider, wrapperResult)

        return result
    } catch (error) {
        const errorMessage = extractErrorMessage(error)

        // Analizar el mensaje de error para determinar el tipo de fallo
        const saturated = isSaturated(errorMessage)
        const technicalError = isTechnicalError(errorMessage)

        let inferredStatus: ProviderStatus
        let eventType: AIEventType

        if (saturated) {
            inferredStatus = 'SATURATED'
            eventType = 'saturated'
        } else if (technicalError) {
            inferredStatus = 'ERROR'
            eventType = 'failure'
        } else {
            inferredStatus = 'ERROR'
            eventType = 'failure'
        }

        const wrapperResult: AIWrapperResult = {
            success: false,
            errorMessage,
            inferredStatus,
            timestamp: now,
            eventType,
            model,
        }

        globalCallback?.(provider, wrapperResult)

        // Re-lanzar el error para no alterar el flujo existente
        throw error
    }
}

/**
 * Extrae el mensaje de error de un objeto error.
 */
function extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        // Recortar a máximo 200 caracteres según el PLAN
        const message = error.message
        return message.length > 200 ? message.substring(0, 200) + '...' : message
    }
    return 'Error desconocido'
}

/**
 * Extrae el bloque `usage` de una respuesta arbitraria sin recurrir a `any`.
 * Devuelve undefined si el valor no tiene la forma esperada.
 */
function extractUsage(result: unknown): AIUsageBlock | undefined {
    if (result && typeof result === 'object' && 'usage' in result) {
        const usage = (result as AICallableResponse).usage
        if (usage && typeof usage === 'object') return usage
    }
    return undefined
}

/**
 * Intenta extraer un cooldownUntil del mensaje de error o headers.
 * Retorna null si no puede determinarlo.
 *
 * Búsqueda en orden:
 * 1. Header retry-after (segundos) → now + retry-after
 * 2. Header x-ratelimit-reset-requests (timestamp)
 * 3. Regex: "Try again at HH:MM [AP]M"
 * 4. Regex: "retry after (\d+) seconds?"
 * 5. Si nada → null
 */
export function extractCooldownFromError(error: unknown, headers?: Record<string, string>): string | null {
    // Intentar desde headers primero
    if (headers) {
        // Header retry-after en segundos
        const retryAfter = headers['retry-after'] || headers['Retry-After']
        if (retryAfter) {
            const seconds = parseInt(retryAfter, 10)
            if (!isNaN(seconds)) {
                const cooldown = new Date(Date.now() + seconds * 1000)
                return cooldown.toISOString()
            }
        }

        // Header x-ratelimit-reset-requests (timestamp Unix)
        const resetTimestamp = headers['x-ratelimit-reset-requests'] || headers['X-Ratelimit-Reset-Requests']
        if (resetTimestamp) {
            const ts = parseInt(resetTimestamp, 10)
            if (!isNaN(ts)) {
                return new Date(ts * 1000).toISOString()
            }
        }
    }

    // Intentar desde mensaje de error
    const errorMessage = error instanceof Error ? error.message : String(error)

    // Regex: "Try again at HH:MM [AP]M"
    const timeMatch = errorMessage.match(/try again at (\d{1,2}:\d{2}\s*[AP]M)/i)
    if (timeMatch) {
        try {
            const date = new Date(`1970-01-01 ${timeMatch[1]}`)
            if (!isNaN(date.getTime())) {
                return date.toISOString()
            }
        } catch {
            // Ignorar errores de parseo
        }
    }

    // Regex: "retry after (\d+) seconds?"
    const secondsMatch = errorMessage.match(/retry after (\d+) seconds?/i)
    if (secondsMatch) {
        const seconds = parseInt(secondsMatch[1], 10)
        if (!isNaN(seconds)) {
            const cooldown = new Date(Date.now() + seconds * 1000)
            return cooldown.toISOString()
        }
    }

    // Regex: "resets at (\d+:\d+)"
    const resetsMatch = errorMessage.match(/resets at (\d+:\d+)/i)
    if (resetsMatch) {
        try {
            const date = new Date(`1970-01-01 ${resetsMatch[1]}`)
            if (!isNaN(date.getTime())) {
                return date.toISOString()
            }
        } catch {
            // Ignorar errores de parseo
        }
    }

    return null
}

/** ID de proveedor soportado por el wrapper. */
