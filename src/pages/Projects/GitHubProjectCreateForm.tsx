/**
 * GitHubProjectCreateForm.tsx
 *
 * Formulario inline para crear un nuevo GitHub Project v2.
 * Muestra campos de título y descripción con botones de confirmar/cancelar.
 * Usado por GitHubProjectsSection cuando el usuario activa la creación.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import { Button } from '../../components/ui/Button'

// ─── Props ────────────────────────────────────────────────────────────────────

export interface GitHubProjectCreateFormProps {
    newTitle: string
    newDesc: string
    creating: boolean
    onTitleChange: (value: string) => void
    onDescChange: (value: string) => void
    onSubmit: () => void
    onCancel: () => void
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function GitHubProjectCreateForm({ newTitle, newDesc, creating, onTitleChange, onDescChange, onSubmit, onCancel }: GitHubProjectCreateFormProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <div className="tonal-surface rounded-xl px-4 py-4 flex flex-col gap-3">
            <p className="text-body-md font-semibold text-on-surface">Nuevo proyecto de GitHub</p>
            <input
                type="text"
                value={newTitle}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="Título del proyecto *"
                className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                onKeyDown={(e) => { if (e.key === 'Enter') onSubmit() }}
                autoFocus
            />
            <input
                type="text"
                value={newDesc}
                onChange={(e) => onDescChange(e.target.value)}
                placeholder="Descripción breve (opcional)"
                className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <div className="flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="text-label-caps font-label-caps text-on-surface-variant hover:text-on-surface transition-colors px-3 py-1.5 focus:outline-none"
                >
                    {t('projects.cancel')}
                </button>
                <Button variant="primary" size="sm" onClick={onSubmit} disabled={!newTitle.trim() || creating}>
                    {creating ? 'Creando…' : 'Crear'}
                </Button>
            </div>
        </div>
    )
}
