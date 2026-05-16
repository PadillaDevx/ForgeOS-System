/**
 * SessionProgressBar.tsx
 *
 * Barra de progreso del checklist de la sesión. No renderiza nada cuando el
 * checklist está vacío.
 */

import React from 'react'

interface SessionProgressBarProps {
    completed: number
    total: number
}

/**
 * Muestra el porcentaje de ítems del checklist completados.
 */
export function SessionProgressBar({
    completed,
    total,
}: SessionProgressBarProps): React.JSX.Element | null {
    if (total <= 0) return null
    const pct = Math.round((completed / total) * 100)
    return (
        <section className="tonal-surface rounded-xl p-stack-md">
            <div className="flex items-baseline justify-between mb-2">
                <span className="text-label-caps font-label-caps text-on-surface-variant">
                    PROGRESO DEL ISSUE
                </span>
                <span className="text-code-sm font-code-sm text-primary">{pct}% Complete</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-container-highest overflow-hidden">
                <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${pct}%` }}
                />
            </div>
        </section>
    )
}
