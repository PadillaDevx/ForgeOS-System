/**
 * DashboardIssueRow.tsx
 *
 * Fila de issue reciente en el panel lateral del dashboard.
 * Incluye badge de prioridad con colores semánticos.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import type { GitHubIssue } from '../../types/github.types'

type Priority = 'high' | 'medium' | 'low'

interface DashboardIssueRowProps {
    issue: GitHubIssue
    priority: Priority
    onClick: () => void
}

const BADGE_MAP: Record<Priority, { cls: string; key: 'dashboard.priority.high' | 'dashboard.priority.medium' | 'dashboard.priority.low' }> = {
    high: { cls: 'bg-error/20 text-error', key: 'dashboard.priority.high' },
    medium: { cls: 'bg-tertiary-container/40 text-tertiary', key: 'dashboard.priority.medium' },
    low: { cls: 'bg-surface-container-highest text-on-surface-variant', key: 'dashboard.priority.low' },
}

/**
 * Fila compacta de issue con título, número, repo y badge de prioridad.
 */
export function DashboardIssueRow({ issue, priority, onClick }: DashboardIssueRowProps): React.JSX.Element {
    const { t } = useTranslation()
    const { cls, key } = BADGE_MAP[priority]

    return (
        <button
            type="button"
            onClick={onClick}
            className="w-full text-left p-stack-sm rounded-lg hover:bg-surface-container-highest/60 transition-colors group"
        >
            <div className="flex items-start justify-between gap-3">
                <p className="text-body-md text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
                    {issue.title}
                </p>
                <span className={`shrink-0 text-label-caps font-label-caps px-2 py-0.5 rounded ${cls}`}>
                    {t(key).toUpperCase()}
                </span>
            </div>
            <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                #{issue.number} · {issue.repository_full_name?.split('/').pop() ?? ''}
            </p>
        </button>
    )
}
