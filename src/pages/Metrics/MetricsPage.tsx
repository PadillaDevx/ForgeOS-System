/**
 * MetricsPage.tsx
 *
 * Panel de analíticas — orquesta la carga de datos y delega la presentación
 * a MetricsKpiRow, MetricsChartsSection y MetricsHeatmap.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { type DonutSegment } from '../../components/ui/DonutChart'
import * as metricsService from '../../services/metrics.service'
import { useTranslation } from '../../hooks/useTranslation'
import type { MetricsData } from '../../types/session.types'
import { MetricsKpiRow } from './MetricsKpiRow'
import { MetricsChartsSection } from './MetricsChartsSection'
import { MetricsHeatmap, buildHeatmap } from './MetricsHeatmap'

/** Paleta de colores para los segmentos de la dona, por orden. */
const DONUT_PALETTE = ['#adcebe', '#cde9d8', '#a8c7fa', '#f2b8b8', '#c1c9c0', '#405034']

/** Etiquetas de eje X para el gráfico de área (Lunes→Domingo). */
const X_LABELS = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM']

/**
 * MetricsPage — panel de analíticas de ForgeOS.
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
                const result = await metricsService.getAllMetrics()
                if (result.success && result.data) setMetrics(result.data)
                else setError(result.error ?? 'Failed to load metrics')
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
        return [arr[1], arr[2], arr[3], arr[4], arr[5], arr[6], arr[0]] as number[]
    }, [metrics])

    const donutSegments = useMemo<DonutSegment[]>(() => {
        if (!metrics) return []
        return metrics.byRepo.slice(0, 6).map((r, i) => ({
            label: r.repo_name.split('/').pop() ?? r.repo_name,
            value: r.total_ms,
            color: DONUT_PALETTE[i % DONUT_PALETTE.length] ?? '#adcebe',
        }))
    }, [metrics])

    const heatmap = useMemo(() => (metrics ? buildHeatmap(metrics.weeklyByDay) : []), [metrics])

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                    <p className="text-label-caps font-label-caps text-on-surface-variant">{t('metrics.loading')}</p>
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
            ? Math.round(((donutSegments[0]?.value ?? 0) / donutSegments.reduce((s, x) => s + x.value, 0)) * 100)
            : 0

    return (
        <div className="flex h-full flex-col bg-background">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">
                <header className="flex items-baseline justify-between gap-stack-md">
                    <h1 className="text-headline-lg font-headline-lg text-on-surface">{t('metrics.title')}</h1>
                    <p className="text-label-caps font-label-caps text-on-surface-variant">{t('metrics.subtitle')}</p>
                </header>

                <section className="tonal-surface rounded-xl p-stack-md flex items-start gap-stack-md border-l-2 border-tertiary">
                    <span className="material-symbols-outlined text-tertiary mt-0.5">info</span>
                    <div className="flex-1">
                        <p className="text-body-md text-on-surface">Detección de tiempo improductivo</p>
                        <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                            Revisa tus sesiones de baja intensidad para optimizar tu flujo.
                        </p>
                    </div>
                </section>

                <MetricsKpiRow metrics={metrics} completionPct={completionPct} />

                <MetricsChartsSection
                    weeklyValues={weeklyValues}
                    xLabels={X_LABELS}
                    donutSegments={donutSegments}
                    productivePct={productivePct}
                />

                <MetricsHeatmap heatmap={heatmap} xLabels={X_LABELS} />
            </div>
        </div>
    )
}
