/**
 * @file Spinner.tsx
 * @description SVG loading spinner component with configurable size.
 * Used throughout the application during async data fetching operations.
 */

import React from 'react'

type SpinnerSize = 'sm' | 'md' | 'lg'

interface SpinnerProps {
    size?: SpinnerSize
    className?: string
}

const sizeMap: Record<SpinnerSize, number> = { sm: 14, md: 20, lg: 28 }

export function Spinner({ size = 'md', className = '' }: SpinnerProps): React.JSX.Element {
    const px = sizeMap[size]
    const r = (px - 4) / 2
    const circumference = 2 * Math.PI * r

    return (
        <svg
            width={px}
            height={px}
            viewBox={`0 0 ${px} ${px}`}
            className={['animate-spin text-evergreen-accent-bright', className].filter(Boolean).join(' ')}
            aria-label="Loading"
            role="status"
        >
            <circle
                cx={px / 2}
                cy={px / 2}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.2}
                strokeWidth={2}
            />
            <circle
                cx={px / 2}
                cy={px / 2}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeDasharray={circumference}
                strokeDashoffset={circumference * 0.75}
                strokeLinecap="round"
            />
        </svg>
    )
}
