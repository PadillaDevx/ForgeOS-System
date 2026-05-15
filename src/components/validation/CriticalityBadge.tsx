/**
 * @file CriticalityBadge.tsx
 * @description Small pill badge that displays a ValidationCriticality level
 * with colour-coded styling to indicate severity at a glance.
 */

import React from 'react'
import type { ValidationCriticality } from '../../types/validation.types'

// ─── Style maps ───────────────────────────────────────────────────────────────

const classMap: Record<ValidationCriticality, string> = {
    critical: 'bg-red-900/50 text-red-300 border border-red-700',
    high:     'bg-orange-900/50 text-orange-300 border border-orange-700',
    normal:   'bg-zinc-800 text-zinc-400 border border-zinc-700',
    low:      'bg-zinc-900 text-zinc-500 border border-zinc-600',
}

const labelMap: Record<ValidationCriticality, string> = {
    critical: 'CRITICAL',
    high:     'HIGH',
    normal:   'NORMAL',
    low:      'LOW',
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface CriticalityBadgeProps {
    criticality: ValidationCriticality
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * CriticalityBadge — renders a colour-coded pill for a validation criticality level.
 */
export function CriticalityBadge({ criticality }: CriticalityBadgeProps): React.JSX.Element {
    return (
        <span
            className={[
                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                classMap[criticality],
            ].join(' ')}
        >
            {labelMap[criticality]}
        </span>
    )
}
