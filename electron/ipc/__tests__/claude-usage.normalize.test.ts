/**
 * claude-usage.normalize.test.ts
 *
 * Pruebas de la normalización del archivo de uso de Claude: epoch en segundos,
 * epoch en milisegundos e ISO deben producir el mismo instante, y el shape
 * incompleto o corrupto debe caer en `no-data`.
 */

import { describe, it, expect } from 'vitest'
import { normalizeClaudeUsage, normalizeTimestampMs } from '../ai-providers/claude-usage.normalize'

// 2025-02-01T16:00:00Z en las tres representaciones
const RESET_MS = 1738425600000
const RESET_S = 1738425600
const RESET_ISO = '2025-02-01T16:00:00.000Z'

const FALLBACK = 1_700_000_000_000

describe('normalizeTimestampMs', () => {
    it('convierte epoch en segundos a milisegundos', () => {
        expect(normalizeTimestampMs(RESET_S)).toBe(RESET_MS)
    })

    it('deja epoch en milisegundos tal cual', () => {
        expect(normalizeTimestampMs(RESET_MS)).toBe(RESET_MS)
    })

    it('convierte un string ISO al mismo instante', () => {
        expect(normalizeTimestampMs(RESET_ISO)).toBe(RESET_MS)
    })

    it('acepta un string numérico como epoch', () => {
        expect(normalizeTimestampMs(String(RESET_S))).toBe(RESET_MS)
        expect(normalizeTimestampMs(String(RESET_MS))).toBe(RESET_MS)
    })

    it('devuelve null para valores inválidos', () => {
        expect(normalizeTimestampMs(null)).toBeNull()
        expect(normalizeTimestampMs(undefined)).toBeNull()
        expect(normalizeTimestampMs('')).toBeNull()
        expect(normalizeTimestampMs('no-es-fecha')).toBeNull()
        expect(normalizeTimestampMs(0)).toBeNull()
        expect(normalizeTimestampMs(-1)).toBeNull()
        expect(normalizeTimestampMs(Number.NaN)).toBeNull()
        expect(normalizeTimestampMs({})).toBeNull()
    })
})

describe('normalizeClaudeUsage', () => {
    it('devuelve ok con la ventana de 5 h y updated_at en ms', () => {
        const result = normalizeClaudeUsage(
            { five_hour: { used_percentage: 23.5, resets_at: RESET_S }, updated_at: FALLBACK },
            0,
        )

        expect(result).toEqual({
            status: 'ok',
            fiveHour: { usedPercentage: 23.5, resetsAt: RESET_MS },
            updatedAt: FALLBACK,
        })
    })

    it('incluye seven_day cuando viene válido', () => {
        const result = normalizeClaudeUsage(
            {
                five_hour: { used_percentage: 10, resets_at: RESET_S },
                seven_day: { used_percentage: 41.2, resets_at: RESET_ISO },
                updated_at: FALLBACK,
            },
            0,
        )

        expect(result).toMatchObject({
            status: 'ok',
            sevenDay: { usedPercentage: 41.2, resetsAt: RESET_MS },
        })
    })

    it('produce la misma hora sin importar el formato de resets_at', () => {
        const fromSeconds = normalizeClaudeUsage({ five_hour: { used_percentage: 1, resets_at: RESET_S } }, FALLBACK)
        const fromMs = normalizeClaudeUsage({ five_hour: { used_percentage: 1, resets_at: RESET_MS } }, FALLBACK)
        const fromIso = normalizeClaudeUsage({ five_hour: { used_percentage: 1, resets_at: RESET_ISO } }, FALLBACK)

        expect(fromSeconds).toEqual(fromMs)
        expect(fromMs).toEqual(fromIso)
    })

    it('devuelve no-data si falta five_hour', () => {
        expect(normalizeClaudeUsage({ seven_day: { used_percentage: 5, resets_at: RESET_S } }, FALLBACK)).toEqual({
            status: 'no-data',
        })
    })

    it('devuelve no-data para entradas no objeto', () => {
        expect(normalizeClaudeUsage(null, FALLBACK)).toEqual({ status: 'no-data' })
        expect(normalizeClaudeUsage('texto', FALLBACK)).toEqual({ status: 'no-data' })
        expect(normalizeClaudeUsage([1, 2], FALLBACK)).toEqual({ status: 'no-data' })
        expect(normalizeClaudeUsage(undefined, FALLBACK)).toEqual({ status: 'no-data' })
    })

    it('devuelve no-data si la ventana tiene porcentaje o reset inválidos', () => {
        expect(normalizeClaudeUsage({ five_hour: { used_percentage: '20', resets_at: RESET_S } }, FALLBACK)).toEqual({
            status: 'no-data',
        })
        expect(normalizeClaudeUsage({ five_hour: { used_percentage: 20 } }, FALLBACK)).toEqual({ status: 'no-data' })
        expect(normalizeClaudeUsage({ five_hour: { used_percentage: 20, resets_at: 'roto' } }, FALLBACK)).toEqual({
            status: 'no-data',
        })
    })

    it('recorta el porcentaje al rango 0-100', () => {
        const high = normalizeClaudeUsage({ five_hour: { used_percentage: 150, resets_at: RESET_S } }, FALLBACK)
        const low = normalizeClaudeUsage({ five_hour: { used_percentage: -5, resets_at: RESET_S } }, FALLBACK)

        expect(high).toMatchObject({ fiveHour: { usedPercentage: 100 } })
        expect(low).toMatchObject({ fiveHour: { usedPercentage: 0 } })
    })

    it('omite seven_day si es inválido sin afectar la ventana de 5 h', () => {
        const result = normalizeClaudeUsage(
            {
                five_hour: { used_percentage: 10, resets_at: RESET_S },
                seven_day: { used_percentage: 'x', resets_at: RESET_S },
            },
            FALLBACK,
        )

        expect(result.status).toBe('ok')
        expect(result).not.toHaveProperty('sevenDay')
    })

    it('usa el fallback cuando updated_at falta o es inválido', () => {
        const missing = normalizeClaudeUsage({ five_hour: { used_percentage: 1, resets_at: RESET_S } }, FALLBACK)
        const invalid = normalizeClaudeUsage(
            { five_hour: { used_percentage: 1, resets_at: RESET_S }, updated_at: 'nunca' },
            FALLBACK,
        )

        expect(missing).toMatchObject({ updatedAt: FALLBACK })
        expect(invalid).toMatchObject({ updatedAt: FALLBACK })
    })
})
