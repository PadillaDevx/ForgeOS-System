/**
 * ValidationErrorBanner.tsx
 *
 * Banner de error dismissible para la pestaña de validación.
 */

import React from 'react'

interface ValidationErrorBannerProps {
    /** Mensaje a mostrar. Si es null/undefined no renderiza nada. */
    error: string | null
    /** Callback para cerrar el banner. */
    onDismiss: () => void
}

/**
 * Banner de error con botón de cierre. Render nulo cuando no hay error.
 */
export function ValidationErrorBanner({
    error,
    onDismiss,
}: ValidationErrorBannerProps): React.JSX.Element | null {
    if (!error) return null
    return (
        <div className="flex items-center justify-between rounded-xl border border-error/30 bg-error/10 px-4 py-3">
            <span className="text-body-md text-error flex-1">{error}</span>
            <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss error"
                className="material-symbols-outlined text-error hover:text-on-surface transition-colors ml-2 shrink-0 focus:outline-none"
            >
                close
            </button>
        </div>
    )
}
