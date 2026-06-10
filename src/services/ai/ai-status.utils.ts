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

/**
 * Formatea un tiempo restante hasta un reset, estilo "3 hr 27 min" / "4 days 7 hr"
 * como en el dashboard oficial de MiniMax.
 *
 * Acepta el valor en **segundos** o **milisegundos** (se autodetecta):
 *   - Si el valor es > 1 día en segundos (> 86.400), se interpreta como ms
 *     y se divide entre 1000. Esto cubre ambos casos de MiniMax (5h = 18M ms,
 *     7 días = 604.8M ms).
 *
 * @param value - segundos (o ms) hasta el reset.
 * @param labels - etiquetas i18n para los plurales (opcional, fallback EN).
 * @returns String listo para mostrar, o cadena vacía si no hay valor.
 *          Si `value <= 0` devuelve "0 min".
 */
export function formatResetTime(
    value?: number,
    labels?: {
        days?: { one: string; other: string }
        hours?: { one: string; other: string }
        minutes?: { one: string; other: string }
    },
): string {
    if (value === undefined || value === null) return ''

    // Auto-detección: si supera 1 día en segundos, es ms (la API de MiniMax
    // emite ambos campos en milisegundos).
    const seconds = value > 86_400 ? value / 1000 : value

    if (seconds <= 0) return '0 min'

    const daysLabel = labels?.days ?? { one: 'day', other: 'days' }
    const hoursLabel = labels?.hours ?? { one: 'hr', other: 'hr' }
    const minutesLabel = labels?.minutes ?? { one: 'min', other: 'min' }

    const totalMinutes = Math.floor(seconds / 60)
    const totalHours = Math.floor(totalMinutes / 60)
    const days = Math.floor(totalHours / 24)
    const hours = totalHours % 24
    const minutes = totalMinutes % 60

    const parts: string[] = []
    if (days > 0) {
        parts.push(`${days} ${days === 1 ? daysLabel.one : daysLabel.other}`)
    }
    if (hours > 0) {
        parts.push(`${hours} ${hoursLabel.other}`)
    }
    if (parts.length === 0 || (days === 0 && minutes > 0)) {
        if (days === 0) parts.push(`${minutes} ${minutesLabel.other}`)
    }

    return parts.join(' ')
}