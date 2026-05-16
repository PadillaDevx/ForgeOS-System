/**
 * GitHubProjectRow.tsx
 *
 * Fila compacta de un GitHub Project v2 en la sección de proyectos de GitHub.
 * Muestra título, descripción breve, fecha de actualización y acciones de cerrar/reabrir.
 * Usado por GitHubProjectsSection para renderizar cada proyecto en la lista.
 */

import React from 'react'
import * as githubService from '../../services/github.service'
import type { GitHubProject } from '../../types/github.types'

// ─── Props ────────────────────────────────────────────────────────────────────

export interface GitHubProjectRowProps {
    project: GitHubProject
    actionLoading: string | null
    formatDate: (iso: string) => string
    onNavigate: (project: GitHubProject) => void
    onClose: (project: GitHubProject) => void
    onReopen: (project: GitHubProject) => void
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function GitHubProjectRow({ project, actionLoading, formatDate, onNavigate, onClose, onReopen }: GitHubProjectRowProps): React.JSX.Element {
    return (
        <div className="tonal-surface group flex items-center gap-3 rounded-xl transition-all hover:border-primary/30 overflow-hidden">
            <button
                type="button"
                onClick={() => onNavigate(project)}
                className="flex-1 min-w-0 flex items-center gap-3 px-4 py-3 text-left focus:outline-none focus:ring-1 focus:ring-inset focus:ring-primary"
            >
                <span className="material-symbols-outlined text-[22px] text-primary/70 shrink-0">table_chart</span>
                <div className="flex-1 min-w-0">
                    <p className="text-body-md font-semibold text-on-surface truncate">
                        {project.title}
                        <span className="ml-2 text-code-sm font-code-sm text-on-surface-variant font-normal">#{project.number}</span>
                    </p>
                    {project.shortDescription && (
                        <p className="text-code-sm font-code-sm text-on-surface-variant truncate">{project.shortDescription}</p>
                    )}
                </div>
                <div className="hidden md:flex items-center gap-3 shrink-0 text-on-surface-variant">
                    <span className="text-code-sm font-code-sm">{formatDate(project.updatedAt)}</span>
                </div>
            </button>
            <div className="flex items-center gap-1 pr-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <a
                    href={project.url}
                    onClick={(e) => { e.preventDefault(); void githubService.openExternal(project.url) }}
                    className="p-1 rounded text-on-surface-variant hover:text-tertiary transition-colors"
                    title="Open in GitHub"
                >
                    <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                </a>
                {project.closed ? (
                    <button
                        type="button"
                        disabled={actionLoading === project.id}
                        onClick={() => onReopen(project)}
                        className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50"
                        title="Reopen project"
                    >
                        <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                    </button>
                ) : (
                    <button
                        type="button"
                        disabled={actionLoading === project.id}
                        onClick={() => onClose(project)}
                        className="p-1 rounded text-on-surface-variant hover:text-error transition-colors disabled:opacity-50"
                        title="Close project"
                    >
                        <span className="material-symbols-outlined text-[16px]">archive</span>
                    </button>
                )}
            </div>
        </div>
    )
}
