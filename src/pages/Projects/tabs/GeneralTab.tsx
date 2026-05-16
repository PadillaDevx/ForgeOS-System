/**
 * GeneralTab.tsx
 *
 * Pestaña de información general de un proyecto. Muestra metadatos en modo
 * lectura y cambia a formulario de edición bajo demanda. Incluye acción de
 * archivado inline sin usar window.confirm().
 */

import React, { useState, useEffect } from 'react'
import type { Project, ProjectStatus, ProjectMetrics } from '../../../types/project.types'
import { useTranslation } from '../../../hooks/useTranslation'
import * as projectsService from '../../../services/projects.service'
import { GeneralTabEditForm } from './GeneralTabEditForm'
import { GeneralTabReadView } from './GeneralTabReadView'

interface GeneralTabProps {
    /** Datos actuales del proyecto. */
    project: Project
    /** Se invoca cuando el proyecto es actualizado o archivado para que el padre recargue. */
    onProjectUpdate: (updated: Project) => void
}

/**
 * GeneralTab — orquesta el estado de edición, métricas y delegación de vistas.
 */
export function GeneralTab({ project, onProjectUpdate }: GeneralTabProps): React.JSX.Element {
    const { t } = useTranslation()

    const [isEditing, setIsEditing] = useState(false)
    const [name, setName] = useState(project.name)
    const [description, setDescription] = useState(project.description)
    const [color, setColor] = useState(project.color)
    const [icon, setIcon] = useState(project.icon)
    const [status, setStatus] = useState<ProjectStatus>(project.status)
    const [tagsInput, setTagsInput] = useState(project.tags.join(', '))
    const [repoName, setRepoName] = useState(project.repoName ?? '')
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)
    const [metrics, setMetrics] = useState<ProjectMetrics | null>(null)
    const [metricsLoading, setMetricsLoading] = useState(false)

    useEffect(() => {
        if (isEditing) return
        let cancelled = false
        setMetricsLoading(true)
        projectsService.getProjectMetrics(project.id)
            .then((res) => { if (!cancelled && res.success && res.data) setMetrics(res.data) })
            .catch(() => { /* métricas no críticas */ })
            .finally(() => { if (!cancelled) setMetricsLoading(false) })
        return () => { cancelled = true }
    }, [project.id, isEditing])

    const handleEdit = (): void => {
        setName(project.name); setDescription(project.description)
        setColor(project.color); setIcon(project.icon); setStatus(project.status)
        setTagsInput(project.tags.join(', ')); setRepoName(project.repoName ?? '')
        setSaveError(null); setIsEditing(true)
    }

    const handleCancel = (): void => { setIsEditing(false); setSaveError(null) }

    const handleSave = async (): Promise<void> => {
        if (!name.trim()) return
        setSaving(true); setSaveError(null)
        const tags = tagsInput.split(',').map((tag) => tag.trim()).filter(Boolean)
        try {
            const result = await projectsService.updateProject(project.id, {
                name: name.trim(), description: description.trim(), color, icon, status, tags,
                repoName: repoName.trim() || null,
            })
            if (result.success && result.data) { onProjectUpdate(result.data); setIsEditing(false) }
            else setSaveError(t('projects.errorUpdate'))
        } catch { setSaveError(t('projects.errorUpdate')) }
        finally { setSaving(false) }
    }

    if (isEditing) {
        return (
            <GeneralTabEditForm
                name={name} description={description} color={color} icon={icon}
                status={status} tagsInput={tagsInput} repoName={repoName}
                saving={saving} saveError={saveError}
                onChangeName={setName} onChangeDescription={setDescription}
                onChangeColor={setColor} onChangeIcon={setIcon}
                onChangeStatus={setStatus} onChangeTagsInput={setTagsInput}
                onChangeRepoName={setRepoName}
                onCancel={handleCancel} onSave={() => void handleSave()}
            />
        )
    }

    return (
        <GeneralTabReadView
            project={project} metrics={metrics} metricsLoading={metricsLoading}
            onEdit={handleEdit} onProjectUpdate={onProjectUpdate}
        />
    )
}

