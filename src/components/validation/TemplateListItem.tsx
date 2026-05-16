/**
 * TemplateListItem.tsx
 *
 * Representa una plantilla en la lista del TemplatesModal con sus acciones
 * de aplicar (con selector de modo append/replace) y eliminar (con
 * confirmación inline en dos pasos).
 */

import React, { useState } from 'react'
import { Trash2, ChevronRight } from 'lucide-react'
import type { ValidationTemplate } from '../../types/validation.types'
import { useTranslation } from '../../hooks/useTranslation'

type ApplyMode = 'append' | 'replace'

interface TemplateListItemProps {
    template: ValidationTemplate
    applyMode: ApplyMode
    onChangeApplyMode: (mode: ApplyMode) => void
    onApply: () => void
    onDelete: () => void
    deleting: boolean
    applying: boolean
}

/**
 * Render de una fila de plantilla con sus acciones contextuales.
 */
export function TemplateListItem({
    template,
    applyMode,
    onChangeApplyMode,
    onApply,
    onDelete,
    deleting,
    applying,
}: TemplateListItemProps): React.JSX.Element {
    const { t } = useTranslation()
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [showApplyMode, setShowApplyMode] = useState(false)

    return (
        <li className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-200">{template.name}</p>
                    {template.description && (
                        <p className="mt-0.5 truncate text-xs text-zinc-500">{template.description}</p>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                    {confirmDelete ? (
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => {
                                    onDelete()
                                    setConfirmDelete(false)
                                }}
                                disabled={deleting}
                                className="rounded bg-red-700 px-2 py-0.5 text-xs text-white hover:bg-red-600 focus:outline-none disabled:opacity-50"
                            >
                                {deleting ? '…' : 'Confirm'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(false)}
                                className="rounded bg-zinc-700 px-2 py-0.5 text-xs text-zinc-300 hover:bg-zinc-600 focus:outline-none"
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setConfirmDelete(true)}
                            aria-label={`${t('validation.deleteTemplate')} ${template.name}`}
                            className="rounded p-1 text-zinc-600 opacity-0 hover:text-red-400 focus:opacity-100 focus:outline-none [li:hover_&]:opacity-100"
                        >
                            <Trash2 size={13} />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setShowApplyMode((v) => !v)}
                        disabled={applying}
                        className="flex items-center gap-1 rounded bg-zinc-700 px-2 py-0.5 text-xs text-zinc-200 hover:bg-zinc-600 focus:outline-none disabled:opacity-50"
                    >
                        {applying ? (
                            'Applying…'
                        ) : (
                            <>
                                {t('validation.applyTemplate')}
                                <ChevronRight size={11} />
                            </>
                        )}
                    </button>
                </div>
            </div>

            {showApplyMode && (
                <div className="mt-2 rounded-md border border-zinc-600 bg-zinc-900 p-2">
                    <p className="mb-1.5 text-xs text-zinc-500">Import mode</p>
                    <div className="flex gap-2">
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-300">
                            <input
                                type="radio"
                                name={`apply-mode-${template.id}`}
                                value="append"
                                checked={applyMode === 'append'}
                                onChange={() => onChangeApplyMode('append')}
                                className="accent-blue-500"
                            />
                            {t('validation.appendMode')}
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-300">
                            <input
                                type="radio"
                                name={`apply-mode-${template.id}`}
                                value="replace"
                                checked={applyMode === 'replace'}
                                onChange={() => onChangeApplyMode('replace')}
                                className="accent-blue-500"
                            />
                            {t('validation.replaceMode')}
                        </label>
                        <button
                            type="button"
                            onClick={() => {
                                setShowApplyMode(false)
                                onApply()
                            }}
                            className="ml-auto rounded bg-blue-600 px-2 py-0.5 text-xs text-white hover:bg-blue-500 focus:outline-none"
                        >
                            Confirm
                        </button>
                    </div>
                </div>
            )}
        </li>
    )
}
