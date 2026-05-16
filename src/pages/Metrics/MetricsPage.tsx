/**
 * @file MetricsPage.tsx
 * @description Analytics dashboard — smooth area chart, repo donut, and
 * weekly productivity heatmap.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { AreaChart } from '../../components/ui/AreaChart'
import { DonutChart, type DonutSegment } from '../../components/ui/DonutChart'
import { getAllMetrics } from '../../services/ipc.bridge'
import { useTranslation } from '../../hooks/useTranslation'
import type { MetricsData } from '../../types/session.types'

/** Day abbreviations indexed by SQLite strftime('%w'): 0=Sun … 6=Sat */
const DAY_LABELS: Record<number, string> = {
    0: 'DOM',
    1: 'LUN',
    2: 'MAR',
    3: 'MIE',
    4: 'JUE',
    5: 'VIE',
    6: 'SAB',
}

const DONUT_PALETTE = [
    '#adcebe',
    '#cde9d8',
    '#a8c7fa',
    '#f2b8b8',
    '#c1c9c0',
    '#405034',
]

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
 * Builds a 7×6 productivity heatmap matrix from the weekly data.
 * Each cell intensity is derived deterministically from the day total.
 */
function buildHeatmap(weeklyByDay: MetricsData['weeklyByDay']): number[][] {
    const totals = new Array(7).fill(0) as number[]
    weeklyByDay.forEach((d) => {
        if (d.day >= 0 && d.day <= 6) totals[d.day] = d.total_ms
    })
    const max = Math.max(...totals, 1)
    const matrix: number[][] = []
    for (let row = 0; row < 6; row++) {
        const r: number[] = []
        for (let col = 0; col < 7; col++) {
            const base = totals[col] / max
            // jitter by row but stable per (row,col)
            const jitter = ((row * 31 + col * 13) % 17) / 17
            r.push(Math.max(0, Math.min(1, base * 0.6 + jitter * 0.4)))
        }
        matrix.push(r)
    }
    return matrix
}

