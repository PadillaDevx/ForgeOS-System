/**
 * RepoStep.tsx
 *
 * Lista buscable de repositorios de GitHub. El modal decide qué hace al elegir
 * uno: seleccionarlo (alcance repositorio) o cargar sus issues (alcance issues).
 */

import React from 'react'
import type { GitHubRepo } from '../../types/github.types'

interface RepoStepProps {
    repos: GitHubRepo[]
    loading: boolean
    search: string
    onSearchChange: (v: string) => void
    selectedRepoId: number | null
    onSelectRepo: (repo: GitHubRepo) => void
}

/**
 * Renderiza la búsqueda y la lista de repositorios.
 */
export function RepoStep({
    repos,
    loading,
    search,
    onSearchChange,
    selectedRepoId,
    onSelectRepo,
}: RepoStepProps): React.JSX.Element {
    const filtered = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(search.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(search.toLowerCase())
    )

    return (
        <>
            <div className="px-4 pb-2">
                <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-variant pointer-events-none">
                        search
                    </span>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Buscar repositorios…"
                        className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-high pl-9 pr-4 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                    />
                </div>
            </div>

            <div className="max-h-72 overflow-y-auto px-2 pb-2">
                {loading ? (
                    <div className="flex justify-center py-10">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                    </div>
                ) : filtered.length === 0 ? (
                    <p className="py-8 text-center text-[13px] text-on-surface-variant">
                        No se encontraron repositorios
                    </p>
                ) : (
                    <ul>
                        {filtered.map((repo) => {
                            const selected = repo.id === selectedRepoId
                            return (
                                <li key={repo.id}>
                                    <button
                                        type="button"
                                        onClick={() => onSelectRepo(repo)}
                                        aria-pressed={selected}
                                        className={[
                                            'group w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                                            selected ? 'bg-primary/10 ring-1 ring-primary/30' : 'hover:bg-surface-container-high',
                                        ].join(' ')}
                                    >
                                        <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0">
                                            folder_code
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[13px] font-medium text-on-surface">
                                                {repo.full_name}
                                            </p>
                                            {repo.description && (
                                                <p className="mt-0.5 truncate text-[11px] text-on-surface-variant">
                                                    {repo.description}
                                                </p>
                                            )}
                                        </div>
                                        <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40 shrink-0 group-hover:text-primary transition-colors">
                                            {selected ? 'check_circle' : 'chevron_right'}
                                        </span>
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </div>
        </>
    )
}
