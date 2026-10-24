/**
 * claude-usage.normalize.ts
 *
 * Normaliza el contenido de `~/.claude/forgeos-usage.json` (escrito por
 * scripts/claude-statusline/statusline.js) al tipo `ClaudeUsage`.
 * Funciones puras: sin I/O, para poder probarlas con vitest.
 */

import type { ClaudeUsage, ClaudeWindow } from '../../../src/services/ai/ai-types'

/** Por debajo de este valor un epoch se interpreta como segundos (año 5138 en s, 1973 en ms). */
const SECONDS_THRESHOLD = 1e11

/**
 * Convierte un instante a epoch en milisegundos.
 * Acepta epoch en segundos, epoch en milisegundos o un string ISO
 * (también un string numérico). Devuelve null si no es un instante válido.
 */
export function normalizeTimestampMs(value: unknown): number | null {
    if (typeof value === 'number') {
        if (!Number.isFinite(value) || value <= 0) return null
        return value < SECONDS_THRESHOLD ? value * 1000 : value
    }
    if (typeof value === 'string') {
        const trimmed = value.trim()
        if (trimmed === '') return null
        const numeric = Number(trimmed)
        if (Number.isFinite(numeric)) return normalizeTimestampMs(numeric)
        const parsed = Date.parse(trimmed)
        return Number.isNaN(parsed) ? null : parsed
    }
    return null
}

/** Valida una ventana cruda (`used_percentage` + `resets_at`). Null si no es utilizable. */
function parseWindow(raw: unknown): ClaudeWindow | null {
    if (!raw || typeof raw !== 'object') return null
    const { used_percentage, resets_at } = raw as Record<string, unknown>
    if (typeof used_percentage !== 'number' || !Number.isFinite(used_percentage)) return null
    const resetsAt = normalizeTimestampMs(resets_at)
    if (resetsAt === null) return null
    return {
        usedPercentage: Math.min(Math.max(used_percentage, 0), 100),
        resetsAt,
    }
}

/**
 * Convierte el JSON crudo a `ClaudeUsage`.
 * - Sin `five_hour` válido → `no-data`.
 * - `seven_day` inválido → se omite (es opcional).
 * - `updated_at` ausente o inválido → se usa `fallbackUpdatedAt` (p. ej. mtime del archivo).
 */
export function normalizeClaudeUsage(raw: unknown, fallbackUpdatedAt: number): ClaudeUsage {
    if (!raw || typeof raw !== 'object') return { status: 'no-data' }
    const data = raw as Record<string, unknown>

    const fiveHour = parseWindow(data.five_hour)
    if (!fiveHour) return { status: 'no-data' }

    const sevenDay = parseWindow(data.seven_day) ?? undefined
    const updatedAt = normalizeTimestampMs(data.updated_at) ?? fallbackUpdatedAt

    return sevenDay
        ? { status: 'ok', fiveHour, sevenDay, updatedAt }
        : { status: 'ok', fiveHour, updatedAt }
}