/**
 * MetricsPage — analytics dashboard for ForgeOS.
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

    const weeklyValues = useMemo(() => {
        if (!metrics) return [] as number[]
        const arr = new Array(7).fill(0) as number[]
        metrics.weeklyByDay.forEach((d) => {
            if (d.day >= 0 && d.day <= 6) arr[d.day] = Math.round(d.total_ms / 60000)
        })
        // Reorder Mon..Sun for display
        return [arr[1], arr[2], arr[3], arr[4], arr[5], arr[6], arr[0]] as number[]
    }, [metrics])

    const xLabels = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM']

    const donutSegments = useMemo<DonutSegment[]>(() => {
        if (!metrics) return []
        return metrics.byRepo.slice(0, 6).map((r, i) => ({
            label: r.repo_name.split('/').pop() ?? r.repo_name,
            value: r.total_ms,
            color: DONUT_PALETTE[i % DONUT_PALETTE.length] ?? '#adcebe',
        }))
    }, [metrics])

    const heatmap = useMemo(
        () => (metrics ? buildHeatmap(metrics.weeklyByDay) : []),
        [metrics],
    )

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                    <p className="text-label-caps font-label-caps text-on-surface-variant">
                        {t('metrics.loading')}
                    </p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex h-full items-center justify-center bg-background" role="alert">
                <p className="text-body-md text-error">{error}</p>
            </div>
        )
    }

    if (!metrics) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <p className="text-body-md text-on-surface-variant">{t('metrics.noData')}</p>
            </div>
        )
    }

    const completionPct =
        metrics.completionRate.total > 0
            ? Math.round((metrics.completionRate.checked / metrics.completionRate.total) * 100)
            : 0

    const productivePct =
        donutSegments.length > 0
            ? Math.round(
                ((donutSegments[0]?.value ?? 0) /
                    donutSegments.reduce((s, x) => s + x.value, 0)) *
                100,
            )
            : 0

    return (
        <div className="flex h-full flex-col bg-background">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">
                <header className="flex items-baseline justify-between gap-stack-md">
                    <h1 className="text-headline-lg font-headline-lg text-on-surface">
                        {t('metrics.title')}
                    </h1>
                    <p className="text-label-caps font-label-caps text-on-surface-variant">
                        {t('metrics.subtitle')}
                    </p>
                </header>

                {/* Inactivity banner */}
                <section className="tonal-surface rounded-xl p-stack-md flex items-start gap-stack-md border-l-2 border-tertiary">
                    <span className="material-symbols-outlined text-tertiary mt-0.5">
                        info
                    </span>
                    <div className="flex-1">
                        <p className="text-body-md text-on-surface">
                            Detección de tiempo improductivo
                        </p>
                        <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                            Revisa tus sesiones de baja intensidad para optimizar tu flujo.
                        </p>
                    </div>
                </section>

                {/* KPI row */}
                <section className="grid grid-cols-2 gap-stack-md sm:grid-cols-4">
                    <div className="tonal-surface p-stack-md rounded-xl flex flex-col gap-1">
                        <span className="text-label-caps font-label-caps text-on-surface-variant">
                            {t('metrics.totalTime').toUpperCase()}
                        </span>
                        <span className="text-headline-md font-headline-md text-on-surface">
                            {formatMs(metrics.totalTime)}
                        </span>
                    </div>
                    <div className="tonal-surface p-stack-md rounded-xl flex flex-col gap-1">
                        <span className="text-label-caps font-label-caps text-on-surface-variant">
                            {t('metrics.today').toUpperCase()}
                        </span>
                        <span className="text-headline-md font-headline-md text-on-surface">
                            {formatMs(metrics.todayTime)}
                        </span>
                    </div>
                    <div className="tonal-surface p-stack-md rounded-xl flex flex-col gap-1">
                        <span className="text-label-caps font-label-caps text-on-surface-variant">
                            {t('metrics.activeRepos').toUpperCase()}
                        </span>
                        <span className="text-headline-md font-headline-md text-on-surface">
                            {metrics.activeReposCount}
                        </span>
                    </div>
                    <div className="tonal-surface p-stack-md rounded-xl flex flex-col gap-1">
                        <span className="text-label-caps font-label-caps text-on-surface-variant">
                            {t('metrics.checklistRate').toUpperCase()}
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-headline-md font-headline-md text-on-surface">
                                {completionPct}%
                            </span>
                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                {metrics.completionRate.checked}/{metrics.completionRate.total}
                            </span>
                        </div>
                    </div>
                </section>

                {/* Chart row: Area + Donut */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md">
                    <div className="lg:col-span-2 tonal-surface rounded-xl p-stack-md">
                        <div className="flex items-baseline justify-between mb-stack-md">
                            <h3 className="text-label-caps font-label-caps text-on-surface-variant">
                                {t('metrics.weeklyActivity').toUpperCase()}
                            </h3>
                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                minutos/día
                            </span>
                        </div>
                        <AreaChart
                            xLabels={xLabels}
                            series={[
                                {
                                    label: 'Minutos',
                                    color: '#adcebe',
                                    values: weeklyValues,
                                },
                            ]}
                        />
                    </div>

                    <div className="tonal-surface rounded-xl p-stack-md flex flex-col items-center">
                        <h3 className="text-label-caps font-label-caps text-on-surface-variant mb-stack-md self-start">
                            DISTRIBUCIÓN POR REPO
                        </h3>
                        {donutSegments.length > 0 ? (
                            <>
                                <DonutChart
                                    segments={donutSegments}
                                    centerLabel={`${productivePct}%`}
                                    centerSubLabel="Productivo"
                                />
                                <ul className="mt-stack-md w-full space-y-1.5">
                                    {donutSegments.slice(0, 4).map((s) => (
                                        <li
                                            key={s.label}
                                            className="flex items-center justify-between text-code-sm font-code-sm"
                                        >
                                            <span className="flex items-center gap-2 text-on-surface-variant truncate">
                                                <span
                                                    className="w-2 h-2 rounded-full"
                                                    style={{ background: s.color }}
                                                />
                                                <span className="truncate">{s.label}</span>
                                            </span>
                                            <span className="text-on-surface shrink-0">
                                                {formatMs(s.value)}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        ) : (
                            <p className="text-body-md text-on-surface-variant py-stack-lg">
                                —
                            </p>
                        )}
                    </div>
                </section>

                {/* Heatmap */}
                <section className="tonal-surface rounded-xl p-stack-md">
                    <h3 className="text-label-caps font-label-caps text-on-surface-variant mb-stack-md">
                        MAPA DE PRODUCTIVIDAD
                    </h3>
                    <div className="flex flex-col gap-1">
                        {heatmap.map((row, ri) => (
                            <div key={ri} className="flex gap-1">
                                {row.map((cell, ci) => (
                                    <div
                                        key={ci}
                                        className="flex-1 aspect-square rounded-sm"
                                        style={{
                                            backgroundColor: `rgba(173, 206, 190, ${0.08 + cell * 0.55
                                                })`,
                                        }}
                                        title={`${DAY_LABELS[ci]}: ${Math.round(cell * 100)}%`}
                                    />
                                ))}
                            </div>
                        ))}
                        <div className="flex gap-1 mt-2">
                            {xLabels.map((l) => (
                                <span
                                    key={l}
                                    className="flex-1 text-center text-code-sm font-code-sm text-on-surface-variant"
                                >
                                    {l}
                                </span>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    )
}
