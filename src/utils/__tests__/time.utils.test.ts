/**
 * time.utils.test.ts
 *
 * Tests unitarios para las utilidades de formateo de tiempo.
 * Cubre casos límite, valores típicos y entradas nulas/indefinidas.
 */

import { describe, it, expect } from 'vitest'
import { formatStopwatch, formatDuration, formatRelativeTime, formatRelativeDays } from '../time.utils'

// ─── formatStopwatch ──────────────────────────────────────────────────────────

describe('formatStopwatch', () => {
    it('formatea cero como 00:00:00', () => {
        expect(formatStopwatch(0)).toBe('00:00:00')
    })

    it('formatea 1 hora, 1 minuto y 1 segundo correctamente', () => {
        expect(formatStopwatch(3661000)).toBe('01:01:01')
    })

    it('formatea 59 minutos y 59 segundos sin horas', () => {
        expect(formatStopwatch(3599000)).toBe('00:59:59')
    })

    it('formatea exactamente 1 hora', () => {
        expect(formatStopwatch(3600000)).toBe('01:00:00')
    })

    it('rellena con ceros para valores de un dígito', () => {
        expect(formatStopwatch(61000)).toBe('00:01:01')
    })

    it('ignora los milisegundos sobrantes (trunca al segundo)', () => {
        expect(formatStopwatch(999)).toBe('00:00:00')
        expect(formatStopwatch(1500)).toBe('00:00:01')
    })
})

// ─── formatDuration ───────────────────────────────────────────────────────────

describe('formatDuration', () => {
    it('retorna "0m" para ms = 0', () => {
        expect(formatDuration(0)).toBe('0m')
    })

    it('retorna "0m" para valores negativos', () => {
        expect(formatDuration(-1000)).toBe('0m')
    })

    it('formatea exactamente 1 hora como "1h"', () => {
        expect(formatDuration(3600000)).toBe('1h')
    })

    it('formatea 1 hora y 30 minutos como "1h 30m"', () => {
        expect(formatDuration(5400000)).toBe('1h 30m')
    })

    it('formatea menos de 1 hora como solo minutos', () => {
        expect(formatDuration(1800000)).toBe('30m')
    })

    it('formatea 1 minuto correctamente', () => {
        expect(formatDuration(60000)).toBe('1m')
    })

    it('trunca ms sobrantes al minuto completo', () => {
        expect(formatDuration(90000)).toBe('1m') // 1m 30s → "1m"
    })
})

// ─── formatRelativeTime ───────────────────────────────────────────────────────

describe('formatRelativeTime', () => {
    it('retorna "" para null', () => {
        expect(formatRelativeTime(null)).toBe('')
    })

    it('retorna "" para undefined', () => {
        expect(formatRelativeTime(undefined)).toBe('')
    })

    it('retorna "" para cadena vacía', () => {
        expect(formatRelativeTime('')).toBe('')
    })

    it('retorna "now" para fechas en los últimos 60 segundos', () => {
        const iso = new Date(Date.now() - 30000).toISOString() // hace 30 segundos
        expect(formatRelativeTime(iso)).toBe('now')
    })

    it('retorna minutos para diferencias de menos de 1 hora', () => {
        const iso = new Date(Date.now() - 5 * 60 * 1000).toISOString() // hace 5 minutos
        expect(formatRelativeTime(iso)).toBe('5m')
    })

    it('retorna horas para diferencias de menos de 24 horas', () => {
        const iso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() // hace 3 horas
        expect(formatRelativeTime(iso)).toBe('3h')
    })

    it('retorna días para diferencias de menos de 30 días', () => {
        const iso = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() // hace 5 días
        expect(formatRelativeTime(iso)).toBe('5d')
    })

    it('retorna meses para diferencias de menos de 12 meses', () => {
        const iso = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString() // hace ~2 meses
        expect(formatRelativeTime(iso)).toBe('2mo')
    })

    it('retorna años para diferencias de 12 meses o más', () => {
        const iso = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString() // hace ~1.1 años
        expect(formatRelativeTime(iso)).toBe('1y')
    })
})

// ─── formatRelativeDays ───────────────────────────────────────────────────────

describe('formatRelativeDays', () => {
    it('retorna "" para null', () => {
        expect(formatRelativeDays(null)).toBe('')
    })

    it('retorna "" para undefined', () => {
        expect(formatRelativeDays(undefined)).toBe('')
    })

    it('retorna "today" para fechas del mismo día calendario', () => {
        const iso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // hace 2 horas
        expect(formatRelativeDays(iso)).toBe('today')
    })

    it('retorna "1d" para fechas de ayer', () => {
        const iso = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString() // hace ~25 horas
        expect(formatRelativeDays(iso)).toBe('1d')
    })

    it('retorna días para diferencias de menos de 30 días', () => {
        const iso = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() // hace 5 días
        expect(formatRelativeDays(iso)).toBe('5d')
    })

    it('retorna meses para diferencias de menos de 12 meses', () => {
        const iso = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString() // hace ~2 meses
        expect(formatRelativeDays(iso)).toBe('2mo')
    })

    it('retorna años para diferencias de 12 meses o más', () => {
        const iso = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString() // hace ~1.1 años
        expect(formatRelativeDays(iso)).toBe('1y')
    })
})
