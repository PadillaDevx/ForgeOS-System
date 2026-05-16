/**
 * TemplatesModal.tsx
 *
 * Modal para gestionar plantillas de validación: listar, aplicar, eliminar
 * y guardar el proyecto actual como nueva plantilla.
 *
 * Orquesta el hook `useTemplates` y los componentes presentacionales
 * `TemplateListItem` y `TemplateSaveForm`. Delega las operaciones IPC al
 * servicio `validation.service`.
 */

import React from 'react'
import { X, LayoutTemplate } from 'lucide-react'
import { Spinner } from '../ui/Spinner'
import { useTranslation } from '../../hooks/useTranslation'
import { useTemplates } from './useTemplates'
import { TemplateListItem } from './TemplateListItem'
import { TemplateSaveForm } from './TemplateSaveForm'

interface TemplatesModalProps {
    onApply: (templateId: string, mode: 'append' | 'replace') => Promise<void>
    onSave: (name: string, description?: string) => Promise<void>
    onClose: () => void
}

/**
 * Modal de plantillas: composición de lista + formulario de guardar.
 */
export function TemplatesModal({
    onApply,
    onSave,
    onClose,
}: TemplatesModalProps): React.JSX.Element {
    const { t } = useTranslation()
    const {
        templates,
        loading,
        error,
        setError,
        deletingId,
        applyingId,
        applyModes,
        setApplyMode,
        handleDelete,
        handleApply,
        fetchTemplates,
    } = useTemplates(onApply)

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="templates-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
            <div className="flex w-full max-w-lg flex-col rounded-lg border border-zinc-700 bg-zinc-900 shadow-2xl">
                {/* Encabezado */}
                <div className="flex items-center justify-between border-b border-zinc-700 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <LayoutTemplate size={16} className="text-zinc-400" />
                        <h2
                            id="templates-modal-title"
                            className="text-sm font-semibold text-zinc-200"
                        >
                            {t('validation.templates')}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close templates modal"
                        className="rounded p-1 text-zinc-500 hover:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* Cuerpo */}
                <div className="flex-1 overflow-y-auto px-4 py-4" style={{ maxHeight: '60vh' }}>
                    {error && (
                        <div className="mb-3 flex items-center justify-between rounded-md border border-red-800/50 bg-red-900/20 px-3 py-2 text-xs text-red-400">
                            <span>{error}</span>
                            <button
                                type="button"
                                onClick={() => setError(null)}
                                aria-label="Dismiss error"
                                className="ml-2 shrink-0 hover:text-red-300 focus:outline-none"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex h-20 items-center justify-center">
                            <Spinner size="sm" />
                        </div>
                    ) : templates.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 py-8 text-center">
                            <LayoutTemplate size={28} className="text-zinc-600" />
                            <p className="text-sm font-medium text-zinc-400">
                                {t('validation.noTemplates')}
                            </p>
                            <p className="text-xs text-zinc-600">
                                {t('validation.noTemplatesHint')}
                            </p>
                        </div>
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {templates.map((template) => (
                                <TemplateListItem
                                    key={template.id}
                                    template={template}
                                    applyMode={applyModes[template.id] ?? 'append'}
                                    onChangeApplyMode={(mode) => setApplyMode(template.id, mode)}
                                    onApply={() => void handleApply(template.id)}
                                    onDelete={() => void handleDelete(template.id)}
                                    deleting={deletingId === template.id}
                                    applying={applyingId === template.id}
                                />
                            ))}
                        </ul>
                    )}
                </div>

                {/* Guardar actual como plantilla */}
                <div className="border-t border-zinc-700 px-4 py-3">
                    <TemplateSaveForm onSave={onSave} onSaved={() => void fetchTemplates()} />
                </div>
            </div>
        </div>
    )
}
