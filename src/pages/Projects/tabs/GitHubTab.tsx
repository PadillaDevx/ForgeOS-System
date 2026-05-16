/**
 * GitHubTab.tsx
 *
 * Pestaña de GitHub en la vista de detalle de proyecto.
 * Muestra información del repositorio vinculado, obtenida en tiempo real vía githubService.
 */

import React, { useEffect, useState } from 'react'
import { StarIcon, AlertCircleIcon, CalendarIcon, ExternalLinkIcon, GitBranchIcon } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import type { GitHubRepo } from '../../../types/github.types'
import { EmptyState } from '../../../components/EmptyState'
import { Button } from '../../../components/ui/Button'
import { Spinner } from '../../../components/ui/Spinner'
import { useTranslation } from '../../../hooks/useTranslation'
import * as githubService from '../../../services/github.service'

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
                const result = await githubService.getRepos()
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
        void githubService.openExternal(repo.html_url)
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
                    <p className="text-code-sm font-code-sm font-semibold text-on-surface">{repo.full_name}</p>
                    {repo.description && (
                        <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">{repo.description}</p>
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
                <div className="flex flex-col items-center gap-1.5 tonal-surface rounded-xl px-3 py-4">
                    <StarIcon size={16} className="text-yellow-400" />
                    <span className="text-headline-sm font-headline-sm text-on-surface">
                        {repo.stargazers_count.toLocaleString()}
                    </span>
                    <span className="text-label-caps font-label-caps text-on-surface-variant">
                        {t('projects.stars')}
                    </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 tonal-surface rounded-xl px-3 py-4">
                    <AlertCircleIcon size={16} className="text-primary" />
                    <span className="text-headline-sm font-headline-sm text-on-surface">
                        {repo.open_issues_count.toLocaleString()}
                    </span>
                    <span className="text-label-caps font-label-caps text-on-surface-variant">
                        {t('projects.openIssues')}
                    </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 tonal-surface rounded-xl px-3 py-4">
                    <CalendarIcon size={16} className="text-on-surface-variant" />
                    <span className="text-code-sm font-code-sm font-medium text-on-surface">{lastUpdated}</span>
                    <span className="text-label-caps font-label-caps text-on-surface-variant">
                        {t('projects.lastUpdated')}
                    </span>
                </div>
            </div>
        </div>
    )
}
