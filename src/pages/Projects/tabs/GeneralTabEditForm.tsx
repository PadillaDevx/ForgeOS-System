/**
 * GeneralTabEditForm.tsx
 *
 * Formulario de edición de los metadatos de un proyecto.
 * Se muestra cuando el usuario activa el modo edición en GeneralTab.
 */

import React from 'react'
import type { ProjectStatus } from '../../../types/project.types'
import { ColorPalette } from '../../../components/ui/ColorPalette'
import { IconPicker } from '../../../components/ui/IconPicker'
import { Button } from '../../../components/ui/Button'
import { useTranslation } from '../../../hooks/useTranslation'

/** Opciones de estado disponibles para un proyecto. */
const STATUS_OPTIONS: ProjectStatus[] = ['active', 'paused', 'completed', 'archived']

interface GeneralTabEditFormProps {
    name: string
    description: string
    color: string
    icon: string
    status: ProjectStatus
    tagsInput: string
    repoName: string
    saving: boolean
    saveError: string | null
    onChangeName: (v: string) => void
    onChangeDescription: (v: string) => void
    onChangeColor: (v: string) => void
    onChangeIcon: (v: string) => void
    onChangeStatus: (v: ProjectStatus) => void
    onChangeTagsInput: (v: string) => void
    onChangeRepoName: (v: string) => void
    onCancel: () => void
    onSave: () => void
}

/**
 * Formulario de edición de proyecto con todos los campos de metadatos.
 */
export function GeneralTabEditForm({
    name, description, color, icon, status, tagsInput, repoName,
    saving, saveError,
    onChangeName, onChangeDescription, onChangeColor, onChangeIcon,
    onChangeStatus, onChangeTagsInput, onChangeRepoName,
    onCancel, onSave,
}: GeneralTabEditFormProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <div className="space-y-5 p-6">
            <div>
                <label htmlFor="project-edit-name" className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                    {t('projects.name')} <span className="text-red-400">*</span>
                </label>
                <input id="project-edit-name" type="text" value={name} onChange={(e) => onChangeName(e.target.value)} autoFocus className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div>
                <label htmlFor="project-edit-description" className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">{t('projects.description')}</label>
                <input id="project-edit-description" type="text" value={description} onChange={(e) => onChangeDescription(e.target.value)} placeholder={t('projects.descriptionPlaceholder')} className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div>
                <label htmlFor="project-edit-status" className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">{t('projects.status')}</label>
                <select id="project-edit-status" value={status} onChange={(e) => onChangeStatus(e.target.value as ProjectStatus)} className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary">
                    {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{t(`projects.status.${s}` as Parameters<typeof t>[0])}</option>
                    ))}
                </select>
            </div>
            <div>
                <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">{t('projects.color')}</label>
                <ColorPalette value={color} onChange={onChangeColor} />
            </div>
            <div>
                <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">{t('projects.icon')}</label>
                <IconPicker value={icon} onChange={onChangeIcon} />
            </div>
            <div>
                <label htmlFor="project-edit-tags" className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">{t('projects.tags')}</label>
                <input id="project-edit-tags" type="text" value={tagsInput} onChange={(e) => onChangeTagsInput(e.target.value)} placeholder={t('projects.tagsPlaceholder')} className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
                <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">{t('projects.tagsHelp')}</p>
            </div>
            <div>
                <label htmlFor="project-edit-repo" className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">{t('projects.repo')}</label>
                <input id="project-edit-repo" type="text" value={repoName} onChange={(e) => onChangeRepoName(e.target.value)} placeholder="owner/repo-name" className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-code-sm font-code-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            {saveError && <p role="alert" className="font-sans text-xs text-red-400">{saveError}</p>}
            <div className="flex gap-3 pt-1">
                <Button variant="secondary" size="sm" onClick={onCancel} disabled={saving}>{t('projects.cancel')}</Button>
                <Button variant="primary" size="sm" onClick={onSave} disabled={!name.trim() || saving} loading={saving}>{t('projects.save')}</Button>
            </div>
        </div>
    )
}
