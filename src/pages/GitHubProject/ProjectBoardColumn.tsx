/**
 * ProjectBoardColumn.tsx
 *
 * Columna del tablero Kanban de GitHub Projects v2.
 * Agrupa ítems por opción de estado y actúa como zona de drop para drag-and-drop nativo.
 * Soporta colapso y expansión cuando hay más de 5 ítems.
 * Utilizada por GitHubProjectPage.
 */

import React, { useState } from 'react'
import type { GitHubProjectItem } from '../../types/github.types'
import { ItemCard } from './ProjectBoardItem'
import { resolveGhColor } from './ProjectBoardItem'

const COLLAPSED_LIMIT = 5

export interface KanbanColumnProps {
    name: string
    color: string
    optionId: string | null
    items: GitHubProjectItem[]
    draggingItemId: string | null
    dragOverId: string | null
    canDrag: boolean
    onDragStart: (e: React.DragEvent, itemId: string) => void
    onDragEnd: () => void
    onDragOver: (e: React.DragEvent, optionId: string | null) => void
    onDrop: (optionId: string | null) => void
}

/**
 * Columna Kanban con encabezado de color, lista de ítems y zona de drop.
 */
export function KanbanColumn({
    name, color, optionId, items,
    draggingItemId, dragOverId, canDrag,
    onDragStart, onDragEnd, onDragOver, onDrop,
}: KanbanColumnProps): React.JSX.Element {
    const [expanded, setExpanded] = useState(false)
    const c = resolveGhColor(color)
    const isOver = dragOverId === (optionId ?? '__no_status__')

    // Mientras se arrastra, mostrar todos los ítems (todas las columnas son destinos válidos)
    const showAll = draggingItemId !== null || expanded || items.length <= COLLAPSED_LIMIT
    const visibleItems = showAll ? items : items.slice(0, COLLAPSED_LIMIT)
    const hiddenCount = items.length - COLLAPSED_LIMIT

    return (
        <div
            className="flex flex-col gap-2.5 w-[272px] min-w-[272px]"
            onDragOver={(e) => { e.preventDefault(); onDragOver(e, optionId) }}
            onDrop={(e) => { e.preventDefault(); onDrop(optionId) }}
        >
            {/* Encabezado de columna */}
            <div className="flex items-center gap-2 px-1 py-0.5">
                <span className={`w-3 h-3 rounded-full shrink-0 ${c.dot}`} />
                <span className="text-sm font-medium text-on-surface">{name}</span>
                <span className="ml-auto text-xs text-on-surface-variant/50 bg-outline-variant/15 rounded-full px-2 py-0.5 font-mono tabular-nums">
                    {items.length}
                </span>
            </div>

            {/* Lista de ítems — zona de drop */}
            <div
                className={`flex flex-col gap-2 rounded-xl p-1.5 transition-all ${
                    isOver
                        ? 'bg-primary/8 ring-2 ring-primary/30 ring-dashed'
                        : draggingItemId
                            ? 'bg-outline-variant/5 ring-1 ring-dashed ring-outline-variant/20'
                            : ''
                }`}
            >
                {visibleItems.map((item) => (
                    <ItemCard
                        key={item.id}
                        item={item}
                        draggable={canDrag}
                        isDragging={draggingItemId === item.id}
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                    />
                ))}

                {/* Indicador de drop al fondo o placeholder si la columna está vacía */}
                {isOver ? (
                    <div className="rounded-md border-2 border-dashed border-primary/40 py-3 flex items-center justify-center">
                        <p className="text-xs text-primary/60">Soltar aquí</p>
                    </div>
                ) : items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-outline-variant/20 py-10 flex items-center justify-center">
                        <p className="text-xs text-on-surface-variant/30">
                            {draggingItemId ? 'Soltar aquí' : 'Sin items'}
                        </p>
                    </div>
                ) : null}
            </div>

            {/* Colapsar / expandir — oculto mientras se arrastra */}
            {items.length > COLLAPSED_LIMIT && draggingItemId === null && (
                <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="text-xs text-on-surface-variant/50 hover:text-primary transition-colors text-center py-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
                >
                    {expanded ? 'Ver menos' : `Ver ${hiddenCount} más`}
                </button>
            )}
        </div>
    )
}
