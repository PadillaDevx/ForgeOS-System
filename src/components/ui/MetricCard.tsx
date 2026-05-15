/**
 * @file MetricCard.tsx
 * @description Simple stat card showing a metric label and value.
 */

import React from 'react'

interface MetricCardProps {
    label: string
    value: string | number
    subLabel?: string
}

/**
 * MetricCard — displays a single KPI metric.
 */
export function MetricCard({ label, value, subLabel }: MetricCardProps): React.JSX.Element {
    return (
        <div className="rounded-lg border border-evergreen-border bg-evergreen-card p-4">
            <p className="font-sans text-xs text-evergreen-muted">{label}</p>
            <p className="mt-1 font-mono text-2xl font-medium text-evergreen-text">{value}</p>
            {subLabel && (
                <p className="mt-0.5 font-sans text-xs text-evergreen-muted">{subLabel}</p>
            )}
        </div>
    )
}
