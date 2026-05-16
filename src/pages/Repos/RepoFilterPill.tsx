/**
 * RepoFilterPill.tsx
 *
 * Pill button usada en la fila de filtros de la página de repositorios.
 */

import React from 'react'

interface RepoFilterPillProps {
    label: string
    icon: string
    active?: boolean
    onClick?: () => void
}

/**
 * Botón pill con icono Material Symbols, estado activo/inactivo.
 */
export function RepoFilterPill({ label, icon, active, onClick }: RepoFilterPillProps): React.JSX.Element {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-label-caps font-label-caps transition-colors',
                active
                    ? 'border-primary/50 bg-primary/10 text-primary'
                    : 'border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:border-outline-variant/60',
            ].join(' ')}
        >
            <span className="material-symbols-outlined text-[16px]">{icon}</span>
            <span>{label}</span>
        </button>
    )
}
