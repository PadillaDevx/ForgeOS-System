/**
 * NewSessionModal.tsx
 *
 * Modal de dos pasos para iniciar una nueva sesión de trabajo.
 * Paso 1: seleccionar un repositorio o introducir un título directo.
 * Paso 2: seleccionar un issue o introducir un título personalizado.
 * Soporta vincular la sesión a un proyecto local.
 */

import React, { useState } from 'react'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import { useTranslation } from '../../hooks/useTranslation'
import { useNewSessionData } from './useNewSessionData'
import { RepoStep } from './RepoStep'
import { IssueStep } from './IssueStep'
import { NewSessionModalHeader } from './NewSessionModalHeader'

interface NewSessionModalProps {
    onConfirm: (
        repo: GitHubRepo | null,
        issue: { number: number; title: string },
        projectId?: string
    ) => void
    onCancel: () => void
    preselectedProjectId?: string
}

type Step = 'repo' | 'issue'

export default function NewSessionModal({
    onConfirm,
    onCancel,
    preselectedProjectId,
}: NewSessionModalProps): React.JSX.Element {
    const { t } = useTranslation()
    const {
        repos,
        reposLoading,
        selectedRepo,
        issues,
        issuesLoading,
        projects,
        selectedProjectId,
        setSelectedProjectId,
        loadIssuesForRepo,
        resetIssues,
    } = useNewSessionData(preselectedProjectId)

    const [step, setStep] = useState<Step>('repo')
    const [repoSearch, setRepoSearch] = useState('')
    const [directTitle, setDirectTitle] = useState('')
    const [pendingIssue, setPendingIssue] = useState<GitHubIssue | null>(null)
    const [customTitle, setCustomTitle] = useState('')
    const [useCustomTitle, setUseCustomTitle] = useState(false)

    const handleSelectRepo = (repo: GitHubRepo): void => {
        setPendingIssue(null)
        setStep('issue')
        void loadIssuesForRepo(repo)
    }

    const handleConfirmDirect = (): void => {
        const title = directTitle.trim()
        if (!title) return
        onConfirm(null, { number: 0, title }, selectedProjectId || undefined)
    }

    const handleConfirmIssue = (): void => {
        if (!selectedRepo) return
        if (pendingIssue) {
            onConfirm(
                selectedRepo,
                { number: pendingIssue.number, title: pendingIssue.title },
                selectedProjectId || undefined
            )
            return
        }
        if (useCustomTitle) {
            const title = customTitle.trim()
            if (!title) return
            onConfirm(selectedRepo, { number: 0, title }, selectedProjectId || undefined)
        }
    }

    const handleBackToRepo = (): void => {
        setStep('repo')
        resetIssues()
        setCustomTitle('')
        setUseCustomTitle(false)
    }

    const acceptDisabled = !pendingIssue && !(useCustomTitle && customTitle.trim())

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
                    step={step}
                    selectedRepoName={selectedRepo?.name}
                    onBack={handleBackToRepo}
                    onClose={onCancel}
                />

                {/* Selector de proyecto */}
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
                            <option value="">{t('session.noProject')}</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {step === 'repo' ? (
                    <RepoStep
                        repos={repos}
                        loading={reposLoading}
                        search={repoSearch}
                        onSearchChange={setRepoSearch}
                        directTitle={directTitle}
                        onDirectTitleChange={setDirectTitle}
                        onConfirmDirect={handleConfirmDirect}
                        onSelectRepo={handleSelectRepo}
                    />
                ) : (
                    <IssueStep
                        issues={issues}
                        loading={issuesLoading}
                        pendingIssue={pendingIssue}
                        onSelectIssue={(issue) => {
                            setPendingIssue(issue)
                            setUseCustomTitle(false)
                        }}
                        useCustomTitle={useCustomTitle}
                        onToggleCustomTitle={() => {
                            setUseCustomTitle((v) => !v)
                            setPendingIssue(null)
                        }}
                        customTitle={customTitle}
                        onCustomTitleChange={setCustomTitle}
                        onConfirm={handleConfirmIssue}
                    />
                )}

                {/* Footer */}
                <div className="border-t border-outline-variant/10 px-5 py-3 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                    >
                        Cancelar
                    </button>
                    {step === 'issue' && (
                        <button
                            type="button"
                            onClick={handleConfirmIssue}
                            disabled={acceptDisabled}
                            className="rounded-lg bg-primary px-4 py-1.5 text-[12px] font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-30 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                            {t('session.modal.accept')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
