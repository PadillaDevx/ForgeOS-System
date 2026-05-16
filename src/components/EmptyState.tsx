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
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
                    {icon}
                </div>
            )}
            <div className="flex flex-col gap-1">
                <p className="text-body-md font-medium text-on-surface">{title}</p>
                {subtitle && <p className="text-code-sm font-code-sm text-on-surface-variant">{subtitle}</p>}
            </div>
            {action}
        </div>
    )
}
