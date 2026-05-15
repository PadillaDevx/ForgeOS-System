/**
 * @file SessionsTab.tsx
 * @description Sessions tab for the project detail view. Fetches work sessions
 * filtered by project ID via `getSessionsByProject`.
 */

import React, { useEffect, useState } from 'react'
import { ClockIcon, PlayCircleIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Project } from '../../../types/project.types'
import type { WorkSession } from '../../../types/session.types'
import { SessionCard } from '../../../components/ui/SessionCard'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { useTranslation } from '../../../hooks/useTranslation'
import { ROUTES } from '../../../constants/routes.constants'
import * as ipc from '../../../services/ipc.bridge'

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Formats a total milliseconds value into a human-readable "Xh Xm" string.
 */
function formatTotalTime(ms: number): string {
    const totalMinutes = Math.floor(ms / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    if (hours === 0) return `${minutes}m`
    if (minutes === 0) return `${hours}h`
    return `${hours}h ${minutes}m`
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface SessionsTabProps {
    /** Current project. */
    project: Project
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * SessionsTab — lists work sessions associated with this project.
 * Uses `getSessionsByProject` to fetch only sessions linked to this project.
 */
export function SessionsTab({ project }: SessionsTabProps): React.JSX.Element {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [sessions, setSessions] = useState<WorkSession[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const fetchSessions = async (): Promise<void> => {
            setLoading(true)
            setError(null)
            try {
                const result = await ipc.getSessionsByProject(project.id)
                if (result.success && result.data) {
                    setSessions(result.data)
                } else {
                    setError(result.error ?? t('common.error'))
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : t('common.error'))
            } finally {
                setLoading(false)
            }
        }

        void fetchSessions()
    }, [project.id, t])

    // ── Loading ───────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex h-40 items-center justify-center p-6">
                <Spinner size="md" />
            </div>
        )
    }

    // ── Error ─────────────────────────────────────────────────────────────────

    if (error) {
        return (
            <div className="p-6">
                <EmptyState icon={<ClockIcon size={20} />} title={t('projects.sessionsLoadError')} subtitle={error} />
            </div>
        )
    }

    // ── Empty ─────────────────────────────────────────────────────────────────

    if (sessions.length === 0) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={<ClockIcon size={20} />}
                    title={t('projects.noSessions')}
                    subtitle={t('projects.noSessionsHint')}
                />
                <div className="mt-4 flex justify-center">
                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.SESSION, { state: { projectId: project.id } })}
                        className="flex items-center gap-2 rounded-lg bg-evergreen-accent px-4 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                    >
                        <PlayCircleIcon size={14} />
                        {t('projects.startSession')}
                    </button>
                </div>
            </div>
        )
    }

    // ── Session list ──────────────────────────────────────────────────────────

    const totalMs = sessions.reduce((acc, s) => acc + (s.duration_ms ?? 0), 0)

    return (
        <div className="space-y-3 p-6">
            {/* Total time badge + start button */}
            <div className="flex items-center justify-between">
                <p className="font-sans text-xs text-evergreen-muted">
                    {sessions.length} {sessions.length === 1 ? t('history.session') : t('history.sessions')}
                </p>
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-md bg-zinc-800 px-2.5 py-1">
                        <ClockIcon size={11} className="text-evergreen-muted" />
                        <span className="font-mono text-xs font-medium text-evergreen-accent-bright">
                            {formatTotalTime(totalMs)}
                        </span>
                        <span className="font-sans text-[10px] text-evergreen-muted">
                            {t('projects.totalTime')}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.SESSION, { state: { projectId: project.id } })}
                        className="flex items-center gap-1.5 rounded-md bg-evergreen-accent px-2.5 py-1 font-sans text-xs font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                    >
                        <PlayCircleIcon size={11} />
                        {t('projects.startSession')}
                    </button>
                </div>
            </div>

            {/* Session cards */}
            {sessions.map((session) => (
                <SessionCard key={session.id} session={session} />
            ))}
        </div>
    )
}
