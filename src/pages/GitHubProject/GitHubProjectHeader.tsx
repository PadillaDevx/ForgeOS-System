/**
 * GitHubProjectHeader.tsx
 *
 * Cabecera del tablero Kanban: navegación atrás, título, estado del proyecto,
 * recuento de ítems y botones de acción (refresh, GitHub, abrir/cerrar).
 */

import React from 'react'
import { ArrowLeftIcon, ExternalLinkIcon, RefreshCwIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { GitHubProject } from '../../types/github.types'
import { Button } from '../../components/ui/Button'
import * as githubService from '../../services/github.service'

interface GitHubProjectHeaderProps {
    project: GitHubProject
    totalItems: number
    loadingBoard: boolean
    actionLoading: boolean
    onRefresh: () => void
    onToggleClosed: () => void
}

/** Formatea una fecha ISO en formato legible (mes día, año). */
function formatDate(iso: string): string {
    try {
        return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso))
    } catch {
        return iso
    }
}

/**
 * Barra superior del tablero con metadatos del proyecto y acciones principales.
 */
export function GitHubProjectHeader({
    project,
    totalItems,
    loadingBoard,
    actionLoading,
    onRefresh,
    onToggleClosed,
}: GitHubProjectHeaderProps): React.JSX.Element {
    const navigate = useNavigate()

    return (
        <div className="flex items-center gap-3 px-margin-desktop py-3.5 border-b border-outline-variant/10 shrink-0 flex-wrap gap-y-2">
            <button type="button" onClick={() => navigate(-1)} className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/40 transition-colors focus:outline-none focus:ring-1 focus:ring-primary shrink-0" aria-label="Go back">
                <ArrowLeftIcon size={18} />
            </button>
            <span className="material-symbols-outlined text-[20px] text-primary/70 shrink-0">table_chart</span>
            <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                <h1 className="text-headline-sm font-headline-sm text-on-surface">{project.title}</h1>
                <span className="text-code-sm font-code-sm text-on-surface-variant">#{project.number}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${project.closed ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'}`}>
                    <span className="material-symbols-outlined text-[12px]">{project.closed ? 'archive' : 'check_circle'}</span>
                    {project.closed ? 'Closed' : 'Open'}
                </span>
                {project.shortDescription && (
                    <span className="hidden md:inline text-code-sm font-code-sm text-on-surface-variant/60">{project.shortDescription}</span>
                )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
                {!loadingBoard && (
                    <span className="hidden md:inline text-xs text-on-surface-variant/50 mr-1">
                        {totalItems} items · {formatDate(project.updatedAt)}
                    </span>
                )}
                <button type="button" onClick={onRefresh} disabled={loadingBoard} className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary transition-colors focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-40" title="Refresh board">
                    <RefreshCwIcon size={15} className={loadingBoard ? 'animate-spin' : ''} />
                </button>
                <Button variant="ghost" size="sm" onClick={() => void githubService.openExternal(project.url)} className="gap-1.5">
                    <ExternalLinkIcon size={14} />GitHub
                </Button>
                <Button variant="ghost" size="sm" onClick={onToggleClosed} disabled={actionLoading} className="gap-1.5">
                    <span className="material-symbols-outlined text-[15px]">{project.closed ? 'restart_alt' : 'archive'}</span>
                    {project.closed ? 'Reopen' : 'Close'}
                </Button>
            </div>
        </div>
    )
}
