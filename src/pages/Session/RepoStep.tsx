/**
 * RepoStep.tsx
 *
 * Paso 1 del modal de nueva sesión: permite iniciar una sesión con título
 * directo (sin repo) o buscar y seleccionar un repositorio de GitHub.
 */

import React from 'react'
import type { GitHubRepo } from '../../types/github.types'

interface RepoStepProps {
    repos: GitHubRepo[]
    loading: boolean
    search: string
    onSearchChange: (v: string) => void
    directTitle: string
    onDirectTitleChange: (v: string) => void
    onConfirmDirect: () => void
    onSelectRepo: (repo: GitHubRepo) => void
}

/**
 * Renderiza el paso 1 (selección de repo) del modal de nueva sesión.
 */
export function RepoStep({
    repos,
    loading,
    search,
    onSearchChange,
    directTitle,
    onDirectTitleChange,
    onConfirmDirect,
    onSelectRepo,
}: RepoStepProps): React.JSX.Element {
    const filtered = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(search.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(search.toLowerCase())
    )

    return (
        <>
            <div className="px-4 pb-2 space-y-2">
                {/* Inicio directo: título personalizado sin repo */}
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={directTitle}
                        onChange={(e) => onDirectTitleChange(e.target.value)}
                        placeholder="Título de la sesión…"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') onConfirmDirect()
                        }}
                        className="flex-1 rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                    />
                    <button
                        type="button"
                        onClick={onConfirmDirect}
                        disabled={!directTitle.trim()}
                        className="shrink-0 rounded-xl bg-primary px-3 py-2 text-[12px] font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-30 focus:outline-none"
                    >
                        Iniciar
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <div className="h-px flex-1 bg-outline-variant/15" />
                    <span className="text-[10px] uppercase tracking-widest text-on-surface-variant/40">
                        o vincula un repo
                    </span>
                    <div className="h-px flex-1 bg-outline-variant/15" />
                </div>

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
                        {filtered.map((repo) => (
                            <li key={repo.id}>
                                <button
                                    type="button"
                                    onClick={() => onSelectRepo(repo)}
                                    className="group w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface-container-high transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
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
                                        chevron_right
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    )
}
