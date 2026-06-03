/**
 * @file usage-adapters.ts
 *
 * Adaptadores para normalizar la información de uso de tokens devuelta por
 * cada proveedor de IA a un formato unificado (`UsageMetrics`).
 *
 * Cada API usa una nomenclatura distinta:
 *   - OpenAI:    response.usage.prompt_tokens / completion_tokens / total_tokens
 *   - Claude:    response.usage.input_tokens  / output_tokens
 *   - Gemini:    response.usageMetadata.promptTokenCount / candidatesTokenCount / totalTokenCount
 *
 * Estos adaptadores permiten que el resto del sistema trabaje con un único
 * shape canónico independientemente del proveedor.
 */

import type { AIProviderId } from './ai-call-wrapper'

/** Métricas de uso unificadas para todas las IAs. */
export interface UsageMetrics {
    /** Proveedor que generó las métricas. */
    provider: AIProviderId
    /** Modelo concreto invocado (ej. 'claude-sonnet-4-5'). */
    model: string
    /** Tokens consumidos en el prompt / input. */
    inputTokens: number
    /** Tokens generados en la respuesta. */
    outputTokens: number
    /** Total = input + output. */
    totalTokens: number
    /** Costo estimado en USD calculado vía pricing table. */
    estimatedCost: number
    /** Timestamp Unix (ms) de la llamada. */
    timestamp: number
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyResponse = any

/** Extrae tokens de una respuesta de OpenAI (Chat Completions API). */
export function extractOpenAIUsage(response: AnyResponse): { inputTokens: number; outputTokens: number; totalTokens: number } {
    const usage = response?.usage ?? {}
    const inputTokens = Number(usage.prompt_tokens ?? 0)
    const outputTokens = Number(usage.completion_tokens ?? 0)
    const totalTokens = Number(usage.total_tokens ?? inputTokens + outputTokens)
    return { inputTokens, outputTokens, totalTokens }
}

/** Extrae tokens de una respuesta de Claude (Messages API). */
export function extractClaudeUsage(response: AnyResponse): { inputTokens: number; outputTokens: number; totalTokens: number } {
    const usage = response?.usage ?? {}
    const inputTokens = Number(usage.input_tokens ?? 0)
    const outputTokens = Number(usage.output_tokens ?? 0)
    return { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens }
}

/** Extrae tokens de una respuesta de Gemini (generateContent). */
export function extractGeminiUsage(response: AnyResponse): { inputTokens: number; outputTokens: number; totalTokens: number } {
    const usage = response?.usageMetadata ?? {}
    const inputTokens = Number(usage.promptTokenCount ?? 0)
    const outputTokens = Number(usage.candidatesTokenCount ?? 0)
    const totalTokens = Number(usage.totalTokenCount ?? inputTokens + outputTokens)
    return { inputTokens, outputTokens, totalTokens }
}

/** Mapa rápido de proveedor → adaptador. */
export const USAGE_EXTRACTORS: Record<'chatgpt' | 'claude' | 'gemini', (r: AnyResponse) => { inputTokens: number; outputTokens: number; totalTokens: number }> = {
    chatgpt: extractOpenAIUsage,
    claude: extractClaudeUsage,
    gemini: extractGeminiUsage,
}
