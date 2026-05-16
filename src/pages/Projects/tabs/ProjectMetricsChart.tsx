/**
 * ProjectMetricsChart.tsx
 *
 * Visualización de métricas de un proyecto: tiempo total, conteo de sesiones,
 * gráfico de progreso diario (recharts) y módulos inestables.
 * Recibe los datos como props — no realiza llamadas al servicio directamente.
 * Utilizada por GeneralTab.tsx.
 */

import React from 'react'
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'
import { MetricCard } from '../../../components/ui/MetricCard'
import { useTranslation } from '../../../hooks/useTranslation'
import { formatDuration } from '../../../utils/time.utils'
import type { ProjectMetrics } from '../../../types/project.types'

export interface ProjectMetricsChartProps {
    /** Datos de métricas del proyecto. null mientras carga o si falló la carga. */
    metrics: ProjectMetrics | null
    /** Indica si los datos están siendo cargados actualmente. */
    isLoading: boolean
}

/**
 * Panel de métricas con skeleton de carga, tarjetas de resumen y gráfico de barras diario.
 */
export function ProjectMetricsChart({ metrics, isLoading }: ProjectMetricsChartProps): React.JSX.Element {
    const { t } = useTranslation()

    if (isLoading) {
        return (
            <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Loading metrics">
                <div className="grid grid-cols-2 gap-3">
                    <div className="h-20 rounded-lg bg-zinc-800" />
                    <div className="h-20 rounded-lg bg-zinc-800" />
                </div>
                <div className="h-40 rounded-lg bg-zinc-800" />
                <div className="h-28 rounded-lg bg-zinc-800" />
            </div>
        )
    }

    if (!metrics) return <></>

    return (
        <>
            {/* Tiempo invertido + conteo de sesiones */}
            <div className="grid grid-cols-2 gap-3">
                <MetricCard
                    label={t('metrics.timeInvested')}
                    value={formatDuration(metrics.totalMs)}
                />
                <MetricCard
                    label={t('metrics.sessions')}
                    value={metrics.sessionCount}
                />
            </div>

            {/* Gráfico de progreso de validaciones diarias */}
            <div>
                <p className="mb-2 text-label-caps font-label-caps text-on-surface-variant">
                    {t('metrics.dailyProgress')}
                </p>
                {metrics.dailyProgress.length > 0 ? (
                    <ResponsiveContainer width="100%" height={160}>
                        <BarChart
                            data={metrics.dailyProgress}
                            margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
                        >
                            <XAxis
                                dataKey="day"
                                tickFormatter={(d: string) => d.slice(5).replace('-', '/')}
                                tick={{ fontSize: 10, fill: '#71717a' }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis hide />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#18181b',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    color: '#e4e4e7',
                                }}
                                cursor={{ fill: 'rgba(99,102,241,0.1)' }}
                            />
                            <Bar
                                dataKey="count"
                                fill="#6366f1"
                                stroke="transparent"
                                radius={[3, 3, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <p className="text-code-sm font-code-sm text-on-surface-variant">
                        {t('metrics.noActivity')}
                    </p>
                )}
            </div>

            {/* Módulos inestables */}
            <div>
                <p className="mb-2 text-label-caps font-label-caps text-on-surface-variant">
                    {t('metrics.unstableModules')}
                </p>
                {metrics.unstableModules.length > 0 ? (
                    <ul className="space-y-1.5">
                        {metrics.unstableModules.map((m, index) => (
                            <li
                                key={index}
                                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-zinc-800/40 px-3 py-2"
                            >
                                <span className="truncate text-code-sm font-code-sm text-on-surface">
                                    {m.phaseName}
                                </span>
                                <span className="ml-2 shrink-0 rounded-full bg-red-900 px-2 py-0.5 font-mono text-[10px] text-red-300">
                                    {m.unstableCount}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-code-sm font-code-sm text-on-surface-variant">
                        {t('metrics.allStable')}
                    </p>
                )}
            </div>
        </>
    )
}
