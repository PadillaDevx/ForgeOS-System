/**
 * @file ValidationItemRow.tsx
 * @description A single row representing a ValidationItem inside a phase.
 * Supports inline text editing, inline notes editing, status cycling,
 * criticality cycling, removing from phase, and deleting the item.
 */

import React, { useState, useRef, useEffect } from 'react'
import { X, Trash2, FileText } from 'lucide-react'
import type { ValidationItem, ValidationStatus, ValidationCriticality } from '../../types/validation.types'
import { StatusButton } from './StatusButton'
import { CriticalityBadge } from './CriticalityBadge'

// ─── Criticality cycle ────────────────────────────────────────────────────────

const CRITICALITY_CYCLE: ValidationCriticality[] = ['normal', 'low', 'high', 'critical']

function nextCriticality(c: ValidationCriticality): ValidationCriticality {
    const idx = CRITICALITY_CYCLE.indexOf(c)
    return CRITICALITY_CYCLE[(idx + 1) % CRITICALITY_CYCLE.length]
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ValidationItemRowProps {
    item: ValidationItem
    phaseId: string
    onStatusChange: (itemId: string, status: ValidationStatus) => void
    onUpdateNotes: (itemId: string, notes: string) => void
    onDelete: (itemId: string) => void
    onUpdateText: (itemId: string, text: string) => void
    onUpdateCriticality: (itemId: string, criticality: ValidationCriticality) => void
    onRemoveFromPhase: (itemId: string, phaseId: string) => void
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * ValidationItemRow — renders a single validation item with inline editing,
 * status cycling, criticality cycling, notes toggle, and remove/delete actions.
 */
export function ValidationItemRow({
    item,
    phaseId,
    onStatusChange,
    onUpdateNotes,
    onDelete,
    onUpdateText,
    onUpdateCriticality,
    onRemoveFromPhase,
}: ValidationItemRowProps): React.JSX.Element {
    const [editingText, setEditingText]   = useState(false)
    const [textValue, setTextValue]       = useState(item.text)
    const [showNotes, setShowNotes]       = useState(false)
    const [notesValue, setNotesValue]     = useState(item.notes ?? '')
    const [confirmDelete, setConfirmDelete] = useState(false)

    const textInputRef  = useRef<HTMLInputElement>(null)
    const notesAreaRef  = useRef<HTMLTextAreaElement>(null)

    // Keep local text in sync if prop changes externally
    useEffect(() => {
        if (!editingText) setTextValue(item.text)
    }, [item.text, editingText])

    useEffect(() => {
        if (!showNotes) setNotesValue(item.notes ?? '')
    }, [item.notes, showNotes])

    // Focus input when entering edit mode
    useEffect(() => {
        if (editingText) textInputRef.current?.focus()
    }, [editingText])

    useEffect(() => {
        if (showNotes) notesAreaRef.current?.focus()
    }, [showNotes])

    // ── Text edit handlers ────────────────────────────────────────────────────

    const commitText = (): void => {
        const trimmed = textValue.trim()
        if (trimmed && trimmed !== item.text) {
            onUpdateText(item.id, trimmed)
        } else {
            setTextValue(item.text)
        }
        setEditingText(false)
    }

    const handleTextKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') commitText()
        if (e.key === 'Escape') {
            setTextValue(item.text)
            setEditingText(false)
        }
    }

    // ── Notes handlers ────────────────────────────────────────────────────────

    const commitNotes = (): void => {
        const trimmed = notesValue.trim()
        if (trimmed !== (item.notes ?? '')) {
            onUpdateNotes(item.id, trimmed)
        }
        setShowNotes(false)
    }

    // ── Delete handlers ───────────────────────────────────────────────────────

    const handleDeleteClick = (): void => {
        if (confirmDelete) {
            onDelete(item.id)
        } else {
            setConfirmDelete(true)
        }
    }

    // Reset confirm state when mouse leaves row
    const handleMouseLeave = (): void => {
        setConfirmDelete(false)
    }

    return (
        <div
            className="group relative"
            onMouseLeave={handleMouseLeave}
        >
            {/* ── Main row ─────────────────────────────────────────────────── */}
            <div className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-zinc-800/60 transition-colors">
                {/* Status cycle button */}
                <StatusButton
                    status={item.status}
                    onClick={(next) => onStatusChange(item.id, next)}
                />

                {/* Editable text */}
                {editingText ? (
                    <input
                        ref={textInputRef}
                        type="text"
                        value={textValue}
                        onChange={(e) => setTextValue(e.target.value)}
                        onBlur={commitText}
                        onKeyDown={handleTextKeyDown}
                        className="min-w-0 flex-1 rounded bg-zinc-700 px-2 py-0.5 text-sm text-zinc-100 outline-none focus:ring-1 focus:ring-zinc-500"
                    />
                ) : (
                    <span
                        role="button"
                        tabIndex={0}
                        onClick={() => setEditingText(true)}
                        onKeyDown={(e) => e.key === 'Enter' && setEditingText(true)}
                        className={[
                            'min-w-0 flex-1 cursor-text truncate text-sm',
                            item.status === 'ok'
                                ? 'text-zinc-500 line-through'
                                : 'text-zinc-200',
                        ].join(' ')}
                    >
                        {item.text}
                    </span>
                )}

                {/* Criticality badge (click to cycle) */}
                <button
                    type="button"
                    onClick={() => onUpdateCriticality(item.id, nextCriticality(item.criticality))}
                    aria-label={`Criticality: ${item.criticality}. Click to change.`}
                    className="shrink-0 transition-opacity hover:opacity-70 focus:outline-none"
                >
                    <CriticalityBadge criticality={item.criticality} />
                </button>

                {/* Notes toggle */}
                <button
                    type="button"
                    onClick={() => setShowNotes((v) => !v)}
                    aria-label="Toggle notes"
                    className={[
                        'shrink-0 rounded p-0.5 transition-colors focus:outline-none',
                        showNotes || item.notes
                            ? 'text-zinc-300'
                            : 'text-zinc-600 hover:text-zinc-400',
                    ].join(' ')}
                >
                    <FileText size={13} />
                </button>

                {/* Remove from phase */}
                <button
                    type="button"
                    onClick={() => onRemoveFromPhase(item.id, phaseId)}
                    aria-label="Remove from phase"
                    className="shrink-0 rounded p-0.5 text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none"
                >
                    <X size={13} />
                </button>

                {/* Delete item — visible on hover or focus for keyboard accessibility */}
                <button
                    type="button"
                    onClick={handleDeleteClick}
                    onBlur={() => setConfirmDelete(false)}
                    aria-label={confirmDelete ? 'Confirm delete' : 'Delete item'}
                    className={[
                        'shrink-0 rounded p-0.5 text-xs opacity-0 transition-all group-hover:opacity-100 focus:opacity-100',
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

            {/* ── Notes textarea ────────────────────────────────────────────── */}
            {showNotes && (
                <div className="px-8 pb-1.5 pt-1">
                    <textarea
                        ref={notesAreaRef}
                        value={notesValue}
                        onChange={(e) => setNotesValue(e.target.value)}
                        onBlur={commitNotes}
                        placeholder="Add notes…"
                        rows={2}
                        className="w-full resize-none rounded bg-zinc-800 px-2 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 outline-none focus:ring-1 focus:ring-zinc-600"
                    />
                </div>
            )}
        </div>
    )
}
