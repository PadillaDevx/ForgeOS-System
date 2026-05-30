/**
 * RepoCard.tsx
 *
 * Tarjeta de repositorio en modo vista cuadrícula.
 * Muestra el ícono, título, lenguaje, descripción, estrellas y forks.
 * Utilizada por ReposPage en modo cuadrícula.
 */

import React from 'react'
import * as githubService from '../../services/github.service'
import { formatRelativeDays } from '../../utils/time.utils'
import { getRepoStatus } from './RepoListItem'
import type { GitHubRepo } from '../../types/github.types'

export interface RepoCardProps {
    repo: GitHubRepo
    onSelect: (r: GitHubRepo) => void
}

/**
 * Tarjeta de repositorio con ícono, título, estado y métricas básicas.
 */
export function RepoCard({ repo, onSelect }: RepoCardProps): React.JSX.Element {
    const status = getRepoStatus(repo)
    return (
        <div className="tonal-surface group rounded-xl transition-all duration-300 hover:border-primary/30">
            <div
                role="button"
                tabIndex={0}
                onClick={() => onSelect(repo)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(repo) }}
                className="w-full p-stack-md text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-xl"
            >
                <div className="flex items-center justify-between gap-3 mb-stack-sm">
                    <div className="flex items-center gap-stack-sm min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-primary-container/60 flex items-center justify-center text-on-primary-container shrink-0">
                            <span className="material-symbols-outlined text-[20px]">folder_open</span>
                        </div>
                        <h3 className="text-body-lg font-medium text-on-surface truncate group-hover:text-primary transition-colors">
                            {repo.name}
                        </h3>
                    </div>
                    <span className="text-code-sm font-code-sm text-on-surface-variant shrink-0">
                        {formatRelativeDays(repo.pushed_at ?? repo.updated_at)}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 mb-stack-sm">
                    <span className="inline-flex items-center gap-1.5 text-code-sm font-code-sm text-on-surface-variant">
                        <span className={`w-1.5 h-1.5 rounded-full ${status.color}`} />
                        {status.label}
                    </span>
                    {repo.language && (
                        <span className="text-code-sm font-code-sm text-on-surface-variant px-2 py-0.5 rounded bg-surface-container-highest/60">
                            {repo.language}
                        </span>
                    )}
                    {repo.private && (
                        <span className="text-label-caps font-label-caps text-on-surface-variant px-2 py-0.5 rounded border border-outline-variant/30">
                            PRIVATE
                        </span>
                    )}
                </div>

                {repo.description && (
                    <p className="text-code-sm font-code-sm text-on-surface-variant line-clamp-2 mb-stack-md">
                        {repo.description}
                    </p>
                )}

                <div className="flex items-center gap-4 text-on-surface-variant pt-stack-sm border-t border-outline-variant/10">
                    <span className="flex items-center gap-1 text-code-sm font-code-sm">
                        <span className="material-symbols-outlined text-[14px]">star</span>
                        {repo.stargazers_count}
                    </span>
                    <span className="flex items-center gap-1 text-code-sm font-code-sm">
                        <span className="material-symbols-outlined text-[14px]">fork_right</span>
                        {repo.forks_count ?? 0}
                    </span>
                    {repo.open_issues_count > 0 && (
                        <span className="flex items-center gap-1 text-code-sm font-code-sm">
                            <span className="material-symbols-outlined text-[14px]">bug_report</span>
                            {repo.open_issues_count}
                        </span>
                    )}
                    <span className="ml-auto">
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); void githubService.openExternal(repo.html_url) }}
                            title="Abrir en GitHub"
                            className="flex items-center gap-1 rounded p-1 text-on-surface-variant opacity-0 transition-all group-hover:opacity-100 hover:text-tertiary focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                        </button>
                    </span>
                </div>
            </div>
        </div>
    )
}
