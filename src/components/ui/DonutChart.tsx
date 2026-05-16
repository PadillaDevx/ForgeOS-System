/**
 * @file DonutChart.tsx
 * @description Minimal SVG donut chart used for repo / category distribution.
 */

import React from 'react'

export interface DonutSegment {
    label: string
    value: number
    color: string
}

interface DonutChartProps {
    segments: DonutSegment[]
    /** Optional center text override (defaults to the largest segment %). */
    centerLabel?: string
    /** Optional sub-label below the center text. */
    centerSubLabel?: string
    /** Diameter in pixels. Default 180. */
    size?: number
    /** Stroke thickness. Default 18. */
    strokeWidth?: number
}

/**
 * DonutChart — renders a donut with arc-length segments.
 */
export function DonutChart({
    segments,
    centerLabel,
    centerSubLabel,
    size = 180,
    strokeWidth = 18,
}: DonutChartProps): React.JSX.Element {
    const radius = (size - strokeWidth) / 2
    const cx = size / 2
    const cy = size / 2
    const circumference = 2 * Math.PI * radius

    const total = segments.reduce((s, x) => s + x.value, 0) || 1
    let offsetAcc = 0

    const topSegment = segments.reduce(
        (a, b) => (a.value > b.value ? a : b),
        segments[0] ?? { label: '', value: 0, color: '#adcebe' },
    )
    const topPct = Math.round((topSegment.value / total) * 100)

    return (
        <div className="relative inline-flex items-center justify-center">
            <svg
                width={size}
                height={size}
                role="img"
                aria-label="Donut chart"
                viewBox={`0 0 ${size} ${size}`}
            >
                {/* Track */}
                <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke="rgba(193,201,192,0.08)"
                    strokeWidth={strokeWidth}
                />

                {segments.map((seg, i) => {
                    const segLen = (seg.value / total) * circumference
                    const dashArray = `${segLen} ${circumference - segLen}`
                    const dashOffset = -offsetAcc
                    offsetAcc += segLen

                    return (
                        <circle
                            key={`${seg.label}-${i}`}
                            cx={cx}
                            cy={cy}
                            r={radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={dashArray}
                            strokeDashoffset={dashOffset}
                            strokeLinecap="butt"
                            transform={`rotate(-90 ${cx} ${cy})`}
                        />
                    )
                })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-headline-md font-headline-md text-on-surface leading-none">
                    {centerLabel ?? `${topPct}%`}
                </span>
                {centerSubLabel !== undefined ? (
                    <span className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                        {centerSubLabel}
                    </span>
                ) : (
                    <span className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                        {topSegment.label}
                    </span>
                )}
            </div>
        </div>
    )
}
