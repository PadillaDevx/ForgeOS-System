/**
 * @file ai-pricing.ts
 *
 * Definiciones de precios por modelo de IA y utilidades para calcular
 * el costo en USD basado en los tokens consumidos.
 *
 * Los precios están hardcoded y se pueden actualizar via configuración
 * en el futuro. Son precios por millón de tokens (in/out).
 */

/** Precio por millón de tokens de entrada y salida por modelo. */
interface ModelPrice {
    input: number   // USD por millón de tokens de entrada
    output: number  // USD por millón de tokens de salida
}

/**
 * Catálogo de precios por modelo.
 * Los precios están en USD por millón de tokens.
 *
 * Formato: { 'model-id': { input: price, output: price } }
 */
export const MODEL_PRICES: Record<string, ModelPrice> = {
    // ── Claude (Anthropic) ──────────────────────────────────────────────────
    'claude-haiku-4-5': { input: 1.00, output: 5.00 },
    'claude-sonnet-4-5': { input: 3.00, output: 15.00 },
    'claude-sonnet-4-6': { input: 3.00, output: 15.00 },
    'claude-opus-4-5': { input: 15.00, output: 75.00 },
    'claude-opus-4-7': { input: 15.00, output: 75.00 },
    'claude-3-5-sonnet-20241022': { input: 3.00, output: 15.00 },
    'claude-3-5-haiku-20241022': { input: 0.80, output: 4.00 },

    // ── OpenAI ──────────────────────────────────────────────────────────────
    'gpt-4o': { input: 2.50, output: 10.00 },
    'gpt-4o-mini': { input: 0.15, output: 0.60 },
    'gpt-4.1': { input: 2.00, output: 8.00 },
    'gpt-4.1-mini': { input: 0.40, output: 1.60 },
    'gpt-5': { input: 2.50, output: 15.00 },
    'gpt-5.4': { input: 2.50, output: 15.00 },
    'o3-mini': { input: 1.10, output: 4.40 },
    'o4-mini': { input: 1.10, output: 4.40 },

    // ── Gemini (Google) ─────────────────────────────────────────────────────
    'gemini-2.5-pro': { input: 1.25, output: 5.00 },
    'gemini-2.5-flash': { input: 0.075, output: 0.30 },
    'gemini-2.5-flash-lite': { input: 0.04, output: 0.15 },
    'gemini-2.0-flash': { input: 0.10, output: 0.40 },
    'gemini-2.0-flash-lite': { input: 0.075, output: 0.30 },
    'gemini-1.5-pro': { input: 1.25, output: 5.00 },

    // ── MiniMax ─────────────────────────────────────────────────────────────
    'minimax-text-01': { input: 0.10, output: 0.10 },
}

/**
 * Calcula el costo en USD de una llamada a una IA.
 *
 * @param model - ID del modelo (ej. 'claude-sonnet-4-6')
 * @param inputTokens - Tokens de entrada consumidos
 * @param outputTokens - Tokens de salida consumidos
 * @returns Costo en USD (redondeado a 6 decimales)
 */
export function calculateCost(model: string, inputTokens: number, outputTokens: number): number {
    const prices = MODEL_PRICES[model]
    if (!prices) return 0

    const inputCost = (inputTokens / 1_000_000) * prices.input
    const outputCost = (outputTokens / 1_000_000) * prices.output

    return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000
}