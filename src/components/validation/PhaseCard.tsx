/**
 * @file PhaseCard.tsx
 * @description A draggable card representing a ValidationPhaseWithProgress.
 * Supports inline name editing, expand/collapse, reordering via dnd-kit,
 * and an inline "add item" form at the bottom of the item list.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, ChevronDown, ChevronRight, Trash2, Plus, ArrowUp, ArrowDown } from 'lucide-react'
import type {
    ValidationPhaseWithProgress,
    ValidationItem,
    ValidationStatus,
    ValidationCriticality,
} from '../../types/validation.types'
import { ValidationItemRow } from './ValidationItemRow'
import * as ipc from '../../services/ipc.bridge'

// ─── Props ────────────────────────────────────────────────────────────────────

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

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * PhaseCard — sortable phase card with collapsible item list, inline editing,
 * and item management.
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
    const [expanded, setExpanded]     = useState(true)
    const [editingName, setEditingName] = useState(false)
    const [nameValue, setNameValue]   = useState(phase.name)
    const [items, setItems]           = useState<ValidationItem[]>([])
    const [loadingItems, setLoadingItems] = useState(false)
    const [addingItem, setAddingItem] = useState(false)
    const [newItemText, setNewItemText] = useState('')
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const nameInputRef  = useRef<HTMLInputElement>(null)
    const newItemRef    = useRef<HTMLInputElement>(null)

    // dnd-kit sortable setup
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: phase.id })

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    // Sync name if prop changes
    useEffect(() => {
        if (!editingName) setNameValue(phase.name)
    }, [phase.name, editingName])

    // Focus name input when editing
    useEffect(() => {
        if (editingName) nameInputRef.current?.focus()
    }, [editingName])

    // Focus new item input when adding
    useEffect(() => {
        if (addingItem) newItemRef.current?.focus()
    }, [addingItem])

    // Load items when expanded
    useEffect(() => {
        if (!expanded) return
        let cancelled = false
        const load = async (): Promise<void> => {
            setLoadingItems(true)
            try {
                const res = await ipc.validationGetPhaseItems(phase.id)
                if (!cancelled && res.success && res.data) setItems(res.data)
            } finally {
                if (!cancelled) setLoadingItems(false)
            }
        }
        void load()
        return () => { cancelled = true }
    }, [phase.id, expanded])

    // ── Name edit ─────────────────────────────────────────────────────────────

    const commitName = (): void => {
        const trimmed = nameValue.trim()
        if (trimmed && trimmed !== phase.name) {
            onRename(phase.id, trimmed)
        } else {
            setNameValue(phase.name)
        }
        setEditingName(false)
    }

    const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') commitName()
        if (e.key === 'Escape') {
            setNameValue(phase.name)
            setEditingName(false)
        }
    }

    // ── Item actions ──────────────────────────────────────────────────────────

    const handleStatusChange = useCallback(async (itemId: string, status: ValidationStatus): Promise<void> => {
        const res = await ipc.validationUpdateItemStatus(itemId, status)
        if (res.success && res.data) {
            setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
            onItemsChange(phase.id)
        } else if (!res.success) {
            setError('Failed to update status. Please try again.')
        }
    }, [phase.id, onItemsChange])

    const handleUpdateNotes = useCallback(async (itemId: string, notes: string): Promise<void> => {
        const current = items.find((it) => it.id === itemId)
        if (!current) return
        const res = await ipc.validationUpdateItemStatus(itemId, current.status, notes)
        if (res.success && res.data) {
            setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
        } else if (!res.success) {
            setError('Failed to save notes. Please try again.')
        }
    }, [items])

    const handleUpdateText = useCallback(async (itemId: string, text: string): Promise<void> => {
        const res = await ipc.validationUpdateItem(itemId, { text })
        if (res.success && res.data) {
            setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
        } else if (!res.success) {
            setError('Failed to update item text. Please try again.')
        }
    }, [])

    const handleUpdateCriticality = useCallback(async (itemId: string, criticality: ValidationCriticality): Promise<void> => {
        const res = await ipc.validationUpdateItem(itemId, { criticality })
        if (res.success && res.data) {
            setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
        } else if (!res.success) {
            setError('Failed to update criticality. Please try again.')
        }
    }, [])

    const handleRemoveFromPhase = useCallback(async (itemId: string, pid: string): Promise<void> => {
        const res = await ipc.validationRemoveItemFromPhase(itemId, pid)
        if (res.success) {
            setItems((prev) => prev.filter((it) => it.id !== itemId))
            onItemsChange(phase.id)
        } else {
            setError('Failed to remove item from phase. Please try again.')
        }
    }, [phase.id, onItemsChange])

    const handleDeleteItem = useCallback(async (itemId: string): Promise<void> => {
        const res = await ipc.validationDeleteItem(itemId)
        if (res.success) {
            setItems((prev) => prev.filter((it) => it.id !== itemId))
            onItemsChange(phase.id)
        } else {
            setError('Failed to delete item. Please try again.')
        }
    }, [phase.id, onItemsChange])

    // ── Add item ──────────────────────────────────────────────────────────────

    const commitNewItem = useCallback(async (): Promise<void> => {
        const trimmed = newItemText.trim()
        if (!trimmed) {
            setAddingItem(false)
            setNewItemText('')
            return
        }
        const res = await ipc.validationCreateItem(projectId, trimmed, 'normal', phase.id)
        if (res.success && res.data) {
            setItems((prev) => [...prev, res.data!])
            onItemsChange(phase.id)
        } else if (!res.success) {
            setError('Failed to create item. Please try again.')
        }
        setNewItemText('')
        setAddingItem(false)
    }, [newItemText, projectId, phase.id, onItemsChange])

    const handleNewItemKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') void commitNewItem()
        if (e.key === 'Escape') {
            setNewItemText('')
            setAddingItem(false)
        }
    }

    // ── Delete phase ──────────────────────────────────────────────────────────

    const handleDeletePhase = (): void => {
        if (confirmDelete) {
            onDelete(phase.id)
        } else {
            setConfirmDelete(true)
        }
    }

    // ─────────────────────────────────────────────────────────────────────────

    return (
        <div ref={setNodeRef} style={style} className="mb-2">
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 transition-all duration-200">
                {/* Error banner */}
                {error && (
                    <div className="flex items-center justify-between rounded-t-lg border-b border-red-800/50 bg-red-900/20 px-3 py-1.5 text-xs text-red-400">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => setError(null)}
                            aria-label="Dismiss error"
                            className="ml-2 shrink-0 hover:text-red-300 focus:outline-none"
                        >
                            ✕
                        </button>
                    </div>
                )}
                {/* ── Header ─────────────────────────────────────────────── */}
                <div className="flex items-center gap-2 px-3 py-2">
                    {/* Drag handle */}
                    <button
                        type="button"
                        aria-label="Drag to reorder"
                        {...attributes}
                        {...listeners}
                        className="shrink-0 cursor-grab text-zinc-600 hover:text-zinc-400 focus:outline-none active:cursor-grabbing"
                    >
                        <GripVertical size={14} />
                    </button>

                    {/* Expand/collapse */}
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        aria-label={expanded ? 'Collapse phase' : 'Expand phase'}
                        className="shrink-0 text-zinc-500 hover:text-zinc-300 focus:outline-none"
                    >
                        {expanded
                            ? <ChevronDown size={14} />
                            : <ChevronRight size={14} />}
                    </button>

                    {/* Phase name (editable) */}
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
                            {phase.name}
                        </span>
                    )}

                    {/* Progress counter */}
                    <span className="shrink-0 text-xs text-zinc-500">
                        {phase.ok}/{phase.total}
                    </span>

                    {/* Move up */}
                    <button
                        type="button"
                        onClick={() => onMoveUp(phase.id)}
                        disabled={isFirst}
                        aria-label="Move phase up"
                        className="shrink-0 text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-30"
                    >
                        <ArrowUp size={13} />
                    </button>

                    {/* Move down */}
                    <button
                        type="button"
                        onClick={() => onMoveDown(phase.id)}
                        disabled={isLast}
                        aria-label="Move phase down"
                        className="shrink-0 text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-30"
                    >
                        <ArrowDown size={13} />
                    </button>

                    {/* Delete phase */}
                    <button
                        type="button"
                        onClick={handleDeletePhase}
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

                {/* ── Body ───────────────────────────────────────────────── */}
                {expanded && (
                    <div className="border-t border-zinc-800/60 px-2 pb-2 pt-1 transition-all duration-200">
                        {loadingItems ? (
                            <p className="px-2 py-2 text-xs text-zinc-600">Loading…</p>
                        ) : items.length === 0 ? (
                            <p className="px-2 py-2 text-xs text-zinc-600">No items in this phase.</p>
                        ) : (
                            items.map((item) => (
                                <ValidationItemRow
                                    key={item.id}
                                    item={item}
                                    phaseId={phase.id}
                                    onStatusChange={(id, s) => void handleStatusChange(id, s)}
                                    onUpdateNotes={(id, n) => void handleUpdateNotes(id, n)}
                                    onDelete={(id) => void handleDeleteItem(id)}
                                    onUpdateText={(id, t) => void handleUpdateText(id, t)}
                                    onUpdateCriticality={(id, c) => void handleUpdateCriticality(id, c)}
                                    onRemoveFromPhase={(id, p) => void handleRemoveFromPhase(id, p)}
                                />
                            ))
                        )}

                        {/* Add item inline */}
                        {addingItem ? (
                            <div className="mt-1 flex items-center gap-2 px-2">
                                <input
                                    ref={newItemRef}
                                    type="text"
                                    value={newItemText}
                                    onChange={(e) => setNewItemText(e.target.value)}
                                    onBlur={() => void commitNewItem()}
                                    onKeyDown={handleNewItemKeyDown}
                                    placeholder="Item text…"
                                    className="min-w-0 flex-1 rounded bg-zinc-700 px-2 py-1 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:ring-1 focus:ring-zinc-500"
                                />
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setAddingItem(true)}
                                className="mt-1 flex items-center gap-1.5 rounded px-2 py-1 text-xs text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none"
                            >
                                <Plus size={12} />
                                Add item
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
