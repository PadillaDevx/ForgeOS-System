/**
 * @file ValidationSummaryHeader.tsx
 * @description Horizontal 4-stat summary card row for a project's validation progress.
 * Shows Total, Completed, Progress %, and Critical Pending counts.
 */

import React from 'react'
import type { ValidationSummary } from '../../types/validation.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ValidationSummaryHeaderProps {
    summary: ValidationSummary
}

// ─── Sub-component ────────────────────────────────────────────────────────────

interface StatCardProps {
    value: string | number
    label: string
    colorClass: string
    bgClass: string
}

function StatCard({ value, label, colorClass, bgClass }: StatCardProps): React.JSX.Element {
    return (
        <div
            className={[
                'flex flex-col items-center justify-center rounded-lg border px-3 py-3',
                bgClass,
            ].join(' ')}
        >
            <span className={['text-2xl font-bold tabular-nums leading-none', colorClass].join(' ')}>
                {value}
            </span>
            <span className="mt-1 text-xs text-zinc-500">{label}</span>
        </div>
    )
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * ValidationSummaryHeader — 4-column stat grid showing validation progress at a glance.
 */
export function ValidationSummaryHeader({ summary }: ValidationSummaryHeaderProps): React.JSX.Element {
    const progressPct = summary.total > 0
        ? Math.round((summary.ok / summary.total) * 100)
        : 0

    return (
        <div className="grid grid-cols-4 gap-3" data-testid="validation-summary-header">
            <StatCard
                value={summary.total}
                label="Total"
                colorClass="text-zinc-200"
                bgClass="border-zinc-800 bg-zinc-900"
            />
            <StatCard
                value={summary.ok}
                label="Completed"
                colorClass="text-green-400"
                bgClass="border-green-900/40 bg-green-950/30"
            />
            <StatCard
                value={`${progressPct}%`}
                label="Progress"
                colorClass="text-blue-400"
                bgClass="border-blue-900/40 bg-blue-950/30"
            />
            <StatCard
                value={summary.criticalPending}
                label="Critical pending"
                colorClass="text-red-400"
                bgClass="border-red-900/40 bg-red-950/30"
            />
        </div>
    )
}
