/**
 * HistoryPage.tsx
 *
 * Historial de sesiones de trabajo — lista todas las sesiones pasadas
 * agrupadas por fecha con filtrado por repositorio.
 */

import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { SessionCard } from '../../components/ui/SessionCard'
import * as metricsService from '../../services/metrics.service'
import { useTranslation } from '../../hooks/useTranslation'
import { useLanguageStore } from '../../store/language.store'
import { getLocale } from '../../utils/locale.utils'
import { ROUTES } from '../../constants/routes.constants'
import { ForgeAlert } from '../../services/swal'
import type { WorkSession } from '../../types/session.types'

/**
 * Agrupa las sesiones por su fecha de inicio (día calendario).
 */
function groupSessionsByDate(sessions: WorkSession[], locale: string): Map<string, WorkSession[]> {
    const groups = new Map<string, WorkSession[]>()

    for (const session of sessions) {
        const date = new Date(session.started_at).toLocaleDateString(locale, {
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
 * Formatea milisegundos totales a una cadena resumen "Xh Xm total".
 */
function formatTotalTime(ms: number, totalLabel: string): string {
    const totalMinutes = Math.floor(ms / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60

    if (hours === 0) return `${minutes}m ${totalLabel}`
    if (minutes === 0) return `${hours}h ${totalLabel}`
    return `${hours}h ${minutes}m ${totalLabel}`
}

/**
 * HistoryPage — muestra todas las sesiones de trabajo pasadas.
 */
export default function HistoryPage(): React.JSX.Element {
    const navigate = useNavigate()
    const [sessions, setSessions] = useState<WorkSession[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [selectedRepo, setSelectedRepo] = useState<string>('all')
    const [clearing, setClearing] = useState(false)
    const { t } = useTranslation()
    const { language } = useLanguageStore()
    const locale = getLocale(language)

    /** Recarga la lista de sesiones desde la base de datos. */
    const reload = async (): Promise<void> => {
        setIsLoading(true)
        setError(null)
        try {
            const result = await metricsService.getAllSessions()
            if (result.success && result.data) {
                const sorted = [...result.data].sort(
                    (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
                )
                setSessions(sorted)
            } else {
                setError(result.error ?? t('history.loadError'))
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : t('history.loadError'))
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        void reload()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Repositorios únicos para el selector
    const repoOptions = useMemo(() => {
        const repos = new Set(sessions.map((s) => s.repo_name))
        return ['all', ...Array.from(repos)]
    }, [sessions])

    // Sesiones filtradas según el repositorio seleccionado
    const filteredSessions = useMemo(() => {
        if (selectedRepo === 'all') return sessions
        return sessions.filter((s) => s.repo_name === selectedRepo)
    }, [sessions, selectedRepo])

    // Tiempo total de las sesiones filtradas
    const totalTime = useMemo(
        () => filteredSessions.reduce((sum, s) => sum + (s.duration_ms ?? 0), 0),
        [filteredSessions],
    )

    const groupedSessions = useMemo(
        () => groupSessionsByDate(filteredSessions, locale),
        [filteredSessions, locale],
    )

    const handleSessionClick = (session: WorkSession): void => {
        if (session.status === 'pausada') {
            // Navigate to session page to resume
            navigate(ROUTES.SESSION)
        }
    }

    /** Elimina una sesión individual y recarga la lista desde la BD. */
    const handleDeleteSession = async (session: WorkSession): Promise<void> => {
        const confirmed = await ForgeAlert.fire({
            title: t('history.deleteSession'),
            text: `#${session.issue_id} ${session.issue_title}`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: t('projects.delete'),
            cancelButtonText: t('projects.cancel'),
            reverseButtons: true,
        })
        if (!confirmed.isConfirmed) return
        try {
            const result = await metricsService.deleteSession(session.id)
            if (result.success) {
                setSessions((prev) => prev.filter((s) => s.id !== session.id))
            }
        } catch {
            // Silencioso — la sesión permanece en lista
        }
    }

    /** Borra todo el historial de sesiones tras confirmación y recarga desde la BD. */
    const handleClearAll = async (): Promise<void> => {
        const confirmed = await ForgeAlert.fire({
            title: t('history.clearAll'),
            text: t('history.clearAllConfirm'),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: t('history.clearAll'),
            cancelButtonText: t('projects.cancel'),
            reverseButtons: true,
        })
        if (!confirmed.isConfirmed) return
        setClearing(true)
        try {
            await metricsService.clearAllSessions()
        } catch {
            // falla silenciosa — la recarga mostrará el estado real de la BD
        } finally {
            setClearing(false)
        }
        // Recargar desde BD para reflejar el estado real independientemente del resultado
        await reload()
    }

    return (
        <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b border-outline-variant/10 px-6 py-4">
                <div className="flex items-center justify-between">
                    <h1 className="text-headline-sm font-headline-sm text-on-surface">{t('history.title')}</h1>
                    <div className="flex items-center gap-3">
                        {filteredSessions.length > 0 && (
                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                {filteredSessions.length}{' '}
                                {filteredSessions.length === 1 ? t('history.session') : t('history.sessions')}
                                {totalTime > 0 && ` · ${formatTotalTime(totalTime, t('common.total'))}`}
                            </span>
                        )}
                        {sessions.length > 0 && (
                            <button
                                type="button"
                                onClick={() => void handleClearAll()}
                                disabled={clearing}
                                className="flex items-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-1.5 text-code-sm font-code-sm text-red-400 transition-colors hover:border-red-500/40 hover:bg-red-500/5 disabled:opacity-50"
                            >
                                <span className="material-symbols-outlined text-[14px]">delete_sweep</span>
                                {t('history.clearAll')}
                            </button>
                        )}
                    </div>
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
                                            onDelete={() => void handleDeleteSession(session)}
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
