/**
 * ValidationItemRow.tsx
 *
 * Fila que representa un ValidationItem dentro de una fase.
 * Soporta edición inline de texto, notas, ciclo de estado, ciclo de criticidad,
 * desvinculación de fase y eliminación con confirmación.
 */

import React from 'react'
import { X, Trash2, FileText } from 'lucide-react'
import type { ValidationItem, ValidationStatus, ValidationCriticality } from '../../types/validation.types'
import { StatusButton } from './StatusButton'
import { CriticalityBadge } from './CriticalityBadge'
import { useValidationItemState } from './useValidationItemState'

// ─── Ciclo de criticidad ──────────────────────────────────────────────────────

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

/**
 * ValidationItemRow — renderiza un ítem de validación con edición inline,
 * ciclo de estado/criticidad, notas y acciones de eliminar/desvincular.
 */
export function ValidationItemRow({
    item, phaseId,
    onStatusChange, onUpdateNotes, onDelete, onUpdateText, onUpdateCriticality, onRemoveFromPhase,
}: ValidationItemRowProps): React.JSX.Element {
    const {
        editingText, setEditingText,
        textValue, setTextValue,
        showNotes, setShowNotes,
        notesValue, setNotesValue,
        confirmDelete, setConfirmDelete,
        textInputRef, notesAreaRef,
        commitText, handleTextKeyDown,
        commitNotes, handleDeleteClick, handleMouseLeave,
        handleStatusChange, handleRemoveFromPhase, handleUpdateCriticality,
    } = useValidationItemState({
        item, phaseId,
        onStatusChange, onUpdateNotes, onDelete, onUpdateText, onUpdateCriticality, onRemoveFromPhase,
    })

    return (
        <div className="group relative" onMouseLeave={handleMouseLeave}>
            {/* Fila principal */}
            <div className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-zinc-800/60 transition-colors">
                {/* Botón de ciclo de estado */}
                <StatusButton status={item.status} onClick={handleStatusChange} />

                {/* Texto editable */}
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
                        className={['min-w-0 flex-1 cursor-text truncate text-sm', item.status === 'ok' ? 'text-zinc-500 line-through' : 'text-zinc-200'].join(' ')}
                    >
                        {item.text}
                    </span>
                )}

                {/* Insignia de criticidad (clic para ciclar) */}
                <button type="button" onClick={() => handleUpdateCriticality(nextCriticality(item.criticality))} aria-label={`Criticality: ${item.criticality}. Click to change.`} className="shrink-0 transition-opacity hover:opacity-70 focus:outline-none">
                    <CriticalityBadge criticality={item.criticality} />
                </button>

                {/* Alternar notas */}
                <button type="button" onClick={() => setShowNotes((v) => !v)} aria-label="Toggle notes" className={['shrink-0 rounded p-0.5 transition-colors focus:outline-none', showNotes || item.notes ? 'text-zinc-300' : 'text-zinc-600 hover:text-zinc-400'].join(' ')}>
                    <FileText size={13} />
                </button>

                {/* Desvincular de fase */}
                <button type="button" onClick={handleRemoveFromPhase} aria-label="Remove from phase" className="shrink-0 rounded p-0.5 text-zinc-600 transition-colors hover:text-zinc-300 focus:outline-none">
                    <X size={13} />
                </button>

                {/* Eliminar ítem */}
                <button type="button" onClick={handleDeleteClick} onBlur={() => setConfirmDelete(false)} aria-label={confirmDelete ? 'Confirm delete' : 'Delete item'} className={['shrink-0 rounded p-0.5 text-xs opacity-0 transition-all group-hover:opacity-100 focus:opacity-100', confirmDelete ? 'text-red-400 hover:text-red-300' : 'text-zinc-600 hover:text-red-400'].join(' ')}>
                    {confirmDelete ? <span className="text-xs font-medium">del?</span> : <Trash2 size={13} />}
                </button>
            </div>

            {/* Textarea de notas */}
            {showNotes && (
                <div className="px-8 pb-1.5 pt-1">
                    <textarea ref={notesAreaRef} value={notesValue} onChange={(e) => setNotesValue(e.target.value)} onBlur={commitNotes} placeholder="Add notes…" rows={2} className="w-full resize-none rounded bg-zinc-800 px-2 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 outline-none focus:ring-1 focus:ring-zinc-600" />
                </div>
            )}
        </div>
    )
}

