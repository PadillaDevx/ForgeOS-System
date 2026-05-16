/**
 * NewSessionModal.tsx
 *
 * Modal de dos pasos para iniciar una nueva sesión de trabajo.
 * Paso 1: seleccionar un repositorio de GitHub.
 * Paso 2: seleccionar un issue existente o ingresar un título personalizado.
 * Opcional: asociar la sesión a un proyecto local.
 *
 * Las llamadas a GitHub (getRepos, getIssues) se migrarán a githubService en Feature 7.
 */

import React, { useEffect, useState } from 'react'
import * as ipc from '../../services/ipc.bridge'
import * as projectsService from '../../services/projects.service'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import type { Project } from '../../types/project.types'
import { useTranslation } from '../../hooks/useTranslation'

interface NewSessionModalProps {
    onConfirm: (repo: GitHubRepo | null, issue: { number: number; title: string }, projectId?: string) => void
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
    const [pendingIssue, setPendingIssue] = useState<GitHubIssue | null>(null)
    const [customTitle, setCustomTitle] = useState('')
    const [useCustomTitle, setUseCustomTitle] = useState(false)

    const [projects, setProjects] = useState<Project[]>([])
    const [selectedProjectId, setSelectedProjectId] = useState<string>(preselectedProjectId ?? '')

    // Título personalizado para sesiones sin issue vinculado (paso 1)
    const [directTitle, setDirectTitle] = useState('')

    // Carga los repositorios al montar el componente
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

    // Carga los proyectos al montar, para el selector opcional de proyecto
    useEffect(() => {
        const loadProjects = async (): Promise<void> => {
            try {
                const result = await projectsService.listProjects()
                if (result.success && result.data) {
                    setProjects(result.data)
                }
            } catch {
                // No es crítico — la asociación a un proyecto es opcional
            }
        }
        void loadProjects()
    }, [])

    // Al seleccionar un repo se avanza directamente al paso de issues
    const handleSelectRepo = async (repo: GitHubRepo): Promise<void> => {
        setSelectedRepo(repo)
        setIssuesLoading(true)
        setPendingIssue(null)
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

    // Confirm without a linked repo (step 1, custom title)
    const handleConfirmDirect = (): void => {
        const title = directTitle.trim()
        if (!title) return
        onConfirm(null, { number: 0, title }, selectedProjectId || undefined)
    }

    const handleConfirmIssue = (): void => {
        if (!selectedRepo) return
        if (pendingIssue) {
            onConfirm(selectedRepo, { number: pendingIssue.number, title: pendingIssue.title }, selectedProjectId || undefined)
            return
        }
        if (useCustomTitle) {
            const title = customTitle.trim()
            if (!title) return
            onConfirm(selectedRepo, { number: 0, title }, selectedProjectId || undefined)
        }
    }

    const filteredRepos = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(repoSearch.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(repoSearch.toLowerCase())
    )

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-session-modal-title"
            onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}
        >
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-surface-container-low shadow-2xl ring-1 ring-outline-variant/20">

                {/* ── Header ─────────────────────────────────────────────── */}
                <div className="flex items-center justify-between px-5 pt-5 pb-4">
                    <div className="flex items-center gap-2 min-w-0">
                        {step === 'issue' && (
                            <button
                                type="button"
                                onClick={() => { setStep('repo'); setIssues([]); setCustomTitle(''); setUseCustomTitle(false) }}
                                className="shrink-0 rounded-full p-1 text-on-surface-variant hover:text-primary hover:bg-primary-container/30 transition-colors focus:outline-none"
                                aria-label="Volver a repositorios"
                            >
                                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                            </button>
                        )}
                        <h2
                            id="new-session-modal-title"
                            className="truncate text-[15px] font-semibold text-on-surface leading-tight"
                        >
                            {step === 'repo' ? 'Iniciar sesión' : selectedRepo?.name ?? 'Issues'}
                        </h2>
                        {step === 'issue' && (
                            <span className="shrink-0 rounded-full bg-primary-container/40 px-2 py-0.5 text-[11px] font-medium text-on-primary-container">
                                elige un issue
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        aria-label="Close"
                        className="shrink-0 ml-2 rounded-full p-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-colors focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                </div>

                {/* ── Project selector ───────────────────────────────────── */}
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
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                )}

