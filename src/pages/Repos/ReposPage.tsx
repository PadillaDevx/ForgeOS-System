/**
 * @file ReposPage.tsx
 * @description GitHub repositories listing page.
 * Displays the authenticated user's repositories with search and sorting.
 */

import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGitHub } from '../../hooks/useGitHub'
import { useAuthStore } from '../../store/auth.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import * as ipc from '../../services/ipc.bridge'
import type { GitHubRepo } from '../../types/github.types'

/**
 * Formats a relative time string from an ISO date.
 */
function formatRelativeTime(isoDate: string): string {
    const diff = Date.now() - new Date(isoDate).getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (days === 0) return 'today'
    if (days === 1) return '1 day ago'
    if (days < 30) return `${days} days ago`
    if (days < 365) return `${Math.floor(days / 30)} months ago`
    return `${Math.floor(days / 365)} years ago`
}

/**
 * Single repository card.
 */
function RepoCard({
    repo,
    onSelect,
}: {
    repo: GitHubRepo
    onSelect: (r: GitHubRepo) => void
}): React.JSX.Element {
    return (
        <button
            onClick={() => onSelect(repo)}
            className="group w-full rounded-lg border border-evergreen-border bg-evergreen-card p-4 text-left transition-colors hover:border-evergreen-accent hover:bg-evergreen-accent/10 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-sm font-medium text-evergreen-text group-hover:text-evergreen-accent-bright">
                        {repo.name}
                    </p>
                    {repo.description && (
                        <p className="mt-1 truncate font-sans text-xs text-evergreen-muted">
                            {repo.description}
                        </p>
                    )}
                </div>
                <svg
                    className="mt-0.5 h-4 w-4 shrink-0 text-evergreen-muted transition-colors group-hover:text-evergreen-accent-bright"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
            </div>

            <div className="mt-3 flex items-center gap-4">
                {repo.open_issues_count > 0 && (
                    <span className="flex items-center gap-1 font-sans text-xs text-evergreen-muted">
                        <svg
                            className="h-3.5 w-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        {repo.open_issues_count} {repo.open_issues_count === 1 ? 'issue' : 'issues'}
                    </span>
                )}
                <span className="font-sans text-xs text-evergreen-muted">
                    Updated {formatRelativeTime(repo.updated_at)}
                </span>
            </div>
        </button>
    )
}

/**
 * ReposPage — shows the user's GitHub repositories.
 */
export default function ReposPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { user, reset: resetAuth } = useAuthStore()
    const { repos, isLoadingRepos, reposError, isCached, loadRepos } = useGitHub()
    const [searchQuery, setSearchQuery] = useState('')

    const handleReauth = async (): Promise<void> => {
        await ipc.logout()
        resetAuth()
        navigate(ROUTES.AUTH)
    }
    const { t } = useTranslation()

    useEffect(() => {
        void loadRepos()
    }, [loadRepos])

    const filteredRepos = repos.filter(
        (r) =>
            r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(searchQuery.toLowerCase()),
    )

    const handleSelectRepo = (repo: GitHubRepo): void => {
        navigate(`/repos/${repo.owner.login}/${repo.name}/issues`, { state: { repo } })
    }

    return (
        <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b border-evergreen-border px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="font-sans text-base font-semibold text-evergreen-text">{t('repos.title')}</h1>
                        {user && (
                            <p className="mt-0.5 font-sans text-xs text-evergreen-muted">@{user.login}</p>
                        )}
                    </div>
                    <button
                        onClick={() => {
                            void loadRepos()
                        }}
                        disabled={isLoadingRepos}
                        title="Refresh repositories"
                        className="rounded-lg p-2 text-evergreen-muted transition-colors hover:text-evergreen-text disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                        aria-label="Refresh repositories"
                    >
                        <svg
                            className={`h-4 w-4 ${isLoadingRepos ? 'animate-spin' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                        </svg>
                    </button>
                </div>

                {/* Search */}
                <div className="relative mt-3">
                    <svg
                        className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-evergreen-muted"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                    <input
                        type="search"
                        placeholder={t('repos.search')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label={t('repos.search')}
                        className="w-full rounded-lg border border-evergreen-border bg-evergreen-bg py-2 pl-9 pr-3 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    />
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto px-6 py-4">
                {isCached && (
                    <div className="mb-3 flex items-center gap-2 rounded-lg border border-yellow-800/30 bg-yellow-900/10 px-3 py-2">
                        <svg
                            className="h-4 w-4 shrink-0 text-yellow-500"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                        </svg>
                        <p className="font-sans text-xs text-yellow-500">
                            Showing cached data — check your network connection
                        </p>
                    </div>
                )}

                {isLoadingRepos && repos.length === 0 && (
                    <div className="flex h-40 items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                            <p className="font-sans text-sm text-evergreen-muted">{t('repos.loading')}</p>
                        </div>
                    </div>
                )}

                {reposError && (
                    <div className="flex h-40 flex-col items-center justify-center gap-3">
                        <p className="font-sans text-sm text-red-400">{reposError}</p>
                        <button
                            onClick={() => { void loadRepos() }}
                            className="rounded-lg border border-evergreen-border px-4 py-2 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
                        >
                            {t('common.retry')}
                        </button>
                    </div>
                )}

                {!isLoadingRepos && !reposError && repos.length > 0 && (
                    <>
                        {filteredRepos.length > 0 ? (
                            <div className="grid gap-2">
                                {filteredRepos.map((repo) => (
                                    <RepoCard key={repo.id} repo={repo} onSelect={handleSelectRepo} />
                                ))}
                            </div>
                        ) : (
                            <p className="mt-8 text-center font-sans text-sm text-evergreen-muted">
                                {t('repos.empty')}
                            </p>
                        )}
                    </>
                )}

                {!isLoadingRepos && !reposError && repos.length === 0 && (
                    <p className="mt-8 text-center font-sans text-sm text-evergreen-muted">
                        {t('repos.empty')}
                    </p>
                )}
            </div>
        </div>
    )
}
