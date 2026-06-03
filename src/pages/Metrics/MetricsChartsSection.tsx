/**
 * MetricsChartsSection.tsx
 *
 * Sección de gráficos del panel de métricas: gráfico de área semanal
 * y gráfico de dona por repositorio.
 */

import React from 'react'
import { AreaChart } from '../../components/ui/AreaChart'
import { DonutChart, type DonutSegment } from '../../components/ui/DonutChart'
import { formatDuration } from '../../utils/time.utils'
import { useTranslation } from '../../hooks/useTranslation'

interface MetricsChartsSectionProps {
    weeklyValues: number[]
    xLabels: string[]
    donutSegments: DonutSegment[]
    productivePct: number
}

/**
 * Fila de dos gráficos: área de actividad semanal y dona por repositorio.
 */
export function MetricsChartsSection({
    weeklyValues,
    xLabels,
    donutSegments,
    productivePct,
}: MetricsChartsSectionProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md">
            <div className="lg:col-span-2 tonal-surface rounded-xl p-stack-md">
                <div className="flex items-baseline justify-between mb-stack-md">
                    <h3 className="text-label-caps font-label-caps text-on-surface-variant">
                        {t('metrics.weeklyActivity').toUpperCase()}
                    </h3>
                    <span className="text-code-sm font-code-sm text-on-surface-variant">{t('metrics.minutesPerDay')}</span>
                </div>
                <AreaChart
                    xLabels={xLabels}
                    series={[{ label: t('metrics.minutesSeries'), color: '#adcebe', values: weeklyValues }]}
                />
            </div>

            <div className="tonal-surface rounded-xl p-stack-md flex flex-col items-center">
                <h3 className="text-label-caps font-label-caps text-on-surface-variant mb-stack-md self-start uppercase">
                    {t('metrics.repoDistribution')}
                </h3>
                {donutSegments.length > 0 ? (
                    <>
                        <DonutChart
                            segments={donutSegments}
                            centerLabel={`${productivePct}%`}
                            centerSubLabel={t('metrics.productive')}
                        />
                        <ul className="mt-stack-md w-full space-y-1.5">
                            {donutSegments.slice(0, 4).map((s) => (
                                <li key={s.label} className="flex items-center justify-between text-code-sm font-code-sm">
                                    <span className="flex items-center gap-2 text-on-surface-variant truncate">
                                        <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                                        <span className="truncate">{s.label}</span>
                                    </span>
                                    <span className="text-on-surface shrink-0">{formatDuration(s.value)}</span>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <p className="text-body-md text-on-surface-variant py-stack-lg">—</p>
                )}
            </div>
        </section>
    )
}
