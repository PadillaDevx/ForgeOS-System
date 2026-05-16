/**
 * ImportGitHubModal.tsx
 *
 * Modal para importar un repositorio de GitHub como proyecto local.
 * Carga la lista de repositorios del usuario autenticado y permite
 * buscar y seleccionar uno para crear el proyecto.
 * Filtra los repos que ya están vinculados a un proyecto existente.
 */

import React, { useEffect, useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import * as githubService from '../../services/github.service'
import type { GitHubRepo } from '../../types/github.types'

// ─── Props ────────────────────────────────────────────────────────────────────

export interface ImportGitHubModalProps {
    existingRepoNames: string[]
    onImport: (repo: GitHubRepo) => void
    onCancel: () => void
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function ImportGitHubModal({ existingRepoNames, onImport, onCancel }: ImportGitHubModalProps): React.JSX.Element {
    const { t } = useTranslation()
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')

    useEffect(() => {
        const load = async (): Promise<void> => {
            setLoading(true)
            try {
                const result = await githubService.getRepos()
                if (result.success && result.data) {
                    // Filtra los repos que ya están vinculados a un proyecto
                    setRepos(result.data.filter((r) => !existingRepoNames.includes(r.full_name)))
                }
            } finally {
                setLoading(false)
            }
        }
        void load()
    }, [existingRepoNames])

    const filtered = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(search.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-github-title"
            onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}
        >
            <div className="w-full max-w-lg rounded-xl border border-outline-variant/20 bg-surface-container shadow-2xl">
                <div className="border-b border-outline-variant/10 px-5 py-4">
                    <h2 id="import-github-title" className="text-headline-sm font-headline-sm text-on-surface">
                        Importar desde GitHub
                    </h2>
                    <p className="mt-0.5 text-code-sm font-code-sm text-on-surface-variant">
                        Crea un proyecto desde uno de tus repositorios de GitHub
                    </p>
                </div>
                <div className="p-3 max-h-96 overflow-y-auto">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('projects.searchRepo')}
                        className="mb-2 w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                        </div>
                    ) : filtered.length === 0 ? (
                        <p className="py-6 text-center text-body-md text-on-surface-variant">
                            {repos.length === 0 ? 'Todos los repos ya están vinculados a proyectos' : 'No se encontraron repositorios'}
                        </p>
                    ) : (
                        <ul className="space-y-0.5">
                            {filtered.map((repo) => (
                                <li key={repo.id}>
                                    <button
                                        type="button"
                                        onClick={() => onImport(repo)}
                                        className="w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-secondary-container/40 focus:outline-none focus:ring-1 focus:ring-primary"
                                    >
                                        <p className="text-code-sm font-code-sm font-medium text-on-surface">{repo.full_name}</p>
                                        {repo.description && (
                                            <p className="mt-0.5 truncate text-code-sm font-code-sm text-on-surface-variant">{repo.description}</p>
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                <div className="border-t border-outline-variant/10 px-5 py-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors focus:outline-none"
                    >
                        {t('projects.cancel')}
                    </button>
                </div>
            </div>
        </div>
    )
}
