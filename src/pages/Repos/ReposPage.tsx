/**
 * @file ReposPage.tsx
 * @description GitHub repositories listing page — Moss Code Studio design.
 * Search, language/last-push/most-recent/stars filters, card grid.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGitHub } from '../../hooks/useGitHub'
import { useTranslation } from '../../hooks/useTranslation'
import * as ipc from '../../services/ipc.bridge'
import type { GitHubRepo } from '../../types/github.types'

type SortKey = 'recent' | 'pushed' | 'stars' | 'issues'
type ViewMode = 'grid' | 'list'

/**
 * Formats a relative time string from an ISO date.
 */
function formatRelativeTime(isoDate: string | null | undefined): string {
    if (!isoDate) return ''
    const diff = Date.now() - new Date(isoDate).getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (days === 0) return 'today'
    if (days === 1) return '1d'
    if (days < 30) return `${days}d`
    if (days < 365) return `${Math.floor(days / 30)}mo`
    return `${Math.floor(days / 365)}y`
}

/**
 * Resolves a status tone from open_issues_count.
 */
function getStatus(repo: GitHubRepo): { label: string; color: string } {
    if (repo.open_issues_count === 0) return { label: 'Stable', color: 'bg-primary' }
    if (repo.open_issues_count < 5) return { label: 'Healthy', color: 'bg-primary' }
    return { label: 'Active', color: 'bg-tertiary' }
}

interface RepoCardProps {
    repo: GitHubRepo
    onSelect: (r: GitHubRepo) => void
}

/**
 * Compact horizontal list-view row.
 */
function RepoListItem({ repo, onSelect }: RepoCardProps): React.JSX.Element {
    const status = getStatus(repo)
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
                        {formatRelativeTime(repo.pushed_at ?? repo.updated_at)}
                    </span>
                </div>
            </button>
            {/* Open in GitHub */}
            <button
                type="button"
                onClick={() => void ipc.openExternal(repo.html_url)}
                title="Open in GitHub"
                className="shrink-0 rounded p-1 text-on-surface-variant opacity-0 transition-all group-hover:opacity-100 hover:text-tertiary focus:outline-none"
            >
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
            </button>
        </div>
    )
}

/**
 * Card matching image 2: folder icon + title row, status dot + tags, footer with stars/forks/updated.
 */
function RepoCard({ repo, onSelect }: RepoCardProps): React.JSX.Element {
    const status = getStatus(repo)
    return (
        <div className="tonal-surface group rounded-xl transition-all duration-300 hover:border-primary/30">
            <button
                type="button"
                onClick={() => onSelect(repo)}
                className="w-full p-stack-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-xl"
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
                        {formatRelativeTime(repo.pushed_at ?? repo.updated_at)}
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
                            onClick={(e) => { e.stopPropagation(); void ipc.openExternal(repo.html_url) }}
                            title="Abrir en GitHub"
                            className="flex items-center gap-1 rounded p-1 text-on-surface-variant opacity-0 transition-all group-hover:opacity-100 hover:text-tertiary focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                        </button>
                    </span>
                </div>
            </button>
        </div>
    )
}

interface FilterPillProps {
    label: string
    icon: string
    active?: boolean
    onClick?: () => void
}

/**
 * Pill button used in the filter row.
 */
function FilterPill({ label, icon, active, onClick }: FilterPillProps): React.JSX.Element {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-label-caps font-label-caps transition-colors',
                active
                    ? 'border-primary/50 bg-primary/10 text-primary'
                    : 'border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:border-outline-variant/60',
            ].join(' ')}
        >
            <span className="material-symbols-outlined text-[16px]">{icon}</span>
            <span>{label}</span>
        </button>
    )
}

/**
 * ReposPage — shows the user's GitHub repositories.
 */
