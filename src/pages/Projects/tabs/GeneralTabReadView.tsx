/**
 * GeneralTabReadView.tsx
 *
 * Vista de solo lectura de los metadatos de un proyecto dentro de GeneralTab.
 * Muestra el ícono, nombre, descripción, estado, repo, fechas, etiquetas,
 * zona de archivado y métricas del proyecto.
 */

import React from 'react'
import type { Project, ProjectStatus, ProjectMetrics } from '../../../types/project.types'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { useTranslation } from '../../../hooks/useTranslation'
import { resolveProjectIcon } from '../../../constants/project.constants'
import { ArchiveConfirmation } from './ArchiveConfirmation'
import { ProjectMetricsChart } from './ProjectMetricsChart'

/** Mapa de variante de badge por estado de proyecto. */
const STATUS_BADGE_VARIANT: Record<ProjectStatus, 'green' | 'yellow' | 'gray' | 'red'> = {
    active: 'green',
    paused: 'yellow',
    completed: 'gray',
    archived: 'red',
}

/** Formatea una fecha ISO en formato legible por el usuario. */
function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

interface GeneralTabReadViewProps {
    project: Project
    metrics: ProjectMetrics | null
    metricsLoading: boolean
    onEdit: () => void
    onProjectUpdate: (updated: Project) => void
}

/**
 * Vista de lectura de la pestaña General: muestra metadatos, etiquetas,
 * zona de archivado y gráfico de métricas.
 */
export function GeneralTabReadView({
    project, metrics, metricsLoading, onEdit, onProjectUpdate,
}: GeneralTabReadViewProps): React.JSX.Element {
    const { t } = useTranslation()
    const Icon = resolveProjectIcon(project.icon)

    return (
        <div className="space-y-6 p-6">
            {/* Cabecera con ícono y nombre */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${project.color}22` }} aria-hidden="true">
                        <Icon size={18} style={{ color: project.color }} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="truncate text-headline-sm font-headline-sm text-on-surface">{project.name}</h2>
                        {project.description && (
                            <p className="mt-0.5 truncate text-code-sm font-code-sm text-on-surface-variant">{project.description}</p>
                        )}
                    </div>
                </div>
                <Button variant="secondary" size="sm" onClick={onEdit} className="shrink-0">{t('projects.edit')}</Button>
            </div>

            {/* Rejilla de metadatos */}
            <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 text-label-caps font-label-caps text-on-surface-variant">{t('projects.status')}</p>
                    <Badge variant={STATUS_BADGE_VARIANT[project.status]}>{t(`projects.status.${project.status}` as Parameters<typeof t>[0])}</Badge>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 text-label-caps font-label-caps text-on-surface-variant">{t('projects.repo')}</p>
                    <p className="truncate text-code-sm font-code-sm text-on-surface">{project.repoName ?? '—'}</p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 text-label-caps font-label-caps text-on-surface-variant">{t('projects.createdAt')}</p>
                    <p className="text-code-sm font-code-sm text-on-surface">{formatDate(project.createdAt)}</p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 text-label-caps font-label-caps text-on-surface-variant">{t('projects.updatedAt')}</p>
                    <p className="text-code-sm font-code-sm text-on-surface">{formatDate(project.updatedAt)}</p>
                </div>
            </div>

            {/* Etiquetas */}
            {project.tags.length > 0 && (
                <div>
                    <p className="mb-2 text-label-caps font-label-caps text-on-surface-variant">{t('projects.tags')}</p>
                    <div className="flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => (
                            <span key={tag} className="rounded-full bg-surface-container-high px-2.5 py-1 text-code-sm font-code-sm text-on-surface-variant">{tag}</span>
                        ))}
                    </div>
                </div>
            )}

            {/* Zona de archivado */}
            <ArchiveConfirmation projectId={project.id} onSuccess={onProjectUpdate} />

            {/* Métricas */}
            <div className="space-y-4">
                <h3 className="text-label-caps font-label-caps text-on-surface-variant">{t('metrics.title')}</h3>
                <ProjectMetricsChart metrics={metrics} isLoading={metricsLoading} />
            </div>
        </div>
    )
}
