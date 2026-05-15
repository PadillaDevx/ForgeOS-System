/**
 * @file SessionCard.tsx
 * @description Reusable card component for displaying a completed work session summary.
 * Shows repo name, issue title, duration, date, completion status and result note.
 */

import React from 'react'
import type { WorkSession } from '../../types/session.types'

/**
 * Formats milliseconds into a human-readable duration string.
 * Examples: "45m", "1h 23m", "2h"
 */
function formatDuration(ms: number): string {
    const totalMinutes = Math.floor(ms / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60

    if (hours === 0) return `${minutes}m`
    if (minutes === 0) return `${hours}h`
    return `${hours}h ${minutes}m`
}

/**
 * Formats an ISO date string to a readable local date.
 */
function formatDate(isoDate: string): string {
    return new Date(isoDate).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    })
}

interface SessionCardProps {
    session: WorkSession
    /** Optional click handler for viewing session details */
    onClick?: (session: WorkSession) => void
}

/**
 * SessionCard — displays a summarized view of a past work session.
 */
export function SessionCard({ session, onClick }: SessionCardProps): React.JSX.Element {
    const isCompleted = session.status === 'finalizada'
    const isPaused = session.status === 'pausada'

    return (
        <article
            className={`rounded-lg border bg-evergreen-card p-4 transition-colors ${onClick ? 'cursor-pointer hover:border-evergreen-accent/50' : ''
                } ${isCompleted ? 'border-evergreen-border' : 'border-yellow-800/30'}`}
            onClick={() => onClick?.(session)}
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={
                onClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onClick(session)
                        }
                    }
                    : undefined
            }
            aria-label={`Session: ${session.issue_title}`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <p className="font-mono text-xs text-evergreen-muted">{session.repo_name}</p>
                        {isPaused && (
                            <span className="rounded-full bg-yellow-900/30 px-2 py-0.5 font-sans text-xs text-yellow-500">
                                Paused
                            </span>
                        )}
                    </div>
                    <p className="mt-0.5 truncate font-sans text-sm font-medium text-evergreen-text">
                        <span className="mr-1.5 font-mono text-xs text-evergreen-muted">
                            #{session.issue_id}
                        </span>
                        {session.issue_title}
                    </p>
                </div>

                <div className="shrink-0 text-right">
                    {session.duration_ms != null && session.duration_ms > 0 ? (
                        <p className="font-mono text-sm font-medium text-evergreen-accent-bright">
                            {formatDuration(session.duration_ms)}
                        </p>
                    ) : (
                        <p className="font-mono text-sm text-evergreen-muted">—</p>
                    )}
                    <p className="mt-0.5 font-sans text-xs text-evergreen-muted">
                        {formatDate(session.started_at)}
                    </p>
                </div>
            </div>

            {session.result_note && (
                <p className="mt-3 line-clamp-2 font-sans text-xs text-evergreen-muted">
                    {session.result_note}
                </p>
            )}
        </article>
    )
}
