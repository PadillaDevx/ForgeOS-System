/**
 * CreateProjectModal.tsx
 *
 * Modal completo de creación de proyectos locales con selectores de color e icono.
 * Gestiona su propio estado de formulario (nombre, descripción, color, icono,
 * estado, etiquetas y repo opcional) y delega el submit al callback onConfirm.
 */

import React, { useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import type { CreateProjectInput, ProjectStatus } from '../../types/project.types'
import { Button } from '../../components/ui/Button'
import { ColorPalette } from '../../components/ui/ColorPalette'
import { IconPicker } from '../../components/ui/IconPicker'
import { DEFAULT_PROJECT_COLOR, DEFAULT_PROJECT_ICON } from '../../constants/project.constants'

// ─── Props ────────────────────────────────────────────────────────────────────

export interface CreateProjectModalProps {
    onConfirm: (input: CreateProjectInput) => void
    onCancel: () => void
    creating: boolean
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function CreateProjectModal({ onConfirm, onCancel, creating }: CreateProjectModalProps): React.JSX.Element {
    const { t } = useTranslation()
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [color, setColor] = useState(DEFAULT_PROJECT_COLOR)
    const [icon, setIcon] = useState(DEFAULT_PROJECT_ICON)
    const [status, setStatus] = useState<ProjectStatus>('active')
    const [tagsInput, setTagsInput] = useState('')
    const [repoName, setRepoName] = useState('')

    const canSubmit = name.trim().length > 0 && !creating

    const handleSubmit = (): void => {
        if (!canSubmit) return
        const tags = tagsInput
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        onConfirm({
            name: name.trim(),
            description: description.trim() || undefined,
            color,
            icon,
            status,
            tags,
            repoName: repoName.trim() || undefined,
        })
    }

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>): void => {
        if (e.target === e.currentTarget) onCancel()
    }

    const statusOptions: ProjectStatus[] = ['active', 'paused', 'completed', 'archived']

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
            onClick={handleBackdropClick}
            onKeyDown={(e) => { if (e.key === 'Escape') onCancel() }}
        >
            <div className="w-full max-w-md rounded-xl border border-outline-variant/20 bg-surface-container shadow-2xl">
                {/* Cabecera */}
                <div className="border-b border-outline-variant/10 px-5 py-4">
                    <h2
                        id="create-project-title"
                        className="text-headline-sm font-headline-sm text-on-surface"
                    >
                        {t('projects.create')}
                    </h2>
                </div>

                {/* Cuerpo */}
                <div className="max-h-[70vh] overflow-y-auto p-5 space-y-4">
                    {/* Nombre */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.name')} <span className="text-error">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('projects.namePlaceholder')}
                            autoFocus
                            onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit() }}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                    </div>
                    {/* Descripción */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.description')}
                        </label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t('projects.descriptionPlaceholder')}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                    </div>
                    {/* Color */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.color')}
                        </label>
                        <ColorPalette value={color} onChange={setColor} />
                    </div>
                    {/* Icono */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.icon')}
                        </label>
                        <IconPicker value={icon} onChange={setIcon} />
                    </div>
                    {/* Estado */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.status')}
                        </label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            {statusOptions.map((s) => (
                                <option key={s} value={s}>
                                    {t(`projects.status.${s}` as Parameters<typeof t>[0])}
                                </option>
                            ))}
                        </select>
                    </div>
                    {/* Etiquetas */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.tags')}
                        </label>
                        <input
                            type="text"
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                            placeholder={t('projects.tagsPlaceholder')}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                            {t('projects.tagsHelp')}
                        </p>
                    </div>
                    {/* Repo (opcional) */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.repo')}{' '}
                            <span className="font-normal text-on-surface-variant/60">{t('projects.optional')}</span>
                        </label>
                        <input
                            type="text"
                            value={repoName}
                            onChange={(e) => setRepoName(e.target.value)}
                            placeholder="owner/repo-name"
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 font-mono text-code-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                    </div>
                </div>

                {/* Pie */}
                <div className="flex gap-3 border-t border-outline-variant/10 px-5 py-4">
                    <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={onCancel}
                        disabled={creating}
                    >
                        {t('projects.cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        className="flex-1"
                        onClick={handleSubmit}
                        disabled={!canSubmit}
                        loading={creating}
                    >
                        {t('projects.create')}
                    </Button>
                </div>
            </div>
        </div>
    )
}
