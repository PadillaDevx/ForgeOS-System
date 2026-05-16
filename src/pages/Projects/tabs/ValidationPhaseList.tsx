/**
 * ValidationPhaseList.tsx
 *
 * Lista ordenable (drag & drop) de tarjetas de fase. Encapsula el
 * `DndContext` + `SortableContext` y delega cada tarjeta a `PhaseCard`.
 */

import React from 'react'
import {
    DndContext,
    closestCenter,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    verticalListSortingStrategy,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { PhaseCard } from '../../../components/validation/PhaseCard'
import type { ValidationPhaseWithProgress } from '../../../types/validation.types'

interface ValidationPhaseListProps {
    phases: ValidationPhaseWithProgress[]
    projectId: string
    onDragEnd: (event: DragEndEvent) => void
    onDelete: (phaseId: string) => void
    onMoveUp: (phaseId: string) => void
    onMoveDown: (phaseId: string) => void
    onRename: (phaseId: string, name: string) => void
    onItemsChange: (phaseId: string) => void
}

/**
 * Renderiza la lista DnD de `PhaseCard` para un proyecto.
 */
export function ValidationPhaseList({
    phases,
    projectId,
    onDragEnd,
    onDelete,
    onMoveUp,
    onMoveDown,
    onRename,
    onItemsChange,
}: ValidationPhaseListProps): React.JSX.Element {
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    const phaseIds = phases.map((p) => p.id)

    return (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={phaseIds} strategy={verticalListSortingStrategy}>
                {phases.map((phase, idx) => (
                    <PhaseCard
                        key={phase.id}
                        phase={phase}
                        projectId={projectId}
                        isFirst={idx === 0}
                        isLast={idx === phases.length - 1}
                        onDelete={onDelete}
                        onMoveUp={onMoveUp}
                        onMoveDown={onMoveDown}
                        onRename={onRename}
                        onItemsChange={onItemsChange}
                    />
                ))}
            </SortableContext>
        </DndContext>
    )
}
