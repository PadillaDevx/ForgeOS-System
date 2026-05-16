/**
 * AddPhaseInline.tsx
 *
 * Input inline para crear una nueva fase de validación. Hace commit al perder
 * el foco o al pulsar Enter; cancela con Escape.
 */

import React from 'react'

interface AddPhaseInlineProps {
    value: string
    onChange: (v: string) => void
    onCommit: () => void
    onCancel: () => void
}

/**
 * Caja de texto inline para añadir una fase. Toda la lógica vive en el padre.
 */
export function AddPhaseInline({
    value,
    onChange,
    onCommit,
    onCancel,
}: AddPhaseInlineProps): React.JSX.Element {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') onCommit()
        if (e.key === 'Escape') onCancel()
    }

    return (
        <div className="tonal-surface rounded-xl px-4 py-3">
            <input
                autoFocus
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onBlur={onCommit}
                onKeyDown={handleKeyDown}
                placeholder="Phase name…"
                className="w-full rounded-lg bg-surface-container-high border-none px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant outline-none focus:ring-1 focus:ring-primary"
            />
        </div>
    )
}
