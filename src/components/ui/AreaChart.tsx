/**
 * @file AreaChart.tsx
 * @description Minimal SVG smooth area chart for weekly performance metrics.
 * No external charting library — uses native SVG for Electron compatibility.
 */

import React from 'react'

interface AreaSeries {
    label: string
    color: string
    values: number[]
}

interface AreaChartProps {
    /** X-axis labels, one per data point. */
    xLabels: string[]
    /** One or more series to render (overlapping). */
    series: AreaSeries[]
    /** Chart inner height in pixels. Default 220. */
    height?: number
}

/**
 * Builds a smooth Catmull–Rom→Bezier path string from a list of points.
 */
function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
    if (points.length === 0) return ''
    if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`

    let d = `M ${points[0]!.x} ${points[0]!.y}`
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i - 1] ?? points[i]!
        const p1 = points[i]!
        const p2 = points[i + 1]!
        const p3 = points[i + 2] ?? p2

        const cp1x = p1.x + (p2.x - p0.x) / 6
        const cp1y = p1.y + (p2.y - p0.y) / 6
        const cp2x = p2.x - (p3.x - p1.x) / 6
        const cp2y = p2.y - (p3.y - p1.y) / 6

        d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`
    }
    return d
}

/**
 * AreaChart — smooth multi-series line + area chart.
 */
export function AreaChart({ xLabels, series, height = 220 }: AreaChartProps): React.JSX.Element {
    const width = 600
    const padX = 24
    const padTop = 16
    const padBottom = 28
    const innerW = width - padX * 2
    const innerH = height - padTop - padBottom

    const allValues = series.flatMap((s) => s.values)
    const maxValue = Math.max(...allValues, 1)
    const n = xLabels.length

    const xAt = (i: number): number => padX + (n <= 1 ? innerW / 2 : (i * innerW) / (n - 1))
    const yAt = (v: number): number => padTop + innerH - (v / maxValue) * innerH

    return (
        <div className="w-full">
            <svg
                width="100%"
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                preserveAspectRatio="none"
                role="img"
                aria-label="Performance area chart"
            >
                <defs>
                    {series.map((s, idx) => (
                        <linearGradient
                            key={`grad-${idx}`}
                            id={`area-grad-${idx}`}
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                        >
                            <stop offset="0%" stopColor={s.color} stopOpacity="0.35" />
                            <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                        </linearGradient>
                    ))}
                </defs>

                {/* horizontal grid */}
                {[0.25, 0.5, 0.75].map((p) => {
                    const y = padTop + innerH * p
                    return (
                        <line
                            key={p}
                            x1={padX}
                            x2={width - padX}
                            y1={y}
                            y2={y}
                            stroke="rgba(193,201,192,0.08)"
                            strokeWidth={1}
                        />
                    )
                })}

                {series.map((s, idx) => {
                    const pts = s.values.map((v, i) => ({ x: xAt(i), y: yAt(v) }))
                    const linePath = buildSmoothPath(pts)
                    const areaPath = `${linePath} L ${xAt(n - 1)} ${padTop + innerH} L ${xAt(0)} ${padTop + innerH} Z`

                    return (
                        <g key={`series-${idx}`}>
                            <path d={areaPath} fill={`url(#area-grad-${idx})`} />
                            <path
                                d={linePath}
                                fill="none"
                                stroke={s.color}
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </g>
                    )
                })}

                {/* x-axis labels */}
                {xLabels.map((label, i) => (
                    <text
                        key={`xlabel-${i}`}
                        x={xAt(i)}
                        y={height - 8}
                        textAnchor="middle"
                        fontSize={11}
                        fontFamily="JetBrains Mono, monospace"
                        fill="rgba(193,201,192,0.7)"
                    >
                        {label}
                    </text>
                ))}
            </svg>
        </div>
    )
}
