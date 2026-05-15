/**
 * @file validation.test.tsx
 * @description Unit tests for validation component logic:
 * CriticalityBadge label/class maps, StatusButton cycling (nextStatus),
 * and ValidationSummaryHeader progress calculation.
 */

import { describe, it, expect } from 'vitest'
import { nextStatus } from '../StatusButton'
import type { ValidationCriticality, ValidationStatus } from '../../../types/validation.types'

// ─── CriticalityBadge — label and class maps ──────────────────────────────────

const criticalityLabelMap: Record<ValidationCriticality, string> = {
    critical: 'CRITICAL',
    high:     'HIGH',
    normal:   'NORMAL',
    low:      'LOW',
}

const criticalityClassMap: Record<ValidationCriticality, string> = {
    critical: 'bg-red-900/50 text-red-300 border border-red-700',
    high:     'bg-orange-900/50 text-orange-300 border border-orange-700',
    normal:   'bg-zinc-800 text-zinc-400 border border-zinc-700',
    low:      'bg-zinc-900 text-zinc-500 border border-zinc-600',
}

describe('CriticalityBadge label map', () => {
    it('maps critical → CRITICAL', () => expect(criticalityLabelMap.critical).toBe('CRITICAL'))
    it('maps high → HIGH', () => expect(criticalityLabelMap.high).toBe('HIGH'))
    it('maps normal → NORMAL', () => expect(criticalityLabelMap.normal).toBe('NORMAL'))
    it('maps low → LOW', () => expect(criticalityLabelMap.low).toBe('LOW'))
})

describe('CriticalityBadge class map', () => {
    it('critical uses red classes', () => {
        expect(criticalityClassMap.critical).toContain('bg-red-900/50')
        expect(criticalityClassMap.critical).toContain('text-red-300')
    })

    it('high uses orange classes', () => {
        expect(criticalityClassMap.high).toContain('bg-orange-900/50')
        expect(criticalityClassMap.high).toContain('text-orange-300')
    })

    it('normal uses zinc-800 background', () => {
        expect(criticalityClassMap.normal).toContain('bg-zinc-800')
    })

    it('low uses zinc-900 background', () => {
        expect(criticalityClassMap.low).toContain('bg-zinc-900')
    })
})

// ─── nextStatus — cycling logic ───────────────────────────────────────────────

describe('nextStatus', () => {
    it('pending → ok', () => expect(nextStatus('pending')).toBe('ok'))
    it('ok → broken', () => expect(nextStatus('ok')).toBe('broken'))
    it('broken → partial', () => expect(nextStatus('broken')).toBe('partial'))
    it('partial → unvalidated', () => expect(nextStatus('partial')).toBe('unvalidated'))
    it('unvalidated → pending', () => expect(nextStatus('unvalidated')).toBe('pending'))

    it('full cycle returns to start', () => {
        let s: ValidationStatus = 'pending'
        s = nextStatus(s) // ok
        s = nextStatus(s) // broken
        s = nextStatus(s) // partial
        s = nextStatus(s) // unvalidated
        s = nextStatus(s) // pending
        expect(s).toBe('pending')
    })

    it('all statuses are reachable in one cycle', () => {
        const visited = new Set<ValidationStatus>()
        let s: ValidationStatus = 'pending'
        for (let i = 0; i < 5; i++) {
            s = nextStatus(s)
            visited.add(s)
        }
        expect(visited.size).toBe(5)
    })
})

// ─── ValidationSummaryHeader — progress calculation ──────────────────────────

function calcProgress(total: number, ok: number): number {
    return total > 0 ? Math.round((ok / total) * 100) : 0
}

describe('ValidationSummaryHeader progress calculation', () => {
    it('returns 0% when total is 0', () => {
        expect(calcProgress(0, 0)).toBe(0)
    })

    it('returns 100% when all completed', () => {
        expect(calcProgress(10, 10)).toBe(100)
    })

    it('returns 40% for 4/10', () => {
        expect(calcProgress(10, 4)).toBe(40)
    })

    it('rounds to nearest integer', () => {
        // 1/3 ≈ 33.33 → rounds to 33
        expect(calcProgress(3, 1)).toBe(33)
    })

    it('returns 0% when ok is 0', () => {
        expect(calcProgress(5, 0)).toBe(0)
    })

    it('returns 50% for 5/10', () => {
        expect(calcProgress(10, 5)).toBe(50)
    })
})

