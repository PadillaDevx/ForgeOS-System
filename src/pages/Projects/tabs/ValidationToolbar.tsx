/**
 * ValidationToolbar.tsx
 *
 * Barra de herramientas de la pestaña de validación: botones para añadir fase,
 * importar JSON y abrir el modal de plantillas. También expone el input file
 * oculto vinculado mediante ref.
 */

import React from 'react'
import { Plus, FileJson, LayoutTemplate } from 'lucide-react'

interface ValidationToolbarProps {
    /** Ref al input file oculto, controlado por el padre. */
    fileInputRef: React.RefObject<HTMLInputElement>
    /** Acción de "Add Phase". */
    onAddPhase: () => void
    /** Cambio del input file (archivo seleccionado). */
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    /** Acción de "Load Template". */
    onOpenTemplates: () => void
}

/**
 * Renderiza la fila superior de acciones de la pestaña de validación.
 */
export function ValidationToolbar({
    fileInputRef,
    onAddPhase,
    onFileChange,
    onOpenTemplates,
}: ValidationToolbarProps): React.JSX.Element {
    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={onAddPhase}
                className="flex items-center gap-1.5 rounded-lg bg-secondary-container px-3 py-1.5 text-label-caps font-label-caps text-on-secondary-container transition-colors hover:bg-secondary-container/80 focus:outline-none"
            >
                <Plus size={13} />
                Add Phase
            </button>

            <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={onFileChange}
                className="sr-only"
                aria-hidden="true"
                tabIndex={-1}
            />
            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-outline-variant/20 px-3 py-1.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:text-primary hover:border-primary focus:outline-none"
            >
                <FileJson size={13} />
                Import JSON
            </button>

            <button
                type="button"
                onClick={onOpenTemplates}
                className="flex items-center gap-1.5 rounded-lg border border-outline-variant/20 px-3 py-1.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:text-primary hover:border-primary focus:outline-none"
            >
                <LayoutTemplate size={13} />
                Load Template
            </button>
        </div>
    )
}
