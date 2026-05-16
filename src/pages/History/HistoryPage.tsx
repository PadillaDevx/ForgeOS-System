/**
 * @file HistoryPage.tsx
 * @description Work session history page.
 * Lists all past work sessions grouped by date with filtering by repository.
 */

import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { SessionCard } from '../../components/ui/SessionCard'
import { getAllSessions } from '../../services/ipc.bridge'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import type { WorkSession } from '../../types/session.types'

/**
 * Groups sessions by their start date (day).
 */
function groupSessionsByDate(sessions: WorkSession[]): Map<string, WorkSession[]> {
    const groups = new Map<string, WorkSession[]>()

    for (const session of sessions) {
        const date = new Date(session.started_at).toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
        })
        const existing = groups.get(date) ?? []
        groups.set(date, [...existing, session])
    }

    return groups
}

/**
 * Formats total milliseconds into a summary string.
 */
function formatTotalTime(ms: number): string {
    const totalMinutes = Math.floor(ms / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60

    if (hours === 0) return `${minutes}m total`
    if (minutes === 0) return `${hours}h total`
    return `${hours}h ${minutes}m total`
}

/**
 * HistoryPage — shows all past work sessions.
 */
export default function HistoryPage(): React.JSX.Element {
    const navigate = useNavigate()
    const [sessions, setSessions] = useState<WorkSession[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [selectedRepo, setSelectedRepo] = useState<string>('all')
    const { t } = useTranslation()

    useEffect(() => {
        const load = async (): Promise<void> => {
            setIsLoading(true)
            setError(null)
            try {
                const result = await getAllSessions()
                if (result.success && result.data) {
                    // Sort newest first
                    const sorted = [...result.data].sort(
                        (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
                    )
                    setSessions(sorted)
                } else {
                    setError(result.error ?? 'Failed to load sessions')
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Unexpected error loading sessions')
            } finally {
                setIsLoading(false)
            }
        }

        void load()
    }, [])

    // Unique repo names for filter
    const repoOptions = useMemo(() => {
        const repos = new Set(sessions.map((s) => s.repo_name))
        return ['all', ...Array.from(repos)]
    }, [sessions])

    // Filtered sessions
    const filteredSessions = useMemo(() => {
        if (selectedRepo === 'all') return sessions
        return sessions.filter((s) => s.repo_name === selectedRepo)
    }, [sessions, selectedRepo])

    // Total time for filtered sessions
    const totalTime = useMemo(
        () => filteredSessions.reduce((sum, s) => sum + (s.duration_ms ?? 0), 0),
        [filteredSessions],
    )

    const groupedSessions = useMemo(
        () => groupSessionsByDate(filteredSessions),
        [filteredSessions],
    )

    const handleSessionClick = (session: WorkSession): void => {
        if (session.status === 'pausada') {
            // Navigate to session page to resume
            navigate(ROUTES.SESSION)
        }
    }

    return (
        <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b border-outline-variant/10 px-6 py-4">
                <div className="flex items-center justify-between">
                    <h1 className="text-headline-sm font-headline-sm text-on-surface">{t('history.title')}</h1>
                    {filteredSessions.length > 0 && (
                        <span className="text-code-sm font-code-sm text-on-surface-variant">
                            {filteredSessions.length}{' '}
                            {filteredSessions.length === 1 ? t('history.session') : t('history.sessions')}
                            {totalTime > 0 && ` · ${formatTotalTime(totalTime)}`}
                        </span>
                    )}
                </div>

                {/* Repo filter — only shown when there are multiple repos */}
                {repoOptions.length > 2 && (
                    <div className="mt-3">
                        <select
                            value={selectedRepo}
                            onChange={(e) => setSelectedRepo(e.target.value)}
                            className="rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-1.5 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                            aria-label="Filter by repository"
                        >
                            {repoOptions.map((repo) => (
                                <option key={repo} value={repo}>
                                    {repo === 'all' ? t('history.allRepos') : repo}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto px-6 py-4">
                {isLoading && (
                    <div className="flex h-40 items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                            <p className="text-body-md text-on-surface-variant">{t('history.loading')}</p>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="flex h-40 flex-col items-center justify-center gap-3" role="alert">
                        <p className="font-sans text-sm text-red-400">{error}</p>
                    </div>
                )}

                {!isLoading && !error && filteredSessions.length === 0 && (
                    <div className="flex h-40 flex-col items-center justify-center gap-2">
                        <span className="material-symbols-outlined text-on-surface-variant text-[32px]">history</span>
                        <p className="text-body-md text-on-surface-variant">
                            {t('history.empty')}
                        </p>
                    </div>
                )}

                {!isLoading && !error && filteredSessions.length > 0 && (
                    <div className="space-y-6">
                        {Array.from(groupedSessions.entries()).map(([date, daySessions]) => (
                            <section key={date}>
                                <h2 className="mb-2 text-label-caps font-label-caps text-on-surface-variant">
                                    {date}
                                </h2>
                                <div className="space-y-2">
                                    {daySessions.map((session) => (
                                        <SessionCard
                                            key={session.id}
                                            session={session}
                                            onClick={session.status === 'pausada' ? handleSessionClick : undefined}
                                        />
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
