/**
 * DashboardPage.tsx
 *
 * Panel principal — saludo, tarjetas KPI, repos activos e incidencias recientes.
 */

import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/auth.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import { formatDuration } from '../../utils/time.utils'
import { useDashboardData } from './useDashboardData'
import { DashboardKpi } from './DashboardKpi'
import { DashboardActiveRepoCard } from './DashboardActiveRepoCard'
import { DashboardIssueRow } from './DashboardIssueRow'

/** Saludo localizado según la hora del día. */
function useGreeting(): string {
    const { t } = useTranslation()
    const hour = new Date().getHours()
    if (hour < 12) return t('dashboard.greetingMorning')
    if (hour < 19) return t('dashboard.greetingAfternoon')
    return t('dashboard.greetingEvening')
}

const PRIORITY_ORDER: Array<'high' | 'medium' | 'low'> = ['high', 'medium', 'low']

/**
 * DashboardPage — página de inicio autenticada.
 */
export default function DashboardPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { t } = useTranslation()
    const greeting = useGreeting()
    const { repos, metrics, recentIssues } = useDashboardData()

    const todayTime = metrics?.todayTime ?? 0
    const completed = metrics?.completionRate.checked ?? 0
    const totalChecks = metrics?.completionRate.total ?? 0
    const focusScore = totalChecks > 0 ? Math.round((completed / Math.max(totalChecks, 1)) * 100) : 0
    const activeRepos = repos.slice(0, 2)

    return (
        <div className="flex flex-col bg-background min-h-full">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">
                {/* Saludo + tarjeta de tiempo */}
                <section className="flex items-start justify-between gap-stack-md">
                    <div>
                        <h1 className="text-headline-lg font-headline-lg text-on-surface">
                            {greeting}
                            {user?.name ?? user?.login ? <span className="text-on-surface-variant"> </span> : null}
                        </h1>
                        <p className="mt-1 text-body-md text-on-surface-variant">{t('dashboard.subtitle')}</p>
                    </div>
                    <div className="tonal-surface rounded-xl px-stack-md py-3 flex items-center gap-stack-md shrink-0">
                        <div className="flex flex-col">
                            <span className="text-label-caps font-label-caps text-on-surface-variant">{t('dashboard.timeToday').toUpperCase()}</span>
                            <span className="text-headline-md font-headline-md text-primary leading-tight">{formatDuration(todayTime)}</span>
                        </div>
                        <div className="flex items-end gap-0.5 h-8" aria-hidden="true">
                            {[3, 5, 4, 6, 8, 5, 7].map((v, i) => (
                                <span key={i} className="w-1 rounded-sm bg-primary/70" style={{ height: `${v * 4}px` }} />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Fila de KPIs */}
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-stack-md">
                    <DashboardKpi label={t('dashboard.completedSessions').toUpperCase()} value={completed} hint={`+2 ${t('dashboard.todayCount')}`} />
                    <DashboardKpi label={t('dashboard.focusScore').toUpperCase()} value={`${focusScore}%`} hint="↗" />
                    <DashboardKpi label={t('dashboard.validations').toUpperCase()} value={totalChecks} hint={t('dashboard.noErrors')} />
                </section>

                {/* Repos activos + Issues recientes */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md">
                    <div className="lg:col-span-2 space-y-stack-md">
                        <div className="flex items-baseline justify-between">
                            <h2 className="text-headline-sm font-headline-sm text-on-surface">{t('dashboard.activeRepos')}</h2>
                            <button type="button" onClick={() => navigate(ROUTES.REPOS)} className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors">
                                {t('dashboard.viewAll').toUpperCase()}
                            </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-stack-md">
                            {activeRepos.map((r) => (
                                <DashboardActiveRepoCard
                                    key={r.id}
                                    repo={r}
                                    onClick={() => navigate(`/repos/${r.owner.login}/${r.name}/issues`, { state: { repo: r } })}
                                />
                            ))}
                            {activeRepos.length === 0 && (
                                <p className="text-body-md text-on-surface-variant col-span-full">—</p>
                            )}
                        </div>
                    </div>

                    <div className="tonal-surface rounded-xl p-stack-md flex flex-col gap-stack-sm">
                        <h2 className="text-headline-sm font-headline-sm text-on-surface mb-1">{t('dashboard.recentIssues')}</h2>
                        <div className="flex flex-col gap-1 flex-1">
                            {recentIssues.map((issue, i) => (
                                <DashboardIssueRow
                                    key={issue.id}
                                    issue={issue}
                                    priority={PRIORITY_ORDER[i] ?? 'low'}
                                    onClick={() => navigate(ROUTES.REPOS)}
                                />
                            ))}
                            {recentIssues.length === 0 && (
                                <p className="text-body-md text-on-surface-variant px-2 py-3">—</p>
                            )}
                        </div>
                        <button type="button" onClick={() => navigate(ROUTES.REPOS)} className="mt-2 self-center text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors">
                            {t('dashboard.viewAllIssues').toUpperCase()}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    )
}
