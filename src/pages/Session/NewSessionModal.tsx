/**
 * NewSessionModal.tsx
 *
 * Modal para iniciar una nueva sesión de trabajo. El primer paso es elegir el
 * alcance: proyecto vinculado, repositorio, uno o varios issues, o solo notas.
 * Según el alcance se pide un repo, uno o varios issues, o solo un título.
 * La sesión puede vincularse a un proyecto local en cualquier alcance.
 */

import React, { useState } from 'react'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import type { StartSessionParams } from '../../services/session-start.utils'
import { useNewSessionData } from './useNewSessionData'
import { RepoStep } from './RepoStep'
import { IssueStep } from './IssueStep'
import { NewSessionModalHeader } from './NewSessionModalHeader'
import { ScopeSelector, type SessionScope } from './ScopeSelector'

interface NewSessionModalProps {
    onConfirm: (params: StartSessionParams) => void
    onCancel: () => void
    preselectedProjectId?: string
}

type RepoIssuesStep = 'repo' | 'issues'

const SCOPE_TITLES: Record<SessionScope, string> = {
    project: 'Proyecto vinculado',
    repo: 'Repositorio',
    issues: 'Issues',
    notes: 'Solo notas',
}

export default function NewSessionModal({
    onConfirm,
    onCancel,
    preselectedProjectId,
}: NewSessionModalProps): React.JSX.Element {
    const {
        repos,
        reposLoading,
        selectedRepo,
        issues,
        issuesLoading,
        projects,
        selectedProjectId,
        setSelectedProjectId,
        selectRepo,
        loadIssuesForRepo,
        resetIssues,
    } = useNewSessionData(preselectedProjectId)

    const [scope, setScope] = useState<SessionScope>(preselectedProjectId ? 'project' : 'repo')
    const [step, setStep] = useState<RepoIssuesStep>('repo')
    const [repoSearch, setRepoSearch] = useState('')
    const [pendingIssues, setPendingIssues] = useState<GitHubIssue[]>([])
    const [notesTitle, setNotesTitle] = useState('')

    const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null
    const projectRepo = selectedProject?.repoName ?? null
    const projectId = selectedProjectId || undefined

    // Parámetros de inicio para el alcance actual; null si aún falta algo.
    const params: StartSessionParams | null = (() => {
        switch (scope) {
            case 'project':
                return projectRepo && selectedProject
                    ? { repoFullName: projectRepo, issues: [], title: selectedProject.name, projectId: selectedProject.id }
                    : null
            case 'repo':
                return selectedRepo ? { repoFullName: selectedRepo.full_name, issues: [], projectId } : null
            case 'issues':
                return selectedRepo && pendingIssues.length > 0
                    ? {
                        repoFullName: selectedRepo.full_name,
                        issues: pendingIssues.map((i) => ({ number: i.number, title: i.title })),
                        projectId,
                    }
                    : null
            case 'notes':
                return { repoFullName: null, issues: [], title: notesTitle.trim() || undefined, projectId }
        }
    })()

    const handleScopeChange = (next: SessionScope): void => {
        setScope(next)
        setStep('repo')
        setPendingIssues([])
        resetIssues()
    }

    const handleBack = (): void => {
        setStep('repo')
        setPendingIssues([])
        resetIssues()
    }

    const handleRepoPicked = (repo: GitHubRepo): void => {
        if (scope === 'issues') {
            setPendingIssues([])
            setStep('issues')
            void loadIssuesForRepo(repo)
            return
        }
        selectRepo(repo)
    }

    const toggleIssue = (issue: GitHubIssue): void => {
        setPendingIssues((prev) =>
            prev.some((i) => i.id === issue.id) ? prev.filter((i) => i.id !== issue.id) : [...prev, issue]
        )
    }

    const inIssueList = scope === 'issues' && step === 'issues'
    const issueCount = pendingIssues.length
    const primaryLabel = inIssueList
        ? issueCount === 1 ? 'Iniciar con 1 issue' : `Iniciar con ${issueCount} issues`
        : 'Iniciar'

    const headerTitle = inIssueList ? selectedRepo?.name ?? SCOPE_TITLES.issues : SCOPE_TITLES[scope]

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-session-modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onCancel()
            }}
        >
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-surface-container-low shadow-2xl ring-1 ring-outline-variant/20">
                <NewSessionModalHeader
                    title={headerTitle}
                    showBack={inIssueList}
                    onBack={handleBack}
                    onClose={onCancel}
                />

                {/* Proyecto vinculado (opcional en cualquier alcance) */}
                {projects.length > 0 && (
                    <div className="px-5 pb-3">
                        <label
                            htmlFor="new-session-project"
                            className="block text-[11px] font-medium text-on-surface-variant/50 uppercase tracking-wide mb-1.5"
                        >
                            Vincular a proyecto
                        </label>
                        <select
                            id="new-session-project"
                            value={selectedProjectId}
                            onChange={(e) => setSelectedProjectId(e.target.value)}
                            className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[13px] text-on-surface focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                        >
                            <option value="">Sin proyecto</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <ScopeSelector
                    value={scope}
                    onChange={handleScopeChange}
                    projectEnabled={!!projectRepo}
                />

                {scope === 'project' && (
                    <div className="px-5 pb-4 text-[12px] text-on-surface-variant">
                        {projectRepo ? (
                            <p>
                                Repo: <span className="font-mono text-on-surface">{projectRepo}</span>
                            </p>
                        ) : (
                            <p>Elige un proyecto con repo vinculado para usar esta opción.</p>
                        )}
                    </div>
                )}

                {scope === 'repo' && (
                    <RepoStep
                        repos={repos}
                        loading={reposLoading}
                        search={repoSearch}
                        onSearchChange={setRepoSearch}
                        selectedRepoId={selectedRepo?.id ?? null}
                        onSelectRepo={handleRepoPicked}
                    />
                )}

                {scope === 'issues' && step === 'repo' && (
                    <RepoStep
                        repos={repos}
                        loading={reposLoading}
                        search={repoSearch}
                        onSearchChange={setRepoSearch}
                        selectedRepoId={selectedRepo?.id ?? null}
                        onSelectRepo={handleRepoPicked}
                    />
                )}

                {inIssueList && (
                    <IssueStep
                        issues={issues}
                        loading={issuesLoading}
                        selectedIds={pendingIssues.map((i) => i.id)}
                        onToggleIssue={toggleIssue}
                    />
                )}

                {scope === 'notes' && (
                    <div className="px-5 pb-4">
                        <input
                            type="text"
                            value={notesTitle}
                            onChange={(e) => setNotesTitle(e.target.value)}
                            placeholder="Título de la sesión (opcional)…"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && params) onConfirm(params)
                            }}
                            className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                        />
                    </div>
                )}

                {/* Footer. En el paso de repos del alcance issues, elegir un repo avanza solo. */}
                <div className="border-t border-outline-variant/10 px-5 py-3 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                    >
                        Cancelar
                    </button>
                    {!(scope === 'issues' && step === 'repo') && (
                        <button
                            type="button"
                            onClick={() => params && onConfirm(params)}
                            disabled={!params}
                            className="rounded-lg bg-primary px-4 py-1.5 text-[12px] font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-30 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                            {primaryLabel}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
