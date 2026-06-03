/**
 * PhaseCard.tsx
 *
 * Tarjeta arrastrable que representa una fase de validación con progreso.
 * Orquesta el encabezado, el cuerpo expandible y el hook `usePhaseItems` para
 * gestionar los ítems de la fase. Toda comunicación IPC se delega al hook.
 */

import React, { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ValidationPhaseWithProgress } from '../../types/validation.types'
import { PhaseCardHeader } from './PhaseCardHeader'
import { PhaseCardBody } from './PhaseCardBody'
import { usePhaseItems } from './usePhaseItems'

interface PhaseCardProps {
    phase: ValidationPhaseWithProgress
    projectId: string
    isFirst: boolean
    isLast: boolean
    onDelete: (phaseId: string) => void
    onMoveUp: (phaseId: string) => void
    onMoveDown: (phaseId: string) => void
    onRename: (phaseId: string, name: string) => void
    onItemsChange: (phaseId: string) => void
}

/**
 * PhaseCard — tarjeta de fase ordenable con lista de ítems colapsable.
 */
export function PhaseCard({
    phase,
    projectId,
    isFirst,
    isLast,
    onDelete,
    onMoveUp,
    onMoveDown,
    onRename,
    onItemsChange,
}: PhaseCardProps): React.JSX.Element {
    const [expanded, setExpanded] = useState(true)

    const {
        items,
        loadingItems,
        error,
        setError,
        handleStatusChange,
        handleUpdateNotes,
        handleUpdateText,
        handleUpdateCriticality,
        handleRemoveFromPhase,
        handleDeleteItem,
        createItem,
    } = usePhaseItems(projectId, phase.id, expanded, onItemsChange)

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable(
        { id: phase.id }
    )

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    return (
        <div ref={setNodeRef} style={style} className="mb-2">
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 transition-all duration-200">
                {error && (
                    <div className="flex items-center justify-between rounded-t-lg border-b border-red-800/50 bg-red-900/20 px-3 py-1.5 text-xs text-red-400">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => setError(null)}
                            aria-label="Dismiss error"
                            className="ml-2 shrink-0 hover:text-red-300 focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[14px] align-middle">close</span>
                        </button>
                    </div>
                )}

                <PhaseCardHeader
                    phaseId={phase.id}
                    name={phase.name}
                    ok={phase.ok}
                    total={phase.total}
                    expanded={expanded}
                    onToggleExpanded={() => setExpanded((v) => !v)}
                    onRename={onRename}
                    onMoveUp={onMoveUp}
                    onMoveDown={onMoveDown}
                    onDelete={onDelete}
                    isFirst={isFirst}
                    isLast={isLast}
                    dragAttributes={attributes as unknown as React.HTMLAttributes<HTMLButtonElement>}
                    dragListeners={listeners as unknown as React.DOMAttributes<HTMLButtonElement>}
                />

                {expanded && (
                    <PhaseCardBody
                        phaseId={phase.id}
                        items={items}
                        loading={loadingItems}
                        onStatusChange={(id, s) => void handleStatusChange(id, s)}
                        onUpdateNotes={(id, n) => void handleUpdateNotes(id, n)}
                        onUpdateText={(id, t) => void handleUpdateText(id, t)}
                        onUpdateCriticality={(id, c) => void handleUpdateCriticality(id, c)}
                        onRemoveFromPhase={(id, p) => void handleRemoveFromPhase(id, p)}
                        onDelete={(id) => void handleDeleteItem(id)}
                        onCreateItem={(text) => void createItem(text)}
                    />
                )}
            </div>
        </div>
    )
}
