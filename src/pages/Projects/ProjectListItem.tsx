/**
 * ProjectListItem.tsx
 *
 * Componente de fila compacta para la vista de lista de proyectos.
 * Muestra el nombre, descripción, barra de progreso de validación y estado del proyecto.
 * Usado por ProjectsPage cuando el modo de vista está en 'list'.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import type { ProjectWithProgress } from '../../types/project.types'
import { resolveProjectIcon } from '../../constants/project.constants'

// ─── Props ────────────────────────────────────────────────────────────────────

export interface ProjectListItemProps {
    project: ProjectWithProgress
    onClick: () => void
    onDelete: () => void
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function ProjectListItem({ project, onClick, onDelete }: ProjectListItemProps): React.JSX.Element {
    const { t } = useTranslation()
    const Icon = resolveProjectIcon(project.icon)
    const { total, ok } = project.validationProgress
    const progressPct = total > 0 ? Math.round((ok / total) * 100) : 0

    return (
        <div className="tonal-surface group relative flex items-center gap-3 rounded-xl px-4 py-3 transition-all hover:border-primary/30">
            <span
                className="absolute inset-y-0 left-0 w-1 rounded-l-xl"
                style={{ backgroundColor: project.color }}
                aria-hidden="true"
            />
            <button
                type="button"
                onClick={onClick}
                className="flex flex-1 items-center gap-3 min-w-0 pl-2 focus:outline-none"
            >
                <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: `${project.color}22` }}
                >
                    <Icon size={15} style={{ color: project.color }} />
                </span>
                <div className="flex-1 min-w-0">
                    <p className="text-body-md font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                        {project.name}
                    </p>
                    {project.description && (
                        <p className="text-code-sm font-code-sm text-on-surface-variant truncate">{project.description}</p>
                    )}
                </div>
                <div className="hidden md:flex items-center gap-4 shrink-0">
                    <div className="flex items-center gap-1.5 w-28">
                        <div className="flex-1 h-1 rounded-full bg-surface-container-highest overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                        </div>
                        <span className="text-code-sm font-code-sm text-on-surface-variant">{progressPct}%</span>
                    </div>
                    <span className="text-label-caps font-label-caps text-on-surface-variant px-2 py-0.5 rounded-full bg-surface-container-highest">
                        {t(`projects.status.${project.status}` as Parameters<typeof t>[0])}
                    </span>
                </div>
            </button>
            <button
                type="button"
                aria-label={t('projects.delete')}
                onClick={(e) => { e.stopPropagation(); onDelete() }}
                className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all focus:opacity-100 focus:outline-none p-1 rounded"
            >
                <span className="material-symbols-outlined text-[16px]">delete</span>
            </button>
        </div>
    )
}
