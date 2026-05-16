/**
 * @file CircularTimer.tsx
 * @description Circular SVG timer/progress ring used by the Session page.
 */

import React from 'react'

interface CircularTimerProps {
    /** Displayed time string (e.g. "42:15"). */
    time: string
    /** Sub-label shown below the time (e.g. "TIEMPO DE SESIÓN"). */
    label?: string
    /** Progress percentage 0–100 used to draw the ring. */
    progress?: number
    /** Whether the timer is currently running (affects color). */
    isRunning?: boolean
    /** Outer diameter in pixels. Default 340. */
    size?: number
    /** Stroke width of the ring. Default 8. */
    strokeWidth?: number
}

/**
 * CircularTimer — large circular progress indicator with centered time.
 */
export function CircularTimer({
    time,
    label,
    progress = 0,
    isRunning = false,
    size = 340,
    strokeWidth = 8,
}: CircularTimerProps): React.JSX.Element {
    const radius = (size - strokeWidth) / 2
    const cx = size / 2
    const cy = size / 2
    const circumference = 2 * Math.PI * radius
    const clamped = Math.max(0, Math.min(100, progress))
    const dashOffset = circumference - (clamped / 100) * circumference

    return (
        <div className="relative inline-flex items-center justify-center">
            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                role="img"
                aria-label={`Timer ${time}`}
            >
                <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke="rgba(193,201,192,0.12)"
                    strokeWidth={strokeWidth}
                />
                <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={isRunning ? '#adcebe' : '#c1c9c0'}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    transform={`rotate(-90 ${cx} ${cy})`}
                    style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s ease' }}
                />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                    className={`font-mono tabular-nums tracking-tight text-[64px] leading-none ${isRunning ? 'text-on-surface' : 'text-on-surface-variant'
                        }`}
                >
                    {time}
                </span>
                {label && (
                    <span className="mt-3 text-label-caps font-label-caps text-on-surface-variant">
                        {label}
                    </span>
                )}
            </div>
        </div>
    )
}
