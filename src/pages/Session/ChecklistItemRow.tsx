/**
 * ChecklistItemRow.tsx
 *
 * Fila individual del checklist de validación: casilla de marcado y botón de
 * eliminar (visible al hacer hover).
 */

import React from 'react'
import type { ChecklistItem } from '../../types/session.types'

interface ChecklistItemRowProps {
    item: ChecklistItem
    onToggle: (id: string, checked: number) => void
    onDelete: (id: string) => void
}

/**
 * Renderiza un ítem del checklist con sus controles.
 */
export function ChecklistItemRow({
    item,
    onToggle,
    onDelete,
}: ChecklistItemRowProps): React.JSX.Element {
    return (
        <div className="group flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-surface-container-highest/60 transition-colors">
            <button
                type="button"
                onClick={() => onToggle(item.id, item.checked)}
                className={`h-4 w-4 shrink-0 rounded border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${item.checked
                    ? 'border-primary bg-primary'
                    : 'border-outline-variant bg-transparent hover:border-primary'
                    }`}
                aria-label={item.checked ? 'Mark as incomplete' : 'Mark as complete'}
            >
                {item.checked === 1 && (
                    <svg
                        className="h-full w-full p-0.5 text-on-primary"
                        viewBox="0 0 12 12"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <path
                            d="M10 3L5 8.5 2 5.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                        />
                    </svg>
                )}
            </button>
            <span
                className={`flex-1 text-body-md ${item.checked ? 'text-on-surface-variant line-through' : 'text-on-surface'
                    }`}
            >
                {item.text}
            </span>
            <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="hidden rounded p-1 text-on-surface-variant transition-colors hover:text-error group-hover:flex focus:outline-none"
                aria-label={`Delete item: ${item.text}`}
            >
                <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
        </div>
    )
}
