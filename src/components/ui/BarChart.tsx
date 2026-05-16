/**
 * @file BarChart.tsx
 * @description Minimal SVG bar chart component for displaying time data.
 * No external charting library — uses native SVG for Electron compatibility.
 */

import React from 'react'

interface BarChartItem {
    label: string
    value: number
}

interface BarChartProps {
    data: BarChartItem[]
    /** Height of the chart area in pixels */
    height?: number
    /** Color of the bars */
    barColor?: string
    /** Formatter for the tooltip/label values */
    formatValue?: (value: number) => string
}

/**
 * BarChart — renders a vertical SVG bar chart with x-axis labels.
 */
export function BarChart({
    data,
    height = 120,
    barColor = '#6aaa6a',
    formatValue = String,
}: BarChartProps): React.JSX.Element {
    if (data.length === 0) {
        return (
            <div className="flex items-center justify-center" style={{ height }}>
                <p className="text-code-sm font-code-sm text-on-surface-variant">No data available</p>
            </div>
        )
    }

    const maxValue = Math.max(...data.map((d) => d.value), 1)
    const barWidth = 100 / data.length

    return (
        <div className="w-full" role="img" aria-label="Bar chart">
            <svg
                width="100%"
                height={height}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
            >
                {data.map((item, i) => {
                    const barHeight = (item.value / maxValue) * 85
                    const x = i * barWidth + barWidth * 0.15
                    const width = barWidth * 0.7
                    const y = 100 - barHeight - 10

                    return (
                        <g key={`${item.label}-${i}`}>
                            <rect
                                x={`${x}%`}
                                y={`${y}%`}
                                width={`${width}%`}
                                height={`${barHeight}%`}
                                fill={item.value > 0 ? barColor : 'rgba(255,255,255,0.05)'}
                                rx="1"
                            />
                        </g>
                    )
                })}
            </svg>

            {/* X-axis labels */}
            <div className="flex justify-around">
                {data.map((item, i) => (
                    <div key={`label-${i}`} className="flex flex-1 flex-col items-center">
                        <span className="text-code-sm font-code-sm text-on-surface-variant">{item.label}</span>
                        {item.value > 0 && (
                            <span className="text-code-sm font-code-sm text-primary">
                                {formatValue(item.value)}
                            </span>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}
