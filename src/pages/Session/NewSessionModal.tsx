/**
 * @file NewSessionModal.tsx
 * @description Two-step modal for starting a new work session.
 * Step 1: Select a GitHub repository.
 * Step 2: Select an existing issue or provide a custom title.
 * Optional: Associate the session with a project.
 */

import React, { useEffect, useState } from 'react'
import * as ipc from '../../services/ipc.bridge'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import type { Project } from '../../types/project.types'
import { useTranslation } from '../../hooks/useTranslation'

interface NewSessionModalProps {
    onConfirm: (repo: GitHubRepo, issue: { number: number; title: string }, projectId?: string) => void
    onCancel: () => void
    preselectedProjectId?: string
}

type Step = 'repo' | 'issue'

export default function NewSessionModal({ onConfirm, onCancel, preselectedProjectId }: NewSessionModalProps): React.JSX.Element {
    const { t } = useTranslation()
    const [step, setStep] = useState<Step>('repo')
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [reposLoading, setReposLoading] = useState(true)
    const [repoSearch, setRepoSearch] = useState('')
    const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null)

    const [issues, setIssues] = useState<GitHubIssue[]>([])
    const [issuesLoading, setIssuesLoading] = useState(false)
    const [customTitle, setCustomTitle] = useState('')
    const [useCustomTitle, setUseCustomTitle] = useState(false)

    const [projects, setProjects] = useState<Project[]>([])
    const [selectedProjectId, setSelectedProjectId] = useState<string>(preselectedProjectId ?? '')

    // Load repos on mount
    useEffect(() => {
        const loadRepos = async (): Promise<void> => {
            setReposLoading(true)
            try {
                const result = await ipc.getRepos()
                if (result.success && result.data) {
                    setRepos(result.data)
                }
            } finally {
                setReposLoading(false)
            }
        }
        void loadRepos()
    }, [])

    // Load projects on mount for the optional project selector
    useEffect(() => {
        const loadProjects = async (): Promise<void> => {
            try {
                const result = await ipc.listProjects()
                if (result.success && result.data) {
                    setProjects(result.data)
                }
            } catch {
                // Non-critical — project association is optional
            }
        }
        void loadProjects()
    }, [])

    // Load issues when repo is selected
    const handleSelectRepo = async (repo: GitHubRepo): Promise<void> => {
        setSelectedRepo(repo)
        setIssuesLoading(true)
        setStep('issue')
        try {
            const result = await ipc.getIssues(repo.owner.login, repo.name)
            if (result.success && result.data) {
                setIssues(result.data)
            } else {
                setIssues([])
            }
        } finally {
            setIssuesLoading(false)
        }
    }

    const handleConfirmIssue = (issue: GitHubIssue): void => {
        if (!selectedRepo) return
        onConfirm(selectedRepo, { number: issue.number, title: issue.title }, selectedProjectId || undefined)
    }

    const handleConfirmCustom = (): void => {
        if (!selectedRepo) return
        const title = customTitle.trim()
        if (!title) return
        onConfirm(selectedRepo, { number: 0, title }, selectedProjectId || undefined)
    }

    const filteredRepos = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(repoSearch.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(repoSearch.toLowerCase())
    )

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-session-modal-title"
        >
            <div className="w-full max-w-lg rounded-xl border border-evergreen-border bg-evergreen-card shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-evergreen-border px-5 py-4">
                    <h2
                        id="new-session-modal-title"
                        className="font-sans text-sm font-semibold text-evergreen-text"
                    >
                        {step === 'repo' ? 'Select repository' : `Issues · ${selectedRepo?.name ?? ''}`}
                    </h2>
                    {step === 'issue' && (
                        <button
                            type="button"
                            onClick={() => {
                                setStep('repo')
                                setIssues([])
                                setCustomTitle('')
                                setUseCustomTitle(false)
                            }}
                            className="font-sans text-xs text-evergreen-muted hover:text-evergreen-text transition-colors"
                        >
                            ← Back
                        </button>
                    )}
                </div>

                {/* Body */}
                <div className="max-h-96 overflow-y-auto p-3">
                    {step === 'repo' && (
                        <>
                            <input
                                type="text"
                                value={repoSearch}
                                onChange={(e) => setRepoSearch(e.target.value)}
                                placeholder="Search repository..."
                                className="mb-2 w-full rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                            />
                            {reposLoading ? (
                                <div className="flex justify-center py-8">
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                                </div>
                            ) : filteredRepos.length === 0 ? (
                                <p className="py-6 text-center font-sans text-sm text-evergreen-muted">
                                    No repositories found
                                </p>
                            ) : (
                                <ul className="space-y-0.5">
                                    {filteredRepos.map((repo) => (
                                        <li key={repo.id}>
                                            <button
                                                type="button"
                                                onClick={() => void handleSelectRepo(repo)}
                                                className="w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-evergreen-accent/20 focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                                            >
                                                <p className="font-mono text-xs font-medium text-evergreen-text">
                                                    {repo.full_name}
                                                </p>
                                                {repo.description && (
                                                    <p className="mt-0.5 truncate font-sans text-xs text-evergreen-muted">
                                                        {repo.description}
                                                    </p>
                                                )}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    )}

                    {step === 'issue' && (
                        <>
                            {/* Custom title option */}
                            <div className="mb-2">
                                <button
                                    type="button"
                                    onClick={() => setUseCustomTitle((v) => !v)}
                                    className={[
                                        'w-full rounded-lg border px-3 py-2.5 text-left font-sans text-sm transition-colors focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright',
                                        useCustomTitle
                                            ? 'border-evergreen-accent-bright bg-evergreen-accent/10 text-evergreen-text'
                                            : 'border-evergreen-border text-evergreen-muted hover:bg-evergreen-accent/10',
                                    ].join(' ')}
                                >
                                    + Session without issue (custom title)
                                </button>
                                {useCustomTitle && (
                                    <div className="mt-2 flex gap-2">
                                        <input
                                            type="text"
                                            value={customTitle}
                                            onChange={(e) => setCustomTitle(e.target.value)}
                                            placeholder="Session title..."
                                            autoFocus
                                            className="flex-1 rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleConfirmCustom()
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleConfirmCustom}
                                            disabled={!customTitle.trim()}
                                            className="rounded-lg bg-evergreen-accent px-4 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                                        >
                                            Start
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="mb-1 border-b border-evergreen-border" />

                            {issuesLoading ? (
                                <div className="flex justify-center py-8">
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                                </div>
                            ) : issues.length === 0 ? (
                                <p className="py-6 text-center font-sans text-sm text-evergreen-muted">
                                    No open issues
                                </p>
                            ) : (
                                <ul className="mt-1 space-y-0.5">
                                    {issues.map((issue) => (
                                        <li key={issue.id}>
                                            <button
                                                type="button"
                                                onClick={() => handleConfirmIssue(issue)}
                                                className="w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-evergreen-accent/20 focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                                            >
                                                <div className="flex items-start gap-2">
                                                    <span className="mt-0.5 shrink-0 font-mono text-xs text-evergreen-muted">
                                                        #{issue.number}
                                                    </span>
                                                    <span className="font-sans text-sm text-evergreen-text leading-snug">
                                                        {issue.title}
                                                    </span>
                                                </div>
                                                {issue.labels.length > 0 && (
                                                    <div className="mt-1 flex flex-wrap gap-1">
                                                        {issue.labels.map((label) => (
                                                            <span
                                                                key={label.name}
                                                                className="rounded px-1.5 py-0.5 font-sans text-xs"
                                                                style={{
                                                                    backgroundColor: `#${label.color}26`,
                                                                    color: `#${label.color}`,
                                                                }}
                                                            >
                                                                {label.name}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-evergreen-border px-5 py-3 space-y-3">
                    {/* Optional project association */}
                    {projects.length > 0 && (
                        <div className="flex items-center gap-2">
                            <label htmlFor="new-session-project" className="font-sans text-xs text-evergreen-muted shrink-0">
                                {t('session.project')}
                            </label>
                            <select
                                id="new-session-project"
                                value={selectedProjectId}
                                onChange={(e) => setSelectedProjectId(e.target.value)}
                                className="flex-1 rounded-md border border-evergreen-border bg-evergreen-bg px-2 py-1 font-sans text-xs text-evergreen-text focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                            >
                                <option value="">{t('session.noProject')}</option>
                                {projects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={onCancel}
                        className="font-sans text-sm text-evergreen-muted transition-colors hover:text-evergreen-text focus:outline-none"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    )
}