                {/* ── Search / Input ──────────────────────────────────────── */}
                {step === 'repo' && (
                    <div className="px-4 pb-2 space-y-2">
                        {/* Direct start: custom title without picking a repo */}
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={directTitle}
                                onChange={(e) => setDirectTitle(e.target.value)}
                                placeholder="Título de la sesión…"
                                onKeyDown={(e) => { if (e.key === 'Enter') handleConfirmDirect() }}
                                className="flex-1 rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                            />
                            <button
                                type="button"
                                onClick={handleConfirmDirect}
                                disabled={!directTitle.trim()}
                                className="shrink-0 rounded-xl bg-primary px-3 py-2 text-[12px] font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-30 focus:outline-none"
                            >
                                Iniciar
                            </button>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="h-px flex-1 bg-outline-variant/15" />
                            <span className="text-[10px] uppercase tracking-widest text-on-surface-variant/40">o vincula un repo</span>
                            <div className="h-px flex-1 bg-outline-variant/15" />
                        </div>

                        {/* Repo search */}
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-variant pointer-events-none">
                                search
                            </span>
                            <input
                                type="text"
                                value={repoSearch}
                                onChange={(e) => setRepoSearch(e.target.value)}
                                placeholder="Buscar repositorios…"
                                className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-high pl-9 pr-4 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                            />
                        </div>
                    </div>
                )}

                {/* ── Body / List ─────────────────────────────────────────── */}
                <div className="max-h-72 overflow-y-auto px-2 pb-2">

                    {/* Repo step */}
                    {step === 'repo' && (
                        <>
                            {reposLoading ? (
                                <div className="flex justify-center py-10">
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                                </div>
                            ) : filteredRepos.length === 0 ? (
                                <p className="py-8 text-center text-[13px] text-on-surface-variant">No se encontraron repositorios</p>
                            ) : (
                                <ul>
                                    {filteredRepos.map((repo) => (
                                        <li key={repo.id}>
                                            <button
                                                type="button"
                                                onClick={() => void handleSelectRepo(repo)}
                                                className="group w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface-container-high transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
                                            >
                                                <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0">
                                                    folder_code
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-[13px] font-medium text-on-surface">
                                                        {repo.full_name}
                                                    </p>
                                                    {repo.description && (
                                                        <p className="mt-0.5 truncate text-[11px] text-on-surface-variant">
                                                            {repo.description}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40 shrink-0 group-hover:text-primary transition-colors">
                                                    chevron_right
                                                </span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    )}

                    {/* Issue step */}
                    {step === 'issue' && (
                        <>
                            {/* Custom title row */}
                            <div className="pt-1 pb-1">
                                <button
                                    type="button"
                                    onClick={() => { setUseCustomTitle((v) => !v); setPendingIssue(null) }}
                                    className={[
                                        'group w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                                        useCustomTitle
                                            ? 'bg-primary-container/40 text-on-primary-container'
                                            : 'hover:bg-surface-container-high text-on-surface-variant',
                                    ].join(' ')}
                                >
                                    <span className="material-symbols-outlined text-[16px] shrink-0">
                                        edit_note
                                    </span>
                                    <span className="text-[13px] font-medium">Título personalizado</span>
                                </button>
                                {useCustomTitle && (
                                    <input
                                        type="text"
                                        value={customTitle}
                                        onChange={(e) => setCustomTitle(e.target.value)}
                                        placeholder="Título de la sesión…"
                                        autoFocus
                                        className="mt-1.5 w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                                        onKeyDown={(e) => { if (e.key === 'Enter') handleConfirmIssue() }}
                                    />
                                )}
                            </div>

                            <div className="my-1 h-px bg-outline-variant/10" />

                            {issuesLoading ? (
                                <div className="flex justify-center py-10">
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                                </div>
                            ) : issues.length === 0 ? (
                                <p className="py-8 text-center text-[13px] text-on-surface-variant">Sin issues abiertos</p>
                            ) : (
                                <ul>
                                    {issues.map((issue) => (
                                        <li key={issue.id}>
                                            <button
                                                type="button"
                                                onClick={() => { setPendingIssue(issue); setUseCustomTitle(false) }}
                                                className={[
                                                    'group w-full flex items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                                                    pendingIssue?.id === issue.id
                                                        ? 'bg-primary/10 ring-1 ring-primary/30'
                                                        : 'hover:bg-surface-container-high',
                                                ].join(' ')}
                                            >
                                                <span className="mt-0.5 shrink-0 text-[11px] font-mono text-on-surface-variant tabular-nums">
                                                    #{issue.number}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[13px] text-on-surface leading-snug">
                                                        {issue.title}
                                                    </p>
                                                    {issue.labels.length > 0 && (
                                                        <div className="mt-1 flex flex-wrap gap-1">
                                                            {issue.labels.map((label) => (
                                                                <span
                                                                    key={label.name}
                                                                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                                                    style={{
                                                                        backgroundColor: `#${label.color}22`,
                                                                        color: `#${label.color}`,
                                                                    }}
                                                                >
                                                                    {label.name}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    )}
                </div>

                {/* ── Footer ─────────────────────────────────────────────── */}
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
                            disabled={!pendingIssue && !(useCustomTitle && customTitle.trim())}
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