export default function ReposPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { repos, isLoadingRepos, reposError, isCached, loadRepos } = useGitHub()
    const [searchQuery, setSearchQuery] = useState('')
    const [sortBy, setSortBy] = useState<SortKey>('recent')
    const [languageFilter, setLanguageFilter] = useState<string | null>(null)
    const [showLanguageMenu, setShowLanguageMenu] = useState(false)
    const [viewMode, setViewMode] = useState<ViewMode>('grid')

    const { t } = useTranslation()

    useEffect(() => {
        void loadRepos()
    }, [loadRepos])

    const availableLanguages = useMemo(() => {
        const set = new Set<string>()
        repos.forEach((r) => {
            if (r.language) set.add(r.language)
        })
        return Array.from(set).sort()
    }, [repos])

    const visibleRepos = useMemo(() => {
        const q = searchQuery.toLowerCase()
        const filtered = repos.filter((r) => {
            const matchesSearch =
                r.name.toLowerCase().includes(q) ||
                (r.description ?? '').toLowerCase().includes(q)
            const matchesLanguage =
                !languageFilter || (r.language ?? '') === languageFilter
            return matchesSearch && matchesLanguage
        })

        const sorted = [...filtered].sort((a, b) => {
            switch (sortBy) {
                case 'pushed':
                    return (
                        new Date(b.pushed_at ?? 0).getTime() -
                        new Date(a.pushed_at ?? 0).getTime()
                    )
                case 'stars':
                    return b.stargazers_count - a.stargazers_count
                case 'issues':
                    return b.open_issues_count - a.open_issues_count
                case 'recent':
                default:
                    return (
                        new Date(b.updated_at).getTime() -
                        new Date(a.updated_at).getTime()
                    )
            }
        })

        return sorted
    }, [repos, searchQuery, languageFilter, sortBy])

    const handleSelectRepo = (repo: GitHubRepo): void => {
        navigate(`/repos/${repo.owner.login}/${repo.name}/issues`, { state: { repo } })
    }

    return (
        <div className="flex h-full flex-col bg-background">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-md">
                {/* Title + search + filters */}
                <header className="flex flex-col gap-stack-md">
                    <div className="flex items-baseline justify-between gap-stack-md">
                        <h1 className="text-headline-lg font-headline-lg text-on-surface">
                            {t('repos.title')}
                        </h1>
                        <div className="flex items-center gap-2">
                            {/* View mode toggle */}
                            <div className="flex rounded-lg overflow-hidden border border-outline-variant/30">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    aria-label="Grid view"
                                    title="Grid view"
                                    className={[
                                        'px-2 py-1 transition-colors',
                                        viewMode === 'grid'
                                            ? 'bg-primary/15 text-primary'
                                            : 'text-on-surface-variant hover:text-on-surface',
                                    ].join(' ')}
                                >
                                    <span className="material-symbols-outlined text-[18px]">grid_view</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    aria-label="List view"
                                    title="List view"
                                    className={[
                                        'px-2 py-1 transition-colors border-l border-outline-variant/30',
                                        viewMode === 'list'
                                            ? 'bg-primary/15 text-primary'
                                            : 'text-on-surface-variant hover:text-on-surface',
                                    ].join(' ')}
                                >
                                    <span className="material-symbols-outlined text-[18px]">view_list</span>
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => { void loadRepos() }}
                                disabled={isLoadingRepos}
                                title="Refresh"
                                aria-label="Refresh repositories"
                                className="text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50"
                            >
                                <span className="material-symbols-outlined">refresh</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center gap-stack-md md:justify-between">
                        <div className="relative w-full md:max-w-md">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                                search
                            </span>
                            <input
                                type="search"
                                placeholder={t('repos.search')}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                aria-label={t('repos.search')}
                                className="w-full bg-surface-container-high border-none rounded-full py-2 pl-10 pr-4 text-body-md focus:ring-1 focus:ring-primary text-on-surface placeholder:text-on-surface-variant/50 transition-all focus:outline-none"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <FilterPill
                                    label={languageFilter ?? t('repos.filter.language')}
                                    icon="code"
                                    active={languageFilter !== null}
                                    onClick={() => setShowLanguageMenu((v) => !v)}
                                />
                                {showLanguageMenu && (
                                    <>
                                        <button
                                            type="button"
                                            className="fixed inset-0 z-40 cursor-default"
                                            aria-hidden="true"
                                            tabIndex={-1}
                                            onClick={() => setShowLanguageMenu(false)}
                                        />
                                        <div className="absolute right-0 top-full mt-1 z-50 min-w-[180px] max-h-72 overflow-y-auto rounded-lg bg-surface-container-high border border-outline-variant/30 shadow-lg p-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setLanguageFilter(null)
                                                    setShowLanguageMenu(false)
                                                }}
                                                className={`w-full text-left px-3 py-2 rounded text-body-md ${languageFilter === null
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-on-surface hover:bg-surface-container-highest'
                                                    }`}
                                            >
                                                {t('repos.filter.all')}
                                            </button>
                                            {availableLanguages.map((lang) => (
                                                <button
                                                    key={lang}
                                                    type="button"
                                                    onClick={() => {
                                                        setLanguageFilter(lang)
                                                        setShowLanguageMenu(false)
                                                    }}
                                                    className={`w-full text-left px-3 py-2 rounded text-body-md ${languageFilter === lang
                                                        ? 'bg-primary/10 text-primary'
                                                        : 'text-on-surface hover:bg-surface-container-highest'
                                                        }`}
                                                >
                                                    {lang}
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>

                            <FilterPill
                                label={t('repos.filter.lastPush')}
                                icon="schedule"
                                active={sortBy === 'pushed'}
                                onClick={() => setSortBy('pushed')}
                            />
                            <FilterPill
                                label={t('repos.filter.mostRecent')}
                                icon="update"
                                active={sortBy === 'recent'}
                                onClick={() => setSortBy('recent')}
                            />
                            <FilterPill
                                label={t('repos.filter.stars')}
                                icon="star"
                                active={sortBy === 'stars'}
                                onClick={() => setSortBy('stars')}
                            />
                            <FilterPill
                                label={t('repos.filter.openIssues')}
                                icon="bug_report"
                                active={sortBy === 'issues'}
                                onClick={() => setSortBy('issues')}
                            />
                        </div>
                    </div>
                </header>

                {isCached && (
                    <div className="flex items-center gap-3 p-4 rounded-xl border border-tertiary-container bg-tertiary-container/10">
                        <span className="material-symbols-outlined text-tertiary">warning</span>
                        <p className="text-code-sm font-code-sm text-on-tertiary-container">
                            Showing cached data — check your network connection
                        </p>
                    </div>
                )}

                {isLoadingRepos && repos.length === 0 && (
                    <div className="flex h-40 items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                            <p className="text-label-caps font-label-caps text-on-surface-variant">
                                {t('repos.loading')}
                            </p>
                        </div>
                    </div>
                )}

                {reposError && (
                    <div className="flex h-40 flex-col items-center justify-center gap-3">
                        <span className="material-symbols-outlined text-error text-[32px]">
                            error_outline
                        </span>
                        <p className="text-body-md text-error">{reposError}</p>
                        <button
                            type="button"
                            onClick={() => {
                                void loadRepos()
                            }}
                            className="px-4 py-2 rounded-lg border border-outline-variant text-label-caps font-label-caps text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
                        >
                            {t('common.retry')}
                        </button>
                    </div>
                )}

                {!isLoadingRepos && !reposError && repos.length > 0 && (
                    <>
                        {visibleRepos.length > 0 ? (
                            viewMode === 'grid' ? (
                                <div className="grid gap-stack-md md:grid-cols-2 lg:grid-cols-3">
                                    {visibleRepos.map((repo) => (
                                        <RepoCard
                                            key={repo.id}
                                            repo={repo}
                                            onSelect={handleSelectRepo}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-1.5">
                                    {visibleRepos.map((repo) => (
                                        <RepoListItem
                                            key={repo.id}
                                            repo={repo}
                                            onSelect={handleSelectRepo}
                                        />
                                    ))}
                                </div>
                            )
                        ) : (
                            <p className="mt-8 text-center text-body-md text-on-surface-variant">
                                {t('repos.empty')}
                            </p>
                        )}
                    </>
                )}

                {!isLoadingRepos && !reposError && repos.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-40 gap-3">
                        <span className="material-symbols-outlined text-on-surface-variant text-[48px]">
                            account_tree
                        </span>
                        <p className="text-body-md text-on-surface-variant">{t('repos.empty')}</p>
                    </div>
                )}
            </div>
        </div>
    )
}
