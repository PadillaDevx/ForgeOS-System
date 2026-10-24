/**
 * claude-usage.view.test.ts
 *
 * Pruebas de las reglas de presentación de la tarjeta de Claude: umbrales de
 * color, ventana vencida y marcador de dato desactualizado.
 */

import { describe, it, expect } from 'vitest'
import {
    CLAUDE_STALE_MS,
    isUsageStale,
    isWindowExpired,
    levelColor,
    usageLevel,
} from '../claude-usage.view'

describe('usageLevel', () => {
    it('es normal por debajo de 50 %', () => {
        expect(usageLevel(0)).toBe('normal')
        expect(usageLevel(49.9)).toBe('normal')
    })

    it('es advertencia entre 50 % y 79 %', () => {
        expect(usageLevel(50)).toBe('warning')
        expect(usageLevel(79.9)).toBe('warning')
    })

    it('es peligro desde 80 %', () => {
        expect(usageLevel(80)).toBe('danger')
        expect(usageLevel(100)).toBe('danger')
    })

    it('mapea cada nivel a un color distinto', () => {
        const colors = new Set([levelColor('normal'), levelColor('warning'), levelColor('danger')])
        expect(colors.size).toBe(3)
    })
})

describe('isWindowExpired', () => {
    const window = { usedPercentage: 10, resetsAt: 1_000_000 }

    it('está vencida cuando resetsAt ya pasó', () => {
        expect(isWindowExpired(window, 1_000_001)).toBe(true)
    })

    it('está vencida exactamente en el instante del reset', () => {
        expect(isWindowExpired(window, 1_000_000)).toBe(true)
    })

    it('sigue vigente antes del reset', () => {
        expect(isWindowExpired(window, 999_999)).toBe(false)
    })
})

describe('isUsageStale', () => {
    const now = 10_000_000_000

    it('no es desactualizado dentro de 30 min', () => {
        expect(isUsageStale(now - CLAUDE_STALE_MS, now)).toBe(false)
    })

    it('es desactualizado más allá de 30 min', () => {
        expect(isUsageStale(now - CLAUDE_STALE_MS - 1, now)).toBe(true)
    })
})
