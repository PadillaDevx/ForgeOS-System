/**
 * @file DashboardPage.tsx
 * @description Main dashboard — greeting, KPI cards, active repos & recent issues.
 */

import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/auth.store'
import { useGitHub } from '../../hooks/useGitHub'
import { useTranslation } from '../../hooks/useTranslation'
import { getAllMetrics } from '../../services/ipc.bridge'
import { ROUTES } from '../../constants/routes.constants'
import type { MetricsData } from '../../types/session.types'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import { fetchRepoIssues } from '../../services/github.service'

/**
 * Formats milliseconds into a compact `Xh Ym` string.
 */
function formatHm(ms: number): string {
    const totalMin = Math.floor(ms / 60000)
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    if (h === 0) return `${m}m`
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
}

/**
 * Returns a relative-time string (es/en agnostic, terse).
 */
function relativeTime(iso: string | null | undefined): string {
    if (!iso) return ''
    const diff = Date.now() - new Date(iso).getTime()
    const min = Math.floor(diff / 60000)
    if (min < 1) return 'now'
    if (min < 60) return `${min}m`
    const h = Math.floor(min / 60)
    if (h < 24) return `${h}h`
    const d = Math.floor(h / 24)
    return `${d}d`
}

/**
 * Greeting localized to the current hour.
 */
function useGreeting(): string {
    const { t } = useTranslation()
    const hour = new Date().getHours()
    if (hour < 12) return t('dashboard.greetingMorning')
    if (hour < 19) return t('dashboard.greetingAfternoon')
    return t('dashboard.greetingEvening')
}

interface KpiProps {
    label: string
    value: React.ReactNode
    hint?: React.ReactNode
}

/**
 * Compact KPI tile used in the top stats row.
 */
function Kpi({ label, value, hint }: KpiProps): React.JSX.Element {
    return (
        <div className="tonal-surface rounded-xl p-stack-md flex flex-col gap-1">
            <span className="text-label-caps font-label-caps text-on-surface-variant">
                {label}
            </span>
            <div className="flex items-baseline gap-2">
                <span className="text-headline-md font-headline-md text-on-surface">{value}</span>
                {hint && (
                    <span className="text-code-sm font-code-sm text-on-surface-variant">
                        {hint}
                    </span>
                )}
            </div>
        </div>
    )
}

interface ActiveRepoCardProps {
    repo: GitHubRepo
    onClick: () => void
}

/**
 * Square-ish repo tile used in the "Active repos" row.
 */
function ActiveRepoCard({ repo, onClick }: ActiveRepoCardProps): React.JSX.Element {
    return (
        <button
            type="button"
            onClick={onClick}
            className="tonal-surface group rounded-xl p-stack-md text-left transition-all hover:border-primary/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
            <div className="flex items-start justify-between mb-stack-md">
                <div className="w-9 h-9 rounded-lg bg-primary-container/60 flex items-center justify-center text-on-primary-container">
                    <span className="material-symbols-outlined text-[20px]">account_tree</span>
                </div>
                <span className="text-code-sm font-code-sm text-on-surface-variant">
                    {relativeTime(repo.pushed_at ?? repo.updated_at)}
                </span>
            </div>

            <p className="text-body-md font-medium text-on-surface truncate group-hover:text-primary transition-colors">
                {repo.name}
            </p>
            <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant truncate">
                {repo.language ?? 'main'}
            </p>

            <div className="mt-stack-md h-1 w-full rounded-full bg-surface-container-highest overflow-hidden">
                <div
                    className="h-full rounded-full bg-primary/80"
                    style={{
                        width: `${Math.min(
                            100,
                            Math.round((repo.stargazers_count % 10) * 10 + 30),
                        )}%`,
                    }}
                />
            </div>
        </button>
    )
}

interface RecentIssueRowProps {
    issue: GitHubIssue
    priority: 'high' | 'medium' | 'low'
    onClick: () => void
}

/**
 * Single row in the "Recent issues" sidebar list.
 */
function RecentIssueRow({ issue, priority, onClick }: RecentIssueRowProps): React.JSX.Element {
    const { t } = useTranslation()
    const badge: Record<typeof priority, { label: string; cls: string }> = {
        high: { label: t('dashboard.priority.high'), cls: 'bg-error/20 text-error' },
        medium: {
            label: t('dashboard.priority.medium'),
            cls: 'bg-tertiary-container/40 text-tertiary',
        },
        low: {
            label: t('dashboard.priority.low'),
            cls: 'bg-surface-container-highest text-on-surface-variant',
        },
    }
    const b = badge[priority]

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
                <span
                    className={`shrink-0 text-label-caps font-label-caps px-2 py-0.5 rounded ${b.cls}`}
                >
                    {b.label.toUpperCase()}
                </span>
            </div>
            <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                #{issue.number} · {issue.repository_full_name?.split('/').pop() ?? ''}
            </p>
        </button>
    )
}

/**
 * DashboardPage — root authenticated landing page.
 */
