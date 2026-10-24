/**
 * ai.service.ts
 *
 * Capa de servicio de IA para el renderer.
 * Delega todas las operaciones al proceso principal a través de ipc.bridge.ts.
 * Las API keys nunca se almacenan ni cruzan al renderer — solo flags booleanos.
 */

import type { AIProviderMeta, ClaudeUsage, UsageData } from './ai/ai-types'
import {
    getAIProviders as bridgeGetAIProviders,
    getAIUsage as bridgeGetAIUsage,
    saveAIKey as bridgeSaveAIKey,
    deleteAIKey as bridgeDeleteAIKey,
    loadAllAIKeys as bridgeLoadAllAIKeys,
    getAIKey as bridgeGetAIKey,
    saveProviderConfig as bridgeSaveProviderConfig,
    loadProviderConfig as bridgeLoadProviderConfig,
    getClaudeUsage as bridgeGetClaudeUsage,
    onClaudeUsageChanged as bridgeOnClaudeUsageChanged,
    claudeChat as bridgeClaudeChat,
} from './ipc.bridge'
import type { ProviderConfig } from './ipc.bridge'

/**
 * Obtiene el catálogo completo de proveedores de IA (activos y stubs).
 * Retorna un array vacío si falla la llamada IPC.
 */
export async function getAIProviders(): Promise<AIProviderMeta[]> {
    const response = await bridgeGetAIProviders()
    return response.success && response.data ? response.data : []
}

/**
 * Obtiene los datos de uso de un proveedor para el perfil indicado.
 * Retorna null si no hay key configurada o si el proveedor es un stub.
 */
export async function getAIUsage(id: string, login: string): Promise<UsageData | null> {
    const response = await bridgeGetAIUsage(id, login)
    return response.success && response.data ? response.data : null
}

/**
 * Guarda una API key de forma segura para el proveedor y perfil indicados.
 * Retorna true si la operación tuvo éxito.
 */
export async function saveAIKey(providerId: string, apiKey: string, login: string): Promise<boolean> {
    const response = await bridgeSaveAIKey(providerId, apiKey, login)
    return response.success
}

/**
 * Elimina la API key de un proveedor para el perfil indicado.
 * Retorna true si la operación tuvo éxito.
 */
export async function deleteAIKey(providerId: string, login: string): Promise<boolean> {
    const response = await bridgeDeleteAIKey(providerId, login)
    return response.success
}

/**
 * Devuelve un mapa de flags indicando qué proveedores tienen API key configurada.
 * Las API keys reales nunca se exponen al renderer.
 */
export async function loadAllAIKeys(login: string): Promise<Record<string, boolean>> {
    const response = await bridgeLoadAllAIKeys(login)
    return response.success && response.data ? response.data : {}
}

/**
 * Guarda la configuración extra de un proveedor (ej. presupuesto mensual).
 */
export async function saveProviderConfig(
    providerId: string,
    config: ProviderConfig,
    login: string,
): Promise<boolean> {
    const res = await bridgeSaveProviderConfig(providerId, config, login)
    return res.success
}

/**
 * Carga la configuración de todos los providers para el perfil activo.
 * Devuelve {} si no hay configuración guardada.
 */
export async function loadProviderConfig(
    login: string,
): Promise<Record<string, { monthlyBudgetUsd?: number }>> {
    const res = await bridgeLoadProviderConfig(login)
    return res.data ?? {}
}

/**
 * Obtiene la API key real de un proveedor para el perfil indicado.
 * Solo para flujos controlados (Chat PLAN) — la respuesta NO debe almacenarse.
 * Retorna null si no hay key configurada.
 */
export async function getAIKey(providerId: string, login: string): Promise<string | null> {
    const res = await bridgeGetAIKey(providerId, login)
    return res.success ? (res.data ?? null) : null
}

// ── Uso de sesión de Claude (status line de Claude Code) ──────────────────────

/** Devuelve el último uso de sesión conocido. `no-data` si no hay archivo o hay error. */
export async function getClaudeUsage(): Promise<ClaudeUsage> {
    const res = await bridgeGetClaudeUsage()
    return res.success && res.data ? res.data : { status: 'no-data' }
}

/** Suscribe a cambios del uso de Claude. Devuelve la función para cancelar. */
export function onClaudeUsageChanged(callback: (usage: ClaudeUsage) => void): () => void {
    return bridgeOnClaudeUsageChanged(callback)
}

export interface ClaudeChatResult {
    content: string
    usage: { inputTokens: number; outputTokens: number }
}

/**
 * Realiza una llamada de chat a Claude a través del backend (evita CORS).
 * Retorna null si hay error.
 */
export async function claudeChat(
    request: { model: string; max_tokens: number; system: string; messages: { role: 'user' | 'assistant'; content: string }[] },
    login: string,
): Promise<ClaudeChatResult | null> {
    const res = await bridgeClaudeChat(request, login)
    return res.success && res.data ? res.data : null
}
