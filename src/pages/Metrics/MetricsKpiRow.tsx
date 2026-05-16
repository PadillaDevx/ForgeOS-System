/**
 * MetricsKpiRow.tsx
 *
 * Fila de cuatro tarjetas KPI en el panel de métricas.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import { formatDuration } from '../../utils/time.utils'
import type { MetricsData } from '../../types/session.types'

interface MetricsKpiRowProps {
    metrics: MetricsData
    completionPct: number
}

/**
 * Grid 2×2 (4 KPIs) con tiempo total, hoy, repos activos y porcentaje de checklists.
 */
export function MetricsKpiRow({ metrics, completionPct }: MetricsKpiRowProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <section className="grid grid-cols-2 gap-stack-md sm:grid-cols-4">
            <div className="tonal-surface p-stack-md rounded-xl flex flex-col gap-1">
                <span className="text-label-caps font-label-caps text-on-surface-variant">
                    {t('metrics.totalTime').toUpperCase()}
                </span>
                <span className="text-headline-md font-headline-md text-on-surface">
                    {formatDuration(metrics.totalTime)}
                </span>
            </div>
            <div className="tonal-surface p-stack-md rounded-xl flex flex-col gap-1">
                <span className="text-label-caps font-label-caps text-on-surface-variant">
                    {t('metrics.today').toUpperCase()}
                </span>
                <span className="text-headline-md font-headline-md text-on-surface">
                    {formatDuration(metrics.todayTime)}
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
    )
}
