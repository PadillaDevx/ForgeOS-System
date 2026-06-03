/**
 * ai-providers.catalog.ts
 *
 * Catálogo estático de proveedores de IA soportados por ForgeOS.
 * Añadir un nuevo proveedor activo consiste en agregar una entrada aquí
 * y crear el fetch correspondiente en `electron/ipc/ai-providers/`.
 */

import type { AIProviderMeta } from './ai-types'

/**
 * Lista completa de proveedores de IA conocidos por la aplicación.
 * Los proveedores con `isStub: true` no tienen integración real y
 * muestran una tarjeta "Próximamente" con enlace a su dashboard oficial.
 * 
 * Providers con `providerType: 'inferred'` usan tracking pasivo para inferir
 * el estado basándose en las respuestas reales de las llamadas.
 */
export const AI_PROVIDERS_CATALOG: AIProviderMeta[] = [
    // ── Providers activos con API real ──────────────────────────────────────
    {
        id: 'minimax',
        name: 'MiniMax',
        isStub: false,
        accentColor: '#7c3aed',
        descriptionKey: 'ai.provider.minimax.description',
        providerType: 'real',
        keySourceUrl: 'https://platform.minimax.io/user-center/payment/token-plan',
    },

    // ── Providers activos con tracking pasivo (inferred) ─────────────────────
    // Estos proveedores usan tracking pasivo: el estado se deduce de las
    // respuestas reales, no de endpoints de métricas.
    {
        id: 'claude',
        name: 'Claude',
        isStub: false,
        officialDashboardUrl: 'https://console.anthropic.com/settings/usage',
        accentColor: '#d97706',
        descriptionKey: 'ai.provider.claude.description',
        providerType: 'inferred',
    },
    {
        id: 'chatgpt',
        name: 'ChatGPT',
        isStub: false,
        officialDashboardUrl: 'https://chatgpt.com',
        accentColor: '#10a37f',
        descriptionKey: 'ai.provider.chatgpt.description',
        providerType: 'inferred',
    },
    {
        id: 'gemini',
        name: 'Gemini',
        isStub: false,
        officialDashboardUrl: 'https://aistudio.google.com/',
        accentColor: '#4285f4',
        descriptionKey: 'ai.provider.gemini.description',
        providerType: 'inferred',
    },

    // ── Providers stub (sin API de uso) ────────────────────────────────────────
]

/**
 * Devuelve los metadatos de un proveedor por su `id`.
 * Retorna `undefined` si el id no existe en el catálogo.
 *
 * @param id - Identificador del proveedor (ej. "minimax", "copilot").
 */
export function getProviderById(id: string): AIProviderMeta | undefined {
    return AI_PROVIDERS_CATALOG.find((p) => p.id === id)
}
