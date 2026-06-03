/**
 * ai-status.utils.ts
 *
 * Utilidades para inferir el estado de un proveedor de IA basándose
 * en mensajes de error y resultados de llamadas.
 *
 * Grupo A (inferred): ChatGPT, Claude, Gemini - estado inferido
 * Grupo B (real): MiniMax - estado real desde API
 */

import type { ProviderStatus, ProviderState, ProviderStatusEvent } from './ai-types'

// ─── Patrones de error para detectar saturación ───────────────────────────────

const SATURATION_PATTERNS = [
    /rate\s*limit/i,
    /usage\s*limit/i,
    /quota\s*exceeded/i,
    /too\s*many\s*requests/i,
    /rate\s*limit\s*exceeded/i,
    /429/i,
    /403/i, // a veces usado para límites
]

const ERROR_PATTERNS = [
    /timeout/i,
    /network/i,
    /connection/i,
    /econnrefused/i,
    /enotfound/i,
    /internal\s*server\s*error/i,
    /500/i,
    /502/i,
    /503/i,
    /504/i,
]

/**
 * Detecta si un mensaje de error indica saturación (rate limit, quota, etc).
 */
export function isSaturated(errorMessage?: string): boolean {
    if (!errorMessage) return false
    return SATURATION_PATTERNS.some((pattern) => pattern.test(errorMessage))
}

/**
 * Detecta si un mensaje de error indica un error técnico.
 */
export function isTechnicalError(errorMessage?: string): boolean {
    if (!errorMessage) return false
    return ERROR_PATTERNS.some((pattern) => pattern.test(errorMessage))
}

/**
 * Infiere el estado de un proveedor basándose en el resultado de una llamada.
 *
 * Para Grupo A (inferred): solo se infiere del éxito/fracaso
 * Para Grupo B (real): usa el estado real de la API
 */
export function inferStatus(params: {
    success: boolean
    errorMessage?: string
    realUsagePercent?: number
    isGroupA: boolean
}): ProviderStatus {
    const { success, errorMessage, realUsagePercent, isGroupA } = params

    if (!success && isSaturated(errorMessage)) {
        return 'SATURATED'
    }

    if (!success && (isTechnicalError(errorMessage) || !isGroupA)) {
        return 'ERROR'
    }

    if (!success) {
        return 'UNVERIFIED'
    }

    // Éxito
    if (!isGroupA && realUsagePercent !== undefined) {
        // MiniMax: estado real basado en uso
        if (realUsagePercent >= 90) return 'SATURATED'
        if (realUsagePercent >= 70) return 'SATURATED' // cerca del límite
        return 'AVAILABLE'
    }

    return 'AVAILABLE'
}

/**
 * Crea un estado inicial para un proveedor con estado UNKNOWN.
 */
export function createInitialProviderState(
    id: string,
    name: string,
    providerType: 'inferred' | 'real',
): ProviderState {
    const now = new Date()
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

    return {
        id,
        name,
        providerType,
        status: 'UNVERIFIED',
        spending: {
            totalUSD: 0,
            limitUSD: 10, // Default $10 USD mensual (alineado con dashboards de proveedores)
            periodStart,
            transactions: [],
        },
    }
}

/**
 * Actualiza el estado de un proveedor basándose en el resultado de una llamada.
 */
export function updateProviderState(
    current: ProviderState,
    params: {
        success: boolean
        errorMessage?: string
        realUsagePercent?: number
        realCreditsRemaining?: number
        realRequestsRemaining?: number
        cooldownUntil?: string
    },
): ProviderState {
    const { success, errorMessage, realUsagePercent, realCreditsRemaining, realRequestsRemaining, cooldownUntil } = params
    const now = new Date().toISOString()

    const newStatus = inferStatus({
        success,
        errorMessage,
        realUsagePercent,
        isGroupA: current.providerType === 'inferred',
    })

    const updated: ProviderState = {
        ...current,
        status: newStatus,
        lastSuccessAt: success ? now : current.lastSuccessAt,
        lastFailureAt: !success ? now : current.lastFailureAt,
        errorMessage: !success ? errorMessage : undefined,
        cooldownUntil: newStatus === 'SATURATED' ? (cooldownUntil ?? current.cooldownUntil) : undefined,
    }

    // Campos reales para MiniMax
    if (current.providerType === 'real') {
        if (realUsagePercent !== undefined) updated.usagePercent = realUsagePercent
        if (realCreditsRemaining !== undefined) updated.creditsRemaining = realCreditsRemaining
        if (realRequestsRemaining !== undefined) updated.requestsRemaining = realRequestsRemaining
        updated.usageSource = 'api'
    }

    return updated
}

/**
 * Crea un evento de historial para registrar cambios de estado.
 */
export function createStatusEvent(status: ProviderStatus, description: string): ProviderStatusEvent {
    return {
        timestamp: new Date().toISOString(),
        status,
        description,
    }
}

/**
 * Formatea un tiempo relativo para mostrar al usuario.
 * Ej: "Hace 5 min", "Hace 2 horas"
 */
export function formatRelativeTime(isoDate?: string): string {
    if (!isoDate) return ''

    const date = new Date(isoDate)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'Ahora mismo'
    if (diffMins < 60) return `Hace ${diffMins} min`

    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `Hace ${diffHours}h`

    const diffDays = Math.floor(diffHours / 24)
    return `Hace ${diffDays}d`
}

/**
 * Formatea una hora para mostrar "Disponible nuevamente: HH:mm".
 */
export function formatCooldownTime(isoDate?: string): string {
    if (!isoDate) return ''
    const date = new Date(isoDate)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}