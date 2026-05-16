/**
 * NewSessionModalHeader.tsx
 *
 * Encabezado del modal de nueva sesión: botón de retroceso (solo en el
 * paso de issues), título dinámico y botón de cierre.
 */

import React from 'react'

interface NewSessionModalHeaderProps {
    step: 'repo' | 'issue'
    selectedRepoName?: string
    onBack: () => void
    onClose: () => void
}

/**
 * Renderiza el encabezado del modal de nueva sesión.
 */
export function NewSessionModalHeader({
    step,
    selectedRepoName,
    onBack,
    onClose,
}: NewSessionModalHeaderProps): React.JSX.Element {
    return (
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
            <div className="flex items-center gap-2 min-w-0">
                {step === 'issue' && (
                    <button
                        type="button"
                        onClick={onBack}
                        className="shrink-0 rounded-full p-1 text-on-surface-variant hover:text-primary hover:bg-primary-container/30 transition-colors focus:outline-none"
                        aria-label="Volver a repositorios"
                    >
                        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                    </button>
                )}
                <h2
                    id="new-session-modal-title"
                    className="truncate text-[15px] font-semibold text-on-surface leading-tight"
                >
                    {step === 'repo' ? 'Iniciar sesión' : selectedRepoName ?? 'Issues'}
                </h2>
                {step === 'issue' && (
                    <span className="shrink-0 rounded-full bg-primary-container/40 px-2 py-0.5 text-[11px] font-medium text-on-primary-container">
                        elige un issue
                    </span>
                )}
            </div>
            <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="shrink-0 ml-2 rounded-full p-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-colors focus:outline-none"
            >
                <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
        </div>
    )
}
