/**
 * SessionChecklist.tsx
 *
 * Bloque de checklist de validación técnica de la sesión: encabezado con
 * contador, lista scrollable de ítems y formulario para añadir nuevos.
 */

import React, { useState } from 'react'
import { ChecklistItemRow } from './ChecklistItemRow'
import { useTranslation } from '../../hooks/useTranslation'
import type { ChecklistItem } from '../../types/session.types'

interface SessionChecklistProps {
    items: ChecklistItem[]
    onToggle: (id: string, checked: number) => void
    onDelete: (id: string) => void
    onAdd: (text: string) => Promise<void> | void
}

/**
 * Tarjeta de checklist asociada a la sesión activa.
 */
export function SessionChecklist({
    items,
    onToggle,
    onDelete,
    onAdd,
}: SessionChecklistProps): React.JSX.Element {
    const { t } = useTranslation()
    const [newItemText, setNewItemText] = useState('')

    const completedCount = items.filter((i) => i.checked === 1).length
    const totalCount = items.length

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault()
        const text = newItemText.trim()
        if (!text) return
        await onAdd(text)
        setNewItemText('')
    }

    return (
        <div className="tonal-surface rounded-xl p-stack-md">
            <div className="mb-stack-sm flex items-center justify-between">
                <h2 className="text-label-caps font-label-caps text-on-surface-variant uppercase">
                    {t('session.checklistTitle')}
                </h2>
                {totalCount > 0 && (
                    <span className="text-code-sm font-code-sm text-on-surface-variant">
                        {completedCount}/{totalCount}
                    </span>
                )}
            </div>

            <div className="space-y-0.5 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                    <ChecklistItemRow
                        key={item.id}
                        item={item}
                        onToggle={onToggle}
                        onDelete={onDelete}
                    />
                ))}
            </div>

            <form
                onSubmit={(e) => {
                    void handleSubmit(e)
                }}
                className="mt-stack-sm"
            >
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newItemText}
                        onChange={(e) => setNewItemText(e.target.value)}
                        placeholder={t('session.addItem')}
                        className="flex-1 rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button
                        type="submit"
                        disabled={!newItemText.trim()}
                        className="rounded-lg bg-primary px-3 py-2 text-on-primary transition-colors hover:bg-primary/80 disabled:opacity-40 focus:outline-none"
                        aria-label="Add checklist item"
                    >
                        <span className="material-symbols-outlined text-[18px]">add</span>
                    </button>
                </div>
            </form>
        </div>
    )
}
