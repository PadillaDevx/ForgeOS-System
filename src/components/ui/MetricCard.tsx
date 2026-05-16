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
        <div className="tonal-surface rounded-xl p-stack-md">
            <p className="text-label-caps font-label-caps text-on-surface-variant">{label}</p>
            <p className="mt-1 text-headline-md font-headline-md text-on-surface">{value}</p>
            {subLabel && (
                <p className="mt-0.5 text-code-sm font-code-sm text-on-surface-variant">{subLabel}</p>
            )}
        </div>
    )
}
