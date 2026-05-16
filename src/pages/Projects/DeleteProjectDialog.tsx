/**
 * DeleteProjectDialog.tsx
 *
 * Diálogo de confirmación antes de eliminar un proyecto de forma permanente.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import { Button } from '../../components/ui/Button'

interface DeleteProjectDialogProps {
    onConfirm: () => void
    onCancel: () => void
}

/**
 * Modal de confirmación de borrado con botones Cancelar y Eliminar.
 */
export function DeleteProjectDialog({ onConfirm, onCancel }: DeleteProjectDialogProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            onKeyDown={(e) => { if (e.key === 'Escape') onCancel() }}
        >
            <div className="w-full max-w-sm rounded-xl border border-outline-variant/20 bg-surface-container p-5 shadow-2xl">
                <h2 id="confirm-delete-title" className="text-headline-sm font-headline-sm text-on-surface">
                    {t('projects.deleteConfirm.title')}
                </h2>
                <p className="mt-2 text-body-md text-on-surface-variant">
                    {t('projects.deleteConfirm.message')}
                </p>
                <div className="mt-4 flex gap-3">
                    <Button variant="secondary" size="sm" className="flex-1" onClick={onCancel}>
                        {t('projects.cancel')}
                    </Button>
                    <Button variant="danger" size="sm" className="flex-1" onClick={onConfirm}>
                        {t('projects.deleteConfirm.confirm')}
                    </Button>
                </div>
            </div>
        </div>
    )
}
