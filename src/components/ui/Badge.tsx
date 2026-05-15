/**
 * @file Badge.tsx
 * @description Small pill-shaped badge component for labels and status indicators.
 */

import React from 'react'

type BadgeVariant = 'green' | 'yellow' | 'red' | 'gray'

interface BadgeProps {
    variant?: BadgeVariant
    children: React.ReactNode
    className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
    green: 'bg-evergreen-accent/30 text-evergreen-accent-bright',
    yellow: 'bg-yellow-900/40 text-yellow-300',
    red: 'bg-red-900/40 text-red-300',
    gray: 'bg-white/5 text-evergreen-muted',
}

export function Badge({
    variant = 'gray',
    children,
    className = '',
}: BadgeProps): React.JSX.Element {
    return (
        <span
            className={[
                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                variantClasses[variant],
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        >
            {children}
        </span>
    )
}
