/**
 * ReposPage.tsx
 *
 * Página de listado de repositorios de GitHub — orquesta carga, filtros y renderizado.
 */

import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGitHub } from '../../hooks/useGitHub'
import { useTranslation } from '../../hooks/useTranslation'
import { RepoListItem } from './RepoListItem'
import { RepoCard } from './RepoCard'
import { RepoFilterPill } from './RepoFilterPill'
import { RepoLanguageDropdown } from './RepoLanguageDropdown'
import { useRepoFilters } from './useRepoFilters'
import type { GitHubRepo } from '../../types/github.types'

/**
 * ReposPage — muestra los repositorios del usuario de GitHub con búsqueda y filtros.
 */
export default function ReposPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { repos, isLoadingRepos, reposError, isCached, loadRepos } = useGitHub()
    const { t } = useTranslation()

    const {
        searchQuery, setSearchQuery,
        sortBy, setSortBy,
        languageFilter, setLanguageFilter,
        showLanguageMenu, setShowLanguageMenu,
        viewMode, setViewMode,
        availableLanguages, visibleRepos,
    } = useRepoFilters(repos)

    useEffect(() => { void loadRepos() }, [loadRepos])

    const handleSelectRepo = (repo: GitHubRepo): void => {
        navigate(`/repos/${repo.owner.login}/${repo.name}/issues`, { state: { repo } })
    }

    return (
        <div className="flex h-full flex-col bg-background">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-md">
                {/* Cabecera con título, cambio de vista y refresco */}
                <header className="flex flex-col gap-stack-md">
                    <div className="flex items-baseline justify-between gap-stack-md">
                        <h1 className="text-headline-lg font-headline-lg text-on-surface">{t('repos.title')}</h1>
                        <div className="flex items-center gap-2">
                            <div className="flex rounded-lg overflow-hidden border border-outline-variant/30">
                                <button type="button" onClick={() => setViewMode('grid')} aria-label="Grid view" className={['px-2 py-1 transition-colors', viewMode === 'grid' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'].join(' ')}>
                                    <span className="material-symbols-outlined text-[18px]">grid_view</span>
                                </button>
                                <button type="button" onClick={() => setViewMode('list')} aria-label="List view" className={['px-2 py-1 transition-colors border-l border-outline-variant/30', viewMode === 'list' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'].join(' ')}>
                                    <span className="material-symbols-outlined text-[18px]">view_list</span>
                                </button>
                            </div>
                            <button type="button" onClick={() => { void loadRepos() }} disabled={isLoadingRepos} title="Refresh" aria-label="Refresh repositories" className="text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50">
                                <span className="material-symbols-outlined">refresh</span>
                            </button>
                        </div>
                    </div>

                    {/* Búsqueda y pills de filtro */}
                    <div className="flex flex-col md:flex-row md:items-center gap-stack-md md:justify-between">
                        <div className="relative w-full md:max-w-md">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
                            <input type="search" placeholder={t('repos.search')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label={t('repos.search')} className="w-full bg-surface-container-high border-none rounded-full py-2 pl-10 pr-4 text-body-md focus:ring-1 focus:ring-primary text-on-surface placeholder:text-on-surface-variant/50 transition-all focus:outline-none" />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <RepoFilterPill label={languageFilter ?? t('repos.filter.language')} icon="code" active={languageFilter !== null} onClick={() => setShowLanguageMenu((v) => !v)} />
                                {showLanguageMenu && (
                                    <RepoLanguageDropdown
                                        languages={availableLanguages}
                                        activeLanguage={languageFilter}
                                        onSelect={(lang) => { setLanguageFilter(lang); setShowLanguageMenu(false) }}
                                        onClose={() => setShowLanguageMenu(false)}
                                    />
                                )}
                            </div>
                            <RepoFilterPill label={t('repos.filter.lastPush')} icon="schedule" active={sortBy === 'pushed'} onClick={() => setSortBy('pushed')} />
                            <RepoFilterPill label={t('repos.filter.mostRecent')} icon="update" active={sortBy === 'recent'} onClick={() => setSortBy('recent')} />
                            <RepoFilterPill label={t('repos.filter.stars')} icon="star" active={sortBy === 'stars'} onClick={() => setSortBy('stars')} />
                            <RepoFilterPill label={t('repos.filter.openIssues')} icon="bug_report" active={sortBy === 'issues'} onClick={() => setSortBy('issues')} />
                        </div>
                    </div>
                </header>

                {isCached && (
                    <div className="flex items-center gap-3 p-4 rounded-xl border border-tertiary-container bg-tertiary-container/10">
                        <span className="material-symbols-outlined text-tertiary">warning</span>
                        <p className="text-code-sm font-code-sm text-on-tertiary-container">Showing cached data — check your network connection</p>
                    </div>
                )}

                {isLoadingRepos && repos.length === 0 && (
                    <div className="flex h-40 items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                            <p className="text-label-caps font-label-caps text-on-surface-variant">{t('repos.loading')}</p>
                        </div>
                    </div>
                )}

                {reposError && (
                    <div className="flex h-40 flex-col items-center justify-center gap-3">
                        <span className="material-symbols-outlined text-error text-[32px]">error_outline</span>
                        <p className="text-body-md text-error">{reposError}</p>
                        <button type="button" onClick={() => { void loadRepos() }} className="px-4 py-2 rounded-lg border border-outline-variant text-label-caps font-label-caps text-on-surface-variant hover:text-primary hover:border-primary transition-colors">
                            {t('common.retry')}
                        </button>
                    </div>
                )}

                {!isLoadingRepos && !reposError && repos.length > 0 && (
                    visibleRepos.length > 0 ? (
                        viewMode === 'grid' ? (
                            <div className="grid gap-stack-md md:grid-cols-2 lg:grid-cols-3">
                                {visibleRepos.map((repo) => <RepoCard key={repo.id} repo={repo} onSelect={handleSelectRepo} />)}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                {visibleRepos.map((repo) => <RepoListItem key={repo.id} repo={repo} onSelect={handleSelectRepo} />)}
                            </div>
                        )
                    ) : (
                        <p className="mt-8 text-center text-body-md text-on-surface-variant">{t('repos.empty')}</p>
                    )
                )}

                {!isLoadingRepos && !reposError && repos.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-40 gap-3">
                        <span className="material-symbols-outlined text-on-surface-variant text-[48px]">account_tree</span>
                        <p className="text-body-md text-on-surface-variant">{t('repos.empty')}</p>
                    </div>
                )}
            </div>
        </div>
    )
}
