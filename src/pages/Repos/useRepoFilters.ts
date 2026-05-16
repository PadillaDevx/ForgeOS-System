/**
 * useRepoFilters.ts
 *
 * Hook que gestiona el estado de búsqueda, ordenación, filtro de lenguaje
 * y modo de vista en la página de repositorios, además de computar
 * la lista filtrada y los lenguajes disponibles.
 */

import { useMemo, useState } from 'react'
import type { GitHubRepo } from '../../types/github.types'

type SortKey = 'recent' | 'pushed' | 'stars' | 'issues'
type ViewMode = 'grid' | 'list'

/**
 * Estado y lógica de filtrado/ordenación de la lista de repositorios.
 */
export function useRepoFilters(repos: GitHubRepo[]) {
    const [searchQuery, setSearchQuery] = useState('')
    const [sortBy, setSortBy] = useState<SortKey>('recent')
    const [languageFilter, setLanguageFilter] = useState<string | null>(null)
    const [showLanguageMenu, setShowLanguageMenu] = useState(false)
    const [viewMode, setViewMode] = useState<ViewMode>('grid')

    /** Lenguajes únicos presentes en los repositorios del usuario. */
    const availableLanguages = useMemo(() => {
        const set = new Set<string>()
        repos.forEach((r) => { if (r.language) set.add(r.language) })
        return Array.from(set).sort()
    }, [repos])

    /** Lista de repositorios filtrada y ordenada según los criterios actuales. */
    const visibleRepos = useMemo(() => {
        const q = searchQuery.toLowerCase()
        const filtered = repos.filter((r) => {
            const matchesSearch =
                r.name.toLowerCase().includes(q) ||
                (r.description ?? '').toLowerCase().includes(q)
            const matchesLanguage = !languageFilter || (r.language ?? '') === languageFilter
            return matchesSearch && matchesLanguage
        })
        return [...filtered].sort((a, b) => {
            switch (sortBy) {
                case 'pushed':
                    return new Date(b.pushed_at ?? 0).getTime() - new Date(a.pushed_at ?? 0).getTime()
                case 'stars':
                    return b.stargazers_count - a.stargazers_count
                case 'issues':
                    return b.open_issues_count - a.open_issues_count
                case 'recent':
                default:
                    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
            }
        })
    }, [repos, searchQuery, languageFilter, sortBy])

    return {
        searchQuery, setSearchQuery,
        sortBy, setSortBy,
        languageFilter, setLanguageFilter,
        showLanguageMenu, setShowLanguageMenu,
        viewMode, setViewMode,
        availableLanguages, visibleRepos,
    }
}
