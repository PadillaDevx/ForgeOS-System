/**
 * @file IssuesPage.tsx
 * @description GitHub issues listing page for a selected repository.
 * Displays open issues and allows starting a work session for any issue.
 */

import React, { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useGitHub } from '../../hooks/useGitHub'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import type { GitHubRepo, GitHubIssue, GitHubLabel } from '../../types/github.types'

interface LocationState {
    repo?: GitHubRepo
}

/**
 * Renders a single GitHub label badge.
 */
function LabelBadge({ label }: { label: GitHubLabel }): React.JSX.Element {
    // Validate hex color — default to a safe neutral if invalid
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

/**
 * Single issue row component.
 */
function IssueRow({
    issue,
    onStartSession,
}: {
    issue: GitHubIssue
    onStartSession: (issue: GitHubIssue) => void
}): React.JSX.Element {
    const { t } = useTranslation()
    return (
        <div className="group flex items-start gap-3 rounded-lg border border-evergreen-border bg-evergreen-card p-4 transition-colors hover:border-evergreen-accent/50">
            <div className="mt-0.5 shrink-0 text-evergreen-accent-bright">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                </svg>
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <p className="font-sans text-sm text-evergreen-text">
                        <span className="mr-1.5 font-mono text-xs text-evergreen-muted">#{issue.number}</span>
                        {issue.title}
                    </p>
                    <button
                        onClick={() => onStartSession(issue)}
                        aria-label={`Start session for issue #${issue.number}: ${issue.title}`}
                        className="shrink-0 rounded-lg bg-evergreen-accent px-3 py-1.5 font-sans text-xs font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                    >
                        {t('issues.start')}
                    </button>
                </div>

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

/**
 * IssuesPage — shows open issues for the selected repository.
 */
export default function IssuesPage(): React.JSX.Element {
    const navigate = useNavigate()
    const location = useLocation()
    const { repo } = (location.state as LocationState) ?? {}
    const { t } = useTranslation()

    const { issues, isLoadingIssues, issuesError, loadIssues } = useGitHub()

    useEffect(() => {
        if (!repo) {
            navigate(ROUTES.REPOS, { replace: true })
            return
        }

        const parts = repo.full_name.split('/')
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
            navigate(ROUTES.REPOS, { replace: true })
            return
        }
        const [owner, repoName] = parts
        void loadIssues(owner, repoName)
    }, [repo, navigate, loadIssues])

    const handleStartSession = (issue: GitHubIssue): void => {
        if (!repo) return
        navigate(ROUTES.SESSION, { state: { repo, issue } })
    }

    if (!repo) {
        return (
            <div className="flex h-full items-center justify-center">
                <p className="font-sans text-sm text-evergreen-muted">Redirecting…</p>
            </div>
        )
    }

    return (
        <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b border-evergreen-border px-6 py-4">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => navigate(ROUTES.REPOS)}
                        className="rounded p-1 text-evergreen-muted transition-colors hover:text-evergreen-text focus:outline-none"
                        aria-label={t('issues.back')}
                    >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 19l-7-7 7-7"
                            />
                        </svg>
                    </button>
                    <div>
                        <h1 className="font-sans text-base font-semibold text-evergreen-text">{repo.name}</h1>
                        <p className="font-sans text-xs text-evergreen-muted">Open issues</p>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto px-6 py-4">
                {isLoadingIssues && (
                    <div className="flex h-40 items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                            <p className="font-sans text-sm text-evergreen-muted">{t('issues.loading')}</p>
                        </div>
                    </div>
                )}

                {issuesError && (
                    <div className="flex h-40 flex-col items-center justify-center gap-3">
                        <p className="font-sans text-sm text-red-400">{issuesError}</p>
                        <button
                            onClick={() => {
                                const parts = repo.full_name.split('/')
                                if (parts.length !== 2 || !parts[0] || !parts[1]) return
                                const [owner, repoName] = parts
                                void loadIssues(owner, repoName)
                            }}
                            className="rounded-lg border border-evergreen-border px-4 py-2 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
                        >
                            {t('common.retry')}
                        </button>
                    </div>
                )}

                {!isLoadingIssues && !issuesError && issues.length === 0 && (
                    <div className="flex h-40 flex-col items-center justify-center gap-2">
                        <svg
                            className="h-8 w-8 text-evergreen-muted"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <p className="font-sans text-sm text-evergreen-muted">{t('issues.empty')}</p>
                    </div>
                )}

                {!isLoadingIssues && !issuesError && issues.length > 0 && (
                    <div className="grid gap-2">
                        {issues.map((issue) => (
                            <IssueRow key={issue.id} issue={issue} onStartSession={handleStartSession} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
