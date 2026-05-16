/**
 * RepoListItem.tsx
 *
 * Fila de repositorio en modo vista lista (horizontal compacta).
 * Muestra nombre, descripción, lenguaje, estrellas y estado del repositorio.
 * Utilizada por ReposPage en modo listado.
 */

import React from 'react'
import * as githubService from '../../services/github.service'
import { formatRelativeDays } from '../../utils/time.utils'
import type { GitHubRepo } from '../../types/github.types'

/**
 * Resuelve un tono de estado a partir de open_issues_count.
 */
export function getRepoStatus(repo: GitHubRepo): { label: string; color: string } {
    if (repo.open_issues_count === 0) return { label: 'Stable', color: 'bg-primary' }
    if (repo.open_issues_count < 5) return { label: 'Healthy', color: 'bg-primary' }
    return { label: 'Active', color: 'bg-tertiary' }
}

export interface RepoItemProps {
    repo: GitHubRepo
    onSelect: (r: GitHubRepo) => void
}

/**
 * Fila horizontal compacta para el modo lista de repositorios.
 */
export function RepoListItem({ repo, onSelect }: RepoItemProps): React.JSX.Element {
    const status = getRepoStatus(repo)
    return (
        <div className="tonal-surface group relative flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200 hover:border-primary/30">
            <button
                type="button"
                onClick={() => onSelect(repo)}
                className="flex flex-1 items-center gap-3 min-w-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg"
            >
                <div className="w-8 h-8 rounded-lg bg-primary-container/60 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px] text-on-primary-container">folder_open</span>
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-body-md font-medium text-on-surface group-hover:text-primary transition-colors truncate">
                        {repo.name}
                    </p>
                    {repo.description && (
                        <p className="text-code-sm font-code-sm text-on-surface-variant truncate">{repo.description}</p>
                    )}
                </div>
                <div className="hidden md:flex items-center gap-3 shrink-0 text-on-surface-variant">
                    {repo.language && (
                        <span className="text-code-sm font-code-sm px-2 py-0.5 rounded bg-surface-container-highest/60">{repo.language}</span>
                    )}
                    <span className="inline-flex items-center gap-1 text-code-sm font-code-sm">
                        <span className="material-symbols-outlined text-[14px]">star</span>
                        {repo.stargazers_count}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-code-sm font-code-sm">
                        <span className={`w-1.5 h-1.5 rounded-full ${status.color}`} />
                        {status.label}
                    </span>
                    <span className="text-code-sm font-code-sm w-12 text-right">
                        {formatRelativeDays(repo.pushed_at ?? repo.updated_at)}
                    </span>
                </div>
            </button>
            <button
                type="button"
                onClick={() => void githubService.openExternal(repo.html_url)}
                title="Open in GitHub"
                className="shrink-0 rounded p-1 text-on-surface-variant opacity-0 transition-all group-hover:opacity-100 hover:text-tertiary focus:outline-none"
            >
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
            </button>
        </div>
    )
}
