/**
 * DashboardKpi.tsx
 *
 * Tarjeta KPI compacta usada en la fila de estadísticas del panel principal.
 */

import React from 'react'

interface DashboardKpiProps {
    label: string
    value: React.ReactNode
    hint?: React.ReactNode
}

/**
 * Tile de KPI con etiqueta, valor y hint opcionales.
 */
export function DashboardKpi({ label, value, hint }: DashboardKpiProps): React.JSX.Element {
    return (
        <div className="tonal-surface rounded-xl p-stack-md flex flex-col gap-1">
            <span className="text-label-caps font-label-caps text-on-surface-variant">{label}</span>
            <div className="flex items-baseline gap-2">
                <span className="text-headline-md font-headline-md text-on-surface">{value}</span>
                {hint && (
                    <span className="text-code-sm font-code-sm text-on-surface-variant">{hint}</span>
                )}
            </div>
        </div>
    )
}
