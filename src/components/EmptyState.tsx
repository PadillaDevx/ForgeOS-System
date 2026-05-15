/**
 * @file EmptyState.tsx
 * @description Centered empty state component with icon, title, and subtitle.
 */

import React from 'react'

interface EmptyStateProps {
    icon?: React.ReactNode
    title: string
    subtitle?: string
    action?: React.ReactNode
}

export function EmptyState({ icon, title, subtitle, action }: EmptyStateProps): React.JSX.Element {
    return (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            {icon && (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-evergreen-card text-evergreen-muted">
                    {icon}
                </div>
            )}
            <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-evergreen-text">{title}</p>
                {subtitle && <p className="text-xs text-evergreen-muted">{subtitle}</p>}
            </div>
            {action}
        </div>
    )
}
