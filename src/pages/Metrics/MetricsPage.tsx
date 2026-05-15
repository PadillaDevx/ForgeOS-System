/**
 * @file MetricsPage.tsx
 * @description Analytics dashboard showing development metrics.
 * Displays total time, weekly activity, per-repo breakdown, and checklist completion rate.
 */

import React, { useEffect, useState } from 'react'
import { MetricCard } from '../../components/ui/MetricCard'
import { BarChart } from '../../components/ui/BarChart'
import { getAllMetrics } from '../../services/ipc.bridge'
import { useTranslation } from '../../hooks/useTranslation'
import type { MetricsData } from '../../types/session.types'

/** Day abbreviations indexed by SQLite strftime('%w'): 0=Sun … 6=Sat */
const DAY_LABELS: Record<number, string> = {
    0: 'Sun',
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
}

/**
 * Formats milliseconds into a compact human-readable string.
 */
function formatMs(ms: number): string {
    const totalMinutes = Math.floor(ms / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60

    if (ms === 0) return '0m'
    if (hours === 0) return `${minutes}m`
    if (minutes === 0) return `${hours}h`
    return `${hours}h ${minutes}m`
}

/**
 * MetricsPage — analytics dashboard for DevTrack.
 */
export default function MetricsPage(): React.JSX.Element {
    const [metrics, setMetrics] = useState<MetricsData | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const { t } = useTranslation()

    useEffect(() => {
        const load = async (): Promise<void> => {
            setIsLoading(true)
            setError(null)
            try {
                const result = await getAllMetrics()
                if (result.success && result.data) {
                    setMetrics(result.data)
                } else {
                    setError(result.error ?? 'Failed to load metrics')
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Unexpected error loading metrics')
            } finally {
                setIsLoading(false)
            }
        }

        void load()
    }, [])

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                    <p className="font-sans text-sm text-evergreen-muted">{t('metrics.loading')}</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex h-full items-center justify-center" role="alert">
                <p className="font-sans text-sm text-red-400">{error}</p>
            </div>
        )
    }

    if (!metrics) {
        return (
            <div className="flex h-full items-center justify-center">
                <p className="font-sans text-sm text-evergreen-muted">{t('metrics.noData')}</p>
            </div>
        )
    }

    // Checklist completion percentage
    const completionPct =
        metrics.completionRate.total > 0
            ? Math.round((metrics.completionRate.checked / metrics.completionRate.total) * 100)
            : 0

    // Weekly bar chart data — map numeric day (0=Sun…6=Sat) to abbreviation
    const weeklyChartData = metrics.weeklyByDay.map((d) => ({
        label: DAY_LABELS[d.day] ?? String(d.day),
        value: d.total_ms,
    }))

    // Per-repo bar chart — up to 6 repos, show short name after last '/'
    const repoChartData = metrics.byRepo.slice(0, 6).map((r) => ({
        label: r.repo_name.split('/').pop() ?? r.repo_name,
        value: r.total_ms,
    }))

    return (
        <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b border-evergreen-border px-6 py-4">
                <h1 className="font-sans text-base font-semibold text-evergreen-text">{t('metrics.title')}</h1>
                <p className="mt-0.5 font-sans text-xs text-evergreen-muted">{t('metrics.subtitle')}</p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto px-6 py-6 space-y-6">
                {/* KPI Cards */}
                <section>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <MetricCard
                            label={t('metrics.totalTime')}
                            value={formatMs(metrics.totalTime)}
                        />
                        <MetricCard
                            label={t('metrics.today')}
                            value={formatMs(metrics.todayTime)}
                        />
                        <MetricCard
                            label={t('metrics.activeRepos')}
                            value={metrics.activeReposCount}
                        />
                        <MetricCard
                            label={t('metrics.checklistRate')}
                            value={`${completionPct}%`}
                            subLabel={`${metrics.completionRate.checked}/${metrics.completionRate.total} items`}
                        />
                    </div>
                </section>

                {/* Weekly Activity Chart */}
                {weeklyChartData.length > 0 && (
                    <section>
                        <h2 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wider text-evergreen-muted">
                            {t('metrics.weeklyActivity')}
                        </h2>
                        <div className="rounded-lg border border-evergreen-border bg-evergreen-card p-4">
                            <BarChart
                                data={weeklyChartData}
                                height={120}
                                formatValue={formatMs}
                            />
                        </div>
                    </section>
                )}

                {/* Per-Repo Breakdown */}
                {repoChartData.length > 0 && (
                    <section>
                        <h2 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wider text-evergreen-muted">
                            {t('metrics.timeByRepo')}
                        </h2>
                        <div className="rounded-lg border border-evergreen-border bg-evergreen-card p-4">
                            <BarChart
                                data={repoChartData}
                                height={120}
                                formatValue={formatMs}
                            />
                        </div>
                    </section>
                )}

                {/* Repo list with progress bars */}
                {metrics.byRepo.length > 0 && (
                    <section>
                        <h2 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wider text-evergreen-muted">
                            {t('metrics.repositories')}
                        </h2>
                        <div className="space-y-2">
                            {metrics.byRepo.map((repo) => {
                                const pct =
                                    metrics.totalTime > 0
                                        ? (repo.total_ms / metrics.totalTime) * 100
                                        : 0

                                return (
                                    <div
                                        key={repo.repo_name}
                                        className="rounded-lg border border-evergreen-border bg-evergreen-card p-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <p className="font-mono text-sm text-evergreen-text">{repo.repo_name}</p>
                                            <p className="font-mono text-sm text-evergreen-accent-bright">
                                                {formatMs(repo.total_ms)}
                                            </p>
                                        </div>
                                        <div className="mt-2 h-1 w-full rounded-full bg-evergreen-border">
                                            <div
                                                role="progressbar"
                                                aria-valuenow={Math.round(pct)}
                                                aria-valuemin={0}
                                                aria-valuemax={100}
                                                aria-label={`${repo.repo_name} time share`}
                                                className="h-1 rounded-full bg-evergreen-accent-bright transition-all"
                                                style={{ width: `${Math.min(pct, 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </section>
                )}
            </div>
        </div>
    )
}
