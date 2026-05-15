/**
 * @file StatusButton.tsx
 * @description Icon button that cycles through ValidationStatus values.
 * Clicking advances to the next status in the cycle and calls `onClick`
 * with the NEW status so the parent can persist the change.
 *
 * Cycle: pending → ok → broken → partial → unvalidated → pending
 */

import React from 'react'
import { CheckCircle2, XCircle, AlertCircle, Circle, MinusCircle } from 'lucide-react'
import type { ValidationStatus } from '../../types/validation.types'

// ─── Cycle ────────────────────────────────────────────────────────────────────

const CYCLE: ValidationStatus[] = ['pending', 'ok', 'broken', 'partial', 'unvalidated']

/** Returns the next status in the cycling order. */
export function nextStatus(current: ValidationStatus): ValidationStatus {
    const idx = CYCLE.indexOf(current)
    return CYCLE[(idx + 1) % CYCLE.length]
}

// ─── Style maps ───────────────────────────────────────────────────────────────

const iconMap: Record<ValidationStatus, React.ElementType> = {
    ok:          CheckCircle2,
    broken:      XCircle,
    partial:     AlertCircle,
    pending:     Circle,
    unvalidated: MinusCircle,
}

const colorMap: Record<ValidationStatus, string> = {
    ok:          'text-green-400',
    broken:      'text-red-400',
    partial:     'text-yellow-400',
    pending:     'text-zinc-500',
    unvalidated: 'text-zinc-600',
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface StatusButtonProps {
    status: ValidationStatus
    /** Called with the NEXT status after clicking. */
    onClick: (next: ValidationStatus) => void
    disabled?: boolean
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * StatusButton — cycles through validation statuses on click.
 * The `onClick` callback receives the next (new) status value.
 */
export function StatusButton({ status, onClick, disabled = false }: StatusButtonProps): React.JSX.Element {
    const Icon = iconMap[status]
    const next = nextStatus(status)

    return (
        <button
            type="button"
            onClick={() => onClick(next)}
            disabled={disabled}
            aria-label={`Status: ${status}. Click to change to ${next}`}
            className={[
                'flex shrink-0 items-center justify-center rounded transition-opacity focus:outline-none',
                colorMap[status],
                disabled ? 'cursor-not-allowed opacity-40' : 'hover:opacity-70',
            ].join(' ')}
        >
            <Icon size={16} strokeWidth={2} />
        </button>
    )
}
