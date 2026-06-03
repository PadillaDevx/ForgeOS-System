/**
 * MetricsHeatmap.tsx
 *
 * Mapa de calor de productividad semanal (7 columnas × 6 filas).
 * La intensidad de cada celda se calcula a partir del tiempo total del día
 * con un pequeño jitter determinístico para dar sensación de variación.
 */

import React from 'react'
import type { MetricsData } from '../../types/session.types'
import { useTranslation } from '../../hooks/useTranslation'

/** Etiquetas de día indexadas por strftime('%w') de SQLite: 0=Dom … 6=Sáb */
const DAY_LABELS: Record<number, string> = {
    0: 'DOM', 1: 'LUN', 2: 'MAR', 3: 'MIE', 4: 'JUE', 5: 'VIE', 6: 'SAB',
}

/**
 * Construye la matriz 7×6 de intensidades (0‑1) del mapa de calor.
 */
export function buildHeatmap(weeklyByDay: MetricsData['weeklyByDay']): number[][] {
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
            const jitter = ((row * 31 + col * 13) % 17) / 17
            r.push(Math.max(0, Math.min(1, base * 0.6 + jitter * 0.4)))
        }
        matrix.push(r)
    }
    return matrix
}

interface MetricsHeatmapProps {
    heatmap: number[][]
    xLabels: string[]
}

/**
 * Renderiza el mapa de calor de productividad con leyenda de días.
 */
export function MetricsHeatmap({ heatmap, xLabels }: MetricsHeatmapProps): React.JSX.Element {
    const { t } = useTranslation()
    return (
        <section className="tonal-surface rounded-xl p-stack-md">
            <h3 className="text-label-caps font-label-caps text-on-surface-variant mb-stack-md uppercase">
                {t('metrics.productivityMap')}
            </h3>
            <div className="flex flex-col gap-1">
                {heatmap.map((row, ri) => (
                    <div key={ri} className="flex gap-1">
                        {row.map((cell, ci) => (
                            <div
                                key={ci}
                                className="flex-1 h-7 rounded-sm"
                                style={{ backgroundColor: `rgba(173, 206, 190, ${0.08 + cell * 0.55})` }}
                                title={`${DAY_LABELS[ci]}: ${Math.round(cell * 100)}%`}
                            />
                        ))}
                    </div>
                ))}
                <div className="flex gap-1 mt-2">
                    {xLabels.map((l) => (
                        <span key={l} className="flex-1 text-center text-code-sm font-code-sm text-on-surface-variant">
                            {l}
                        </span>
                    ))}
                </div>
            </div>
        </section>
    )
}
