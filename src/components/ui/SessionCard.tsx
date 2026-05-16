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
    /** Optional handler for deleting the session */
    onDelete?: (session: WorkSession) => void
}

/**
 * SessionCard — displays a summarized view of a past work session.
 */
export function SessionCard({ session, onClick, onDelete }: SessionCardProps): React.JSX.Element {
    const isCompleted = session.status === 'finalizada'
    const isPaused = session.status === 'pausada'

    return (
        <article
            className={`tonal-surface rounded-xl p-4 transition-colors ${onClick ? 'cursor-pointer hover:border-primary/30' : ''
                } ${!isCompleted ? 'border-tertiary-container/30' : ''}`}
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
                        <p className="text-code-sm font-code-sm text-on-surface-variant">{session.repo_name}</p>
                        {isPaused && (
                            <span className="rounded-full bg-tertiary-container/30 px-2 py-0.5 text-code-sm font-code-sm text-tertiary">
                                Paused
                            </span>
                        )}
                    </div>
                    <p className="mt-0.5 truncate text-body-md font-medium text-on-surface">
                        <span className="mr-1.5 text-code-sm font-code-sm text-on-surface-variant">
                            #{session.issue_id}
                        </span>
                        {session.issue_title}
                    </p>
                </div>

                <div className="flex items-start gap-2">
                    <div className="shrink-0 text-right">
                        {session.duration_ms != null && session.duration_ms > 0 ? (
                            <p className="text-code-sm font-code-sm font-medium text-primary">
                                {formatDuration(session.duration_ms)}
                            </p>
                        ) : (
                            <p className="text-code-sm font-code-sm text-on-surface-variant">—</p>
                        )}
                        <p className="mt-0.5 text-code-sm font-code-sm text-on-surface-variant">
                            {formatDate(session.started_at)}
                        </p>
                    </div>
                    {onDelete && (
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDelete(session) }}
                            className="shrink-0 rounded p-1 text-on-surface-variant/40 transition-colors hover:bg-red-500/10 hover:text-red-400"
                            aria-label="Eliminar sesión"
                            title="Eliminar sesión"
                        >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                    )}
                </div>
            </div>

            {session.result_note && (
                <p className="mt-3 line-clamp-2 text-code-sm font-code-sm text-on-surface-variant">
                    {session.result_note}
                </p>
            )}
        </article>
    )
}