export default function DashboardPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { t } = useTranslation()
    const greeting = useGreeting()

    const { repos, loadRepos } = useGitHub()
    const [metrics, setMetrics] = useState<MetricsData | null>(null)
    const [recentIssues, setRecentIssues] = useState<GitHubIssue[]>([])

    // Load repos + metrics once on mount
    useEffect(() => {
        void loadRepos()
        void (async () => {
            const result = await getAllMetrics()
            if (result.success && result.data) setMetrics(result.data)
        })()
    }, [loadRepos])

    // After repos arrive, pull the 3 most recent issues from the top 2 repos
    useEffect(() => {
        if (repos.length === 0) return
        let cancelled = false
        void (async () => {
            const top = repos.slice(0, 2)
            const all: GitHubIssue[] = []
            for (const r of top) {
                const res = await fetchRepoIssues(r.owner.login, r.name)
                if (res.success && res.data) all.push(...res.data)
            }
            if (cancelled) return
            all.sort(
                (a, b) =>
                    new Date(b.updated_at ?? 0).getTime() -
                    new Date(a.updated_at ?? 0).getTime(),
            )
            setRecentIssues(all.slice(0, 3))
        })()
        return () => {
            cancelled = true
        }
    }, [repos])

    const todayTime = metrics?.todayTime ?? 0
    const completed = metrics?.completionRate.checked ?? 0
    const totalChecks = metrics?.completionRate.total ?? 0
    const focusScore =
        totalChecks > 0 ? Math.round((completed / Math.max(totalChecks, 1)) * 100) : 0

    const activeRepos = repos.slice(0, 2)
    const greetingName = user?.name ?? user?.login

    const priorityOrder: Array<'high' | 'medium' | 'low'> = ['high', 'medium', 'low']

    return (
        <div className="flex flex-col bg-background min-h-full">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">
                {/* Hero greeting + time card */}
                <section className="flex items-start justify-between gap-stack-md">
                    <div>
                        <h1 className="text-headline-lg font-headline-lg text-on-surface">
                            {greeting}
                            {greetingName ? (
                                <span className="text-on-surface-variant"> </span>
                            ) : null}
                        </h1>
                        <p className="mt-1 text-body-md text-on-surface-variant">
                            {t('dashboard.subtitle')}
                        </p>
                    </div>

                    <div className="tonal-surface rounded-xl px-stack-md py-3 flex items-center gap-stack-md shrink-0">
                        <div className="flex flex-col">
                            <span className="text-label-caps font-label-caps text-on-surface-variant">
                                {t('dashboard.timeToday').toUpperCase()}
                            </span>
                            <span className="text-headline-md font-headline-md text-primary leading-tight">
                                {formatHm(todayTime)}
                            </span>
                        </div>
                        <div className="flex items-end gap-0.5 h-8" aria-hidden="true">
                            {[3, 5, 4, 6, 8, 5, 7].map((v, i) => (
                                <span
                                    key={i}
                                    className="w-1 rounded-sm bg-primary/70"
                                    style={{ height: `${v * 4}px` }}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* KPI row */}
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-stack-md">
                    <Kpi
                        label={t('dashboard.completedSessions').toUpperCase()}
                        value={completed}
                        hint={`+2 ${t('dashboard.todayCount')}`}
                    />
                    <Kpi
                        label={t('dashboard.focusScore').toUpperCase()}
                        value={`${focusScore}%`}
                        hint="↗"
                    />
                    <Kpi
                        label={t('dashboard.validations').toUpperCase()}
                        value={totalChecks}
                        hint={t('dashboard.noErrors')}
                    />
                </section>

                {/* Active repos + Recent issues */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md">
                    {/* Active repos (left, spans 2) */}
                    <div className="lg:col-span-2 space-y-stack-md">
                        <div className="flex items-baseline justify-between">
                            <h2 className="text-headline-sm font-headline-sm text-on-surface">
                                {t('dashboard.activeRepos')}
                            </h2>
                            <button
                                type="button"
                                onClick={() => navigate(ROUTES.REPOS)}
                                className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors"
                            >
                                {t('dashboard.viewAll').toUpperCase()}
                            </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-stack-md">
                            {activeRepos.map((r) => (
                                <ActiveRepoCard
                                    key={r.id}
                                    repo={r}
                                    onClick={() =>
                                        navigate(
                                            `/repos/${r.owner.login}/${r.name}/issues`,
                                            { state: { repo: r } },
                                        )
                                    }
                                />
                            ))}
                            {activeRepos.length === 0 && (
                                <p className="text-body-md text-on-surface-variant col-span-full">
                                    —
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Recent issues (right) */}
                    <div className="tonal-surface rounded-xl p-stack-md flex flex-col gap-stack-sm">
                        <h2 className="text-headline-sm font-headline-sm text-on-surface mb-1">
                            {t('dashboard.recentIssues')}
                        </h2>
                        <div className="flex flex-col gap-1 flex-1">
                            {recentIssues.map((issue, i) => (
                                <RecentIssueRow
                                    key={issue.id}
                                    issue={issue}
                                    priority={priorityOrder[i] ?? 'low'}
                                    onClick={() => navigate(ROUTES.REPOS)}
                                />
                            ))}
                            {recentIssues.length === 0 && (
                                <p className="text-body-md text-on-surface-variant px-2 py-3">
                                    —
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.REPOS)}
                            className="mt-2 self-center text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors"
                        >
                            {t('dashboard.viewAllIssues').toUpperCase()}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    )
}
