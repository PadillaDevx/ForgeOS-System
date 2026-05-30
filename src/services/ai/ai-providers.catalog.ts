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
 */
export const AI_PROVIDERS_CATALOG: AIProviderMeta[] = [
    // ── Providers activos (integración real) ──────────────────────────────────
    {
        id: 'minimax',
        name: 'MiniMax',
        isStub: false,
        accentColor: '#7c3aed',
        descriptionKey: 'ai.provider.minimax.description',
    },

    // ── Providers stub (sin API individual — uso solo en cuentas empresa) ─────
    // Para activar: implementar `electron/ipc/ai-providers/{id}.fetch.ts`
    // y cambiar `isStub: false`.
    {
        id: 'openai',
        name: 'OpenAI',
        isStub: true,
        officialDashboardUrl: 'https://platform.openai.com/usage',
        accentColor: '#10a37f',
        descriptionKey: 'ai.provider.openai.description',
    },
    {
        id: 'copilot',
        name: 'GitHub Copilot',
        isStub: true,
        officialDashboardUrl: 'https://github.com/settings/copilot/usage',
        accentColor: '#0969da',
        descriptionKey: 'ai.provider.copilot.description',
    },
    {
        id: 'codex',
        name: 'ChatGPT / Codex',
        isStub: true,
        officialDashboardUrl: 'https://chatgpt.com',
        accentColor: '#10a37f',
        descriptionKey: 'ai.provider.codex.description',
    },
    {
        id: 'claude-code',
        name: 'Claude Code',
        isStub: true,
        officialDashboardUrl: 'https://console.anthropic.com/settings/usage',
        accentColor: '#d97706',
        descriptionKey: 'ai.provider.claudeCode.description',
    },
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
