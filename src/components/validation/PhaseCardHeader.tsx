/**
 * PhaseCardHeader.tsx
 *
 * Encabezado de una `PhaseCard`: asa de arrastre, expandir/colapsar, nombre
 * editable inline, contador de progreso y controles (mover arriba/abajo,
 * eliminar con confirmación en dos pasos).
 */

import React, { useEffect, useRef, useState } from 'react'
import {
    GripVertical,
    ChevronDown,
    ChevronRight,
    Trash2,
    ArrowUp,
    ArrowDown,
} from 'lucide-react'

interface PhaseCardHeaderProps {
    phaseId: string
    name: string
    ok: number
    total: number
    expanded: boolean
    onToggleExpanded: () => void
    onRename: (phaseId: string, name: string) => void
    onMoveUp: (phaseId: string) => void
    onMoveDown: (phaseId: string) => void
    onDelete: (phaseId: string) => void
    isFirst: boolean
    isLast: boolean
    /** Atributos del sortable de dnd-kit aplicados al asa de arrastre. */
    dragAttributes: React.HTMLAttributes<HTMLButtonElement>
    /** Listeners del sortable de dnd-kit aplicados al asa de arrastre. */
    dragListeners: React.DOMAttributes<HTMLButtonElement> | undefined
}

/**
 * Renderiza el encabezado interactivo de una `PhaseCard`.
 */
export function PhaseCardHeader({
    phaseId,
    name,
    ok,
    total,
    expanded,
    onToggleExpanded,
    onRename,
    onMoveUp,
    onMoveDown,
    onDelete,
    isFirst,
    isLast,
    dragAttributes,
    dragListeners,
}: PhaseCardHeaderProps): React.JSX.Element {
    const [editingName, setEditingName] = useState(false)
    const [nameValue, setNameValue] = useState(name)
    const [confirmDelete, setConfirmDelete] = useState(false)
    const nameInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (!editingName) setNameValue(name)
    }, [name, editingName])

    useEffect(() => {
        if (editingName) nameInputRef.current?.focus()
    }, [editingName])

    const commitName = (): void => {
        const trimmed = nameValue.trim()
        if (trimmed && trimmed !== name) onRename(phaseId, trimmed)
        else setNameValue(name)
        setEditingName(false)
    }

    const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') commitName()
        if (e.key === 'Escape') {
            setNameValue(name)
            setEditingName(false)
        }
    }

    const handleDeleteClick = (): void => {
        if (confirmDelete) onDelete(phaseId)
        else setConfirmDelete(true)
    }

    return (
        <div className="flex items-center gap-2 px-3 py-2">
            <button
                type="button"
                aria-label="Drag to reorder"
                {...dragAttributes}
                {...dragListeners}
                className="shrink-0 cursor-grab text-zinc-600 hover:text-zinc-400 focus:outline-none active:cursor-grabbing"
            >
                <GripVertical size={14} />
            </button>

            <button
                type="button"
                onClick={onToggleExpanded}
                aria-label={expanded ? 'Collapse phase' : 'Expand phase'}
                className="shrink-0 text-zinc-500 hover:text-zinc-300 focus:outline-none"
            >
                {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {editingName ? (
                <input
                    ref={nameInputRef}
                    type="text"
                    value={nameValue}
                    onChange={(e) => setNameValue(e.target.value)}
                    onBlur={commitName}
                    onKeyDown={handleNameKeyDown}
                    className="min-w-0 flex-1 rounded bg-zinc-700 px-2 py-0.5 text-sm font-medium text-zinc-100 outline-none focus:ring-1 focus:ring-zinc-500"
                />
            ) : (
                <span
                    role="button"
                    tabIndex={0}
                    onClick={() => setEditingName(true)}
                    onKeyDown={(e) => e.key === 'Enter' && setEditingName(true)}
                    className="min-w-0 flex-1 cursor-text truncate text-sm font-medium text-zinc-200 hover:text-zinc-100"
                >
                    {name}
                </span>
            )}

            <span className="shrink-0 text-xs text-zinc-500">
                {ok}/{total}
            </span>

            <button
                type="button"
                onClick={() => onMoveUp(phaseId)}
                disabled={isFirst}
                aria-label="Move phase up"
                className="shrink-0 text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-30"
            >
                <ArrowUp size={13} />
            </button>

            <button
                type="button"
                onClick={() => onMoveDown(phaseId)}
                disabled={isLast}
                aria-label="Move phase down"
                className="shrink-0 text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-30"
            >
                <ArrowDown size={13} />
            </button>

            <button
                type="button"
                onClick={handleDeleteClick}
                onBlur={() => setConfirmDelete(false)}
                aria-label={confirmDelete ? 'Confirm delete phase' : 'Delete phase'}
                className={[
                    'shrink-0 rounded p-0.5 text-xs transition-all focus:outline-none',
                    confirmDelete
                        ? 'text-red-400 hover:text-red-300'
                        : 'text-zinc-600 hover:text-red-400',
                ].join(' ')}
            >
                {confirmDelete ? (
                    <span className="text-xs font-medium">del?</span>
                ) : (
                    <Trash2 size={13} />
                )}
            </button>
        </div>
    )
}
