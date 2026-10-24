/**
 * claude-usage.view.ts
 *
 * Reglas de presentación del uso de sesión de Claude: umbrales de color,
 * ventana vencida y dato desactualizado. Funciones puras (sin React) para
 * poder probarlas y mantener el hook y la tarjeta delgados.
 */

import type { ClaudeWindow } from './ai-types'

/** Un dato con más de 30 min sin actualizar se marca como desactualizado. */
export const CLAUDE_STALE_MS = 30 * 60_000

export type ClaudeUsageLevel = 'normal' | 'warning' | 'danger'

/** Nivel de color según el porcentaje usado: <50 normal, 50–79 advertencia, ≥80 peligro. */
export function usageLevel(usedPercentage: number): ClaudeUsageLevel {
    if (usedPercentage >= 80) return 'danger'
    if (usedPercentage >= 50) return 'warning'
    return 'normal'
}

export function levelColor(level: ClaudeUsageLevel): string {
    switch (level) {
        case 'danger': return '#ef4444'
        case 'warning': return '#eab308'
        case 'normal': return '#22c55e'
    }
}

/** La ventana ya terminó: su porcentaje ya no es válido. */
export function isWindowExpired(window: ClaudeWindow, now: number): boolean {
    return window.resetsAt <= now
}

/** El dato es viejo si `updatedAt` supera el umbral. */
export function isUsageStale(updatedAt: number, now: number): boolean {
    return now - updatedAt > CLAUDE_STALE_MS
}
