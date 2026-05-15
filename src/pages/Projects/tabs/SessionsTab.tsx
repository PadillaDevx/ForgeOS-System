/**
 * @file SessionsTab.tsx
 * @description Sessions tab for the project detail view. Fetches work sessions
 * filtered by the project's linked repository via `getSessionsByRepo`.
 */

import React, { useEffect, useState } from 'react'
import { ClockIcon } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import type { WorkSession } from '../../../types/session.types'
import { SessionCard } from '../../../components/ui/SessionCard'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { useTranslation } from '../../../hooks/useTranslation'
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
 * SessionsTab — lists work sessions associated with this project's repository.
 * Uses `getSessionsByRepo` to fetch only the relevant sessions server-side.
 */
export function SessionsTab({ project }: SessionsTabProps): React.JSX.Element {
    const { t } = useTranslation()

    const [sessions, setSessions] = useState<WorkSession[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const fetchSessions = async (): Promise<void> => {
            setLoading(true)
            setError(null)
            try {
                if (!project.repoName) {
                    setSessions([])
                    return
                }
                const result = await ipc.getSessionsByRepo(project.repoName)
                if (result.success && result.data) {
                    setSessions(result.data)
                } else {
                    setError(t('common.error'))
                }
            } catch {
                setError(t('common.error'))
            } finally {
                setLoading(false)
            }
        }

        void fetchSessions()
    }, [project.repoName, t])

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
                <EmptyState icon={<ClockIcon size={20} />} title={t('common.error')} subtitle={error} />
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
            </div>
        )
    }

    // ── Session list ──────────────────────────────────────────────────────────

    const totalMs = sessions.reduce((acc, s) => acc + (s.duration_ms ?? 0), 0)

    return (
        <div className="space-y-3 p-6">
            {/* Total time badge */}
            <div className="flex items-center justify-between">
                <p className="font-sans text-xs text-evergreen-muted">
                    {sessions.length} {sessions.length === 1 ? t('history.session') : t('history.sessions')}
                </p>
                <div className="flex items-center gap-1.5 rounded-md bg-zinc-800 px-2.5 py-1">
                    <ClockIcon size={11} className="text-evergreen-muted" />
                    <span className="font-mono text-xs font-medium text-evergreen-accent-bright">
                        {formatTotalTime(totalMs)}
                    </span>
                    <span className="font-sans text-[10px] text-evergreen-muted">
                        {t('projects.totalTime')}
                    </span>
                </div>
            </div>

            {/* Session cards */}
            {sessions.map((session) => (
                <SessionCard key={session.id} session={session} />
            ))}
        </div>
    )
}
