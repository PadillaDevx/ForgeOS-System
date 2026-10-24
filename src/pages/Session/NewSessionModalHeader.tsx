/**
 * NewSessionModalHeader.tsx
 *
 * Encabezado del modal de nueva sesión: título, botón de retroceso (cuando hay
 * un paso anterior) y botón de cierre.
 */

import React from 'react'

interface NewSessionModalHeaderProps {
    title: string
    showBack: boolean
    onBack: () => void
    onClose: () => void
}

/**
 * Renderiza el encabezado del modal de nueva sesión.
 */
export function NewSessionModalHeader({
    title,
    showBack,
    onBack,
    onClose,
}: NewSessionModalHeaderProps): React.JSX.Element {
    return (
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
            <div className="flex items-center gap-2 min-w-0">
                {showBack && (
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
                    {title}
                </h2>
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
