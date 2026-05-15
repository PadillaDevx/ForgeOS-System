/**
 * @file GitHubTab.tsx
 * @description GitHub tab for the project detail view. Shows linked repository
 * information fetched in real-time. Displays an empty state when no repo is linked.
 */

import React, { useEffect, useState } from 'react'
import { StarIcon, AlertCircleIcon, CalendarIcon, ExternalLinkIcon, GitBranchIcon } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import type { GitHubRepo } from '../../../types/github.types'
import { EmptyState } from '../../../components/EmptyState'
import { Button } from '../../../components/ui/Button'
import { Spinner } from '../../../components/ui/Spinner'
import { useTranslation } from '../../../hooks/useTranslation'
import * as ipc from '../../../services/ipc.bridge'

// ─── Props ────────────────────────────────────────────────────────────────────

interface GitHubTabProps {
    /** Current project. */
    project: Project
    /** Called when the user clicks "Go to General" to switch tabs. */
    onGoToGeneral: () => void
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * GitHubTab — shows real-time repo stats when a repo is linked,
 * or an empty state with a CTA to link one via the General tab.
 */
export function GitHubTab({ project, onGoToGeneral }: GitHubTabProps): React.JSX.Element {
    const { t } = useTranslation()

    const [repo, setRepo] = useState<GitHubRepo | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!project.repoName) return

        const fetchRepo = async (): Promise<void> => {
            setLoading(true)
            setError(null)
            try {
                const result = await ipc.getRepos()
                if (result.success && result.data) {
                    const found = result.data.find((r) => r.full_name === project.repoName)
                    setRepo(found ?? null)
                    if (!found) {
                        setError(t('common.error'))
                    }
                } else {
                    setError(t('common.error'))
                }
            } catch {
                setError(t('common.error'))
            } finally {
                setLoading(false)
            }
        }

        void fetchRepo()
    }, [project.repoName, t])

    // ── No repo linked ────────────────────────────────────────────────────────

    if (!project.repoName) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={<GitBranchIcon size={20} />}
                    title={t('projects.noRepo')}
                    subtitle={t('projects.noRepoHint')}
                    action={
                        <Button variant="primary" size="sm" onClick={onGoToGeneral} className="mt-2">
                            {t('projects.goToGeneral')}
                        </Button>
                    }
                />
            </div>
        )
    }

    // ── Loading ───────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex h-40 items-center justify-center p-6">
                <Spinner size="md" />
            </div>
        )
    }

    // ── Error ─────────────────────────────────────────────────────────────────

    if (error || !repo) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={<GitBranchIcon size={20} />}
                    title={t('common.error')}
                    subtitle={project.repoName}
                />
            </div>
        )
    }

    // ── Repo found ────────────────────────────────────────────────────────────

    const handleOpenInGitHub = (): void => {
        void ipc.openExternal(repo.html_url)
    }

    const lastUpdated = new Date(repo.updated_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    })

    return (
        <div className="space-y-5 p-6">
            {/* Repo header */}
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-evergreen-text">{repo.full_name}</p>
                    {repo.description && (
                        <p className="mt-1 font-sans text-xs text-evergreen-muted">{repo.description}</p>
                    )}
                </div>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleOpenInGitHub}
                    className="shrink-0 gap-1.5"
                    aria-label={t('projects.openInGitHub')}
                >
                    <ExternalLinkIcon size={12} />
                    {t('projects.openInGitHub')}
                </Button>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col items-center gap-1.5 rounded-lg border border-white/[0.06] bg-zinc-800/40 px-3 py-4">
                    <StarIcon size={16} className="text-yellow-400" />
                    <span className="font-mono text-lg font-semibold text-evergreen-text">
                        {repo.stargazers_count.toLocaleString()}
                    </span>
                    <span className="font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.stars')}
                    </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 rounded-lg border border-white/[0.06] bg-zinc-800/40 px-3 py-4">
                    <AlertCircleIcon size={16} className="text-evergreen-accent-bright" />
                    <span className="font-mono text-lg font-semibold text-evergreen-text">
                        {repo.open_issues_count.toLocaleString()}
                    </span>
                    <span className="font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.openIssues')}
                    </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 rounded-lg border border-white/[0.06] bg-zinc-800/40 px-3 py-4">
                    <CalendarIcon size={16} className="text-evergreen-muted" />
                    <span className="font-sans text-xs font-medium text-evergreen-text">{lastUpdated}</span>
                    <span className="font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.lastUpdated')}
                    </span>
                </div>
            </div>
        </div>
    )
}
