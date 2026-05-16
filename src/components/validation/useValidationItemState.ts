/**
 * useValidationItemState.ts
 *
 * Hook que encapsula todo el estado local, refs y manejadores de una fila
 * de ítem de validación (ValidationItemRow).
 */

import { useState, useRef, useEffect } from 'react'
import type { ValidationItem, ValidationStatus, ValidationCriticality } from '../../types/validation.types'

interface UseValidationItemStateParams {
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
 * Estado, refs y handlers reutilizables para una fila de ítem de validación.
 */
export function useValidationItemState({
    item, phaseId,
    onStatusChange, onUpdateNotes, onDelete, onUpdateText, onUpdateCriticality, onRemoveFromPhase,
}: UseValidationItemStateParams) {
    const [editingText, setEditingText] = useState(false)
    const [textValue, setTextValue] = useState(item.text)
    const [showNotes, setShowNotes] = useState(false)
    const [notesValue, setNotesValue] = useState(item.notes ?? '')
    const [confirmDelete, setConfirmDelete] = useState(false)

    const textInputRef = useRef<HTMLInputElement>(null)
    const notesAreaRef = useRef<HTMLTextAreaElement>(null)

    // Sincroniza textValue con la prop cuando cambia externamente
    useEffect(() => { if (!editingText) setTextValue(item.text) }, [item.text, editingText])

    // Sincroniza notesValue con la prop cuando cambia externamente
    useEffect(() => { if (!showNotes) setNotesValue(item.notes ?? '') }, [item.notes, showNotes])

    // Foca el input al entrar en modo edición
    useEffect(() => { if (editingText) textInputRef.current?.focus() }, [editingText])

    // Foca el textarea al abrir las notas
    useEffect(() => { if (showNotes) notesAreaRef.current?.focus() }, [showNotes])

    /** Confirma la edición del texto y actualiza si cambió. */
    const commitText = (): void => {
        const trimmed = textValue.trim()
        if (trimmed && trimmed !== item.text) onUpdateText(item.id, trimmed)
        else setTextValue(item.text)
        setEditingText(false)
    }

    /** Maneja teclas Enter y Escape en el input de texto. */
    const handleTextKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') commitText()
        if (e.key === 'Escape') { setTextValue(item.text); setEditingText(false) }
    }

    /** Confirma la edición de notas y actualiza si cambió. */
    const commitNotes = (): void => {
        const trimmed = notesValue.trim()
        if (trimmed !== (item.notes ?? '')) onUpdateNotes(item.id, trimmed)
        setShowNotes(false)
    }

    /** Maneja el clic en eliminar: primera vez pide confirmación, segunda vez elimina. */
    const handleDeleteClick = (): void => {
        if (confirmDelete) onDelete(item.id)
        else setConfirmDelete(true)
    }

    /** Resetea el estado de confirmación al salir con el ratón de la fila. */
    const handleMouseLeave = (): void => { setConfirmDelete(false) }

    /** Activa el cambio de estado del ítem. */
    const handleStatusChange = (next: ValidationStatus): void => onStatusChange(item.id, next)

    /** Elimina el ítem de la fase actual. */
    const handleRemoveFromPhase = (): void => onRemoveFromPhase(item.id, phaseId)

    /** Cicla la criticidad del ítem al siguiente valor. */
    const handleUpdateCriticality = (criticality: ValidationCriticality): void =>
        onUpdateCriticality(item.id, criticality)

    return {
        editingText, setEditingText,
        textValue, setTextValue,
        showNotes, setShowNotes,
        notesValue, setNotesValue,
        confirmDelete, setConfirmDelete,
        textInputRef, notesAreaRef,
        commitText, handleTextKeyDown,
        commitNotes, handleDeleteClick, handleMouseLeave,
        handleStatusChange, handleRemoveFromPhase, handleUpdateCriticality,
    }
}
