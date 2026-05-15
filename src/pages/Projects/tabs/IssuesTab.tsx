/**
 * @file IssuesTab.tsx
 * @description Issues tab for the project detail view. Fetches open GitHub issues
 * for the linked repository. Shows an empty state when no repo is linked.
 * Reuses the label badge pattern from IssuesPage.
 */

import React, { useEffect, useState } from 'react'
import { AlertCircleIcon, GitBranchIcon } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import type { GitHubIssue, GitHubLabel } from '../../../types/github.types'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { useTranslation } from '../../../hooks/useTranslation'
import * as ipc from '../../../services/ipc.bridge'

// ─── Label badge ──────────────────────────────────────────────────────────────

/**
 * Renders a GitHub label badge with background color derived from the label hex.
 */
function LabelBadge({ label }: { label: GitHubLabel }): React.JSX.Element {
    const isValidHex = /^[0-9a-fA-F]{6}$/.test(label.color)
    const safeColor = isValidHex ? label.color : '888888'
    const bgColor = `#${safeColor}`
    const r = parseInt(safeColor.slice(0, 2), 16)
    const g = parseInt(safeColor.slice(2, 4), 16)
    const b = parseInt(safeColor.slice(4, 6), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    const textColor = luminance > 0.5 ? '#000000' : '#ffffff'

    return (
        <span
            className="inline-flex items-center rounded-full px-2 py-0.5 font-sans text-xs font-medium"
            style={{ backgroundColor: bgColor, color: textColor }}
        >
            {label.name}
        </span>
    )
}

// ─── Issue row ────────────────────────────────────────────────────────────────

/**
 * Single issue row with number, title, and labels.
 */
function IssueRow({ issue }: { issue: GitHubIssue }): React.JSX.Element {
    return (
        <div className="flex items-start gap-3 rounded-lg border border-evergreen-border bg-evergreen-card p-4 transition-colors hover:border-evergreen-accent/50">
            <AlertCircleIcon
                size={16}
                className="mt-0.5 shrink-0 text-evergreen-accent-bright"
                aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
                <p className="font-sans text-sm text-evergreen-text">
                    <span className="mr-1.5 font-mono text-xs text-evergreen-muted">#{issue.number}</span>
                    {issue.title}
                </p>
                {issue.labels.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                        {issue.labels.map((label) => (
                            <LabelBadge key={label.id} label={label} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface IssuesTabProps {
    /** Current project. */
    project: Project
    /** Called when the user wants to navigate to the General tab to link a repo. */
    onGoToGeneral: () => void
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * IssuesTab — fetches and lists open GitHub issues for the linked repo.
 */
export function IssuesTab({ project, onGoToGeneral }: IssuesTabProps): React.JSX.Element {
    const { t } = useTranslation()

    const [issues, setIssues] = useState<GitHubIssue[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!project.repoName) return

        const fetchIssues = async (): Promise<void> => {
            setLoading(true)
            setError(null)
            try {
                const parts = project.repoName!.split('/')
                if (parts.length !== 2 || !parts[0] || !parts[1]) {
                    setError(t('common.error'))
                    return
                }
                const [owner, repo] = parts
                const result = await ipc.getIssues(owner, repo)
                if (result.success && result.data) {
                    setIssues(result.data)
                } else {
                    setError(t('common.error'))
                }
            } catch {
                setError(t('common.error'))
            } finally {
                setLoading(false)
            }
        }

        void fetchIssues()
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
                        <button
                            type="button"
                            onClick={onGoToGeneral}
                            className="mt-2 rounded-lg bg-evergreen-accent px-3 py-1.5 font-sans text-xs font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                        >
                            {t('projects.goToGeneral')}
                        </button>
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

    if (error) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={<AlertCircleIcon size={20} />}
                    title={t('common.error')}
                    subtitle={error}
                />
            </div>
        )
    }

    // ── Empty ─────────────────────────────────────────────────────────────────

    if (issues.length === 0) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={<AlertCircleIcon size={20} />}
                    title={t('issues.empty')}
                    subtitle={project.repoName}
                />
            </div>
        )
    }

    // ── Issue list ────────────────────────────────────────────────────────────

    return (
        <div className="space-y-2 p-6">
            <p className="mb-3 font-sans text-xs text-evergreen-muted">
                {issues.length} {t('issues.open').toLowerCase()}
            </p>
            {issues.map((issue) => (
                <IssueRow key={issue.id} issue={issue} />
            ))}
        </div>
    )
}
