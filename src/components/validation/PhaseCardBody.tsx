/**
 * PhaseCardBody.tsx
 *
 * Cuerpo expandido de una `PhaseCard`: estado de carga, lista de
 * `ValidationItemRow` y entrada inline para añadir un nuevo ítem.
 */

import React, { useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import type {
    ValidationItem,
    ValidationStatus,
    ValidationCriticality,
} from '../../types/validation.types'
import { ValidationItemRow } from './ValidationItemRow'

interface PhaseCardBodyProps {
    phaseId: string
    items: ValidationItem[]
    loading: boolean
    onStatusChange: (itemId: string, status: ValidationStatus) => void
    onUpdateNotes: (itemId: string, notes: string) => void
    onUpdateText: (itemId: string, text: string) => void
    onUpdateCriticality: (itemId: string, criticality: ValidationCriticality) => void
    onRemoveFromPhase: (itemId: string, phaseId: string) => void
    onDelete: (itemId: string) => void
    onCreateItem: (text: string) => Promise<void> | void
}

/**
 * Renderiza el cuerpo expandido de la tarjeta de fase.
 */
export function PhaseCardBody({
    phaseId,
    items,
    loading,
    onStatusChange,
    onUpdateNotes,
    onUpdateText,
    onUpdateCriticality,
    onRemoveFromPhase,
    onDelete,
    onCreateItem,
}: PhaseCardBodyProps): React.JSX.Element {
    const [addingItem, setAddingItem] = useState(false)
    const [newItemText, setNewItemText] = useState('')
    const newItemRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (addingItem) newItemRef.current?.focus()
    }, [addingItem])

    const commitNewItem = async (): Promise<void> => {
        const trimmed = newItemText.trim()
        if (!trimmed) {
            setAddingItem(false)
            setNewItemText('')
            return
        }
        await onCreateItem(trimmed)
        setNewItemText('')
        setAddingItem(false)
    }

    const handleNewItemKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') void commitNewItem()
        if (e.key === 'Escape') {
            setNewItemText('')
            setAddingItem(false)
        }
    }

    return (
        <div className="border-t border-zinc-800/60 px-2 pb-2 pt-1 transition-all duration-200">
            {loading ? (
                <p className="px-2 py-2 text-xs text-zinc-600">Loading…</p>
            ) : items.length === 0 ? (
                <p className="px-2 py-2 text-xs text-zinc-600">No items in this phase.</p>
            ) : (
                items.map((item) => (
                    <ValidationItemRow
                        key={item.id}
                        item={item}
                        phaseId={phaseId}
                        onStatusChange={onStatusChange}
                        onUpdateNotes={onUpdateNotes}
                        onDelete={onDelete}
                        onUpdateText={onUpdateText}
                        onUpdateCriticality={onUpdateCriticality}
                        onRemoveFromPhase={onRemoveFromPhase}
                    />
                ))
            )}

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
    )
}
