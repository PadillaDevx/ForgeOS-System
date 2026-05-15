/**
 * @file ProjectsPage.tsx
 * @description Projects management page.
 * Displays a grid of project cards and provides a modal to create new projects.
 */

import React, { useEffect, useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import * as ipc from '../../services/ipc.bridge'
import type { Project, CreateProjectInput } from '../../types/project.types'
import type { GitHubRepo } from '../../types/github.types'

// ─── Icons ────────────────────────────────────────────────────────────────────

function GitHubIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
        >
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
        </svg>
    )
}

function FolderLocalIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
        </svg>
    )
}

function TrashIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4h6v2" />
        </svg>
    )
}

// ─── Project Card ─────────────────────────────────────────────────────────────

function ProjectCard({
    project,
    onDelete,
}: {
    project: Project
    onDelete: (id: string) => void
}): React.JSX.Element {
    const { t } = useTranslation()
    const createdDate = new Date(project.createdAt).toLocaleDateString()

    return (
        <div className="group relative rounded-xl border border-evergreen-border bg-evergreen-card p-4 transition-colors hover:border-evergreen-accent">
            {/* Delete button */}
            <button
                type="button"
                onClick={() => onDelete(project.id)}
                className="absolute right-3 top-3 hidden rounded p-1 text-evergreen-muted transition-colors hover:text-red-400 group-hover:flex focus:outline-none"
                aria-label={t('projects.delete')}
                title={t('projects.delete')}
            >
                <TrashIcon className="h-3.5 w-3.5" />
            </button>

            {/* Type badge */}
            <div className="mb-3 flex items-center gap-2">
                {project.type === 'github' ? (
                    <span className="flex items-center gap-1 rounded-full border border-evergreen-accent/40 bg-evergreen-accent/20 px-2 py-0.5 font-sans text-xs text-evergreen-accent-bright">
                        <GitHubIcon className="h-3 w-3" />
                        {t('projects.typeGithub')}
                    </span>
                ) : (
                    <span className="flex items-center gap-1 rounded-full border border-evergreen-border bg-evergreen-bg px-2 py-0.5 font-sans text-xs text-evergreen-muted">
                        <FolderLocalIcon className="h-3 w-3" />
                        {t('projects.typeLocal')}
                    </span>
                )}
            </div>

            {/* Name */}
            <h3 className="font-sans text-sm font-semibold text-evergreen-text">
                {project.name}
            </h3>

            {/* Description */}
            {project.description && (
                <p className="mt-1 line-clamp-2 font-sans text-xs text-evergreen-muted">
                    {project.description}
                </p>
            )}

            {/* Repo link */}
            {project.type === 'github' && project.repoFullName && (
                <p className="mt-2 font-mono text-xs text-evergreen-muted">
                    {project.repoFullName}
                </p>
            )}

            {/* Created date */}
            <p className="mt-3 font-sans text-xs text-evergreen-muted">
                {t('projects.created')}: {createdDate}
            </p>
        </div>
    )
}

// ─── Create Modal ─────────────────────────────────────────────────────────────

function CreateProjectModal({
    onConfirm,
    onCancel,
}: {
    onConfirm: (input: CreateProjectInput) => void
    onCancel: () => void
}): React.JSX.Element {
    const { t } = useTranslation()
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [type, setType] = useState<'github' | 'local'>('github')
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [reposLoading, setReposLoading] = useState(false)
    const [repoSearch, setRepoSearch] = useState('')
    const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null)

    useEffect(() => {
        if (type !== 'github') return
        setReposLoading(true)
        ipc.getRepos()
            .then((result) => {
                if (result.success && result.data) {
                    setRepos(result.data)
                }
            })
            .catch(() => undefined)
            .finally(() => setReposLoading(false))
    }, [type])

    const filteredRepos = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(repoSearch.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(repoSearch.toLowerCase())
    )

    const canSubmit =
        name.trim().length > 0 && (type === 'local' || selectedRepo !== null)

    const handleSubmit = (): void => {
        if (!canSubmit) return
        onConfirm({
            name: name.trim(),
            description: description.trim(),
            type,
            repoFullName: selectedRepo?.full_name,
            repoHtmlUrl: selectedRepo?.html_url,
        })
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
        >
            <div className="w-full max-w-md rounded-xl border border-evergreen-border bg-evergreen-card shadow-xl">
                <div className="border-b border-evergreen-border px-5 py-4">
                    <h2
                        id="create-project-title"
                        className="font-sans text-sm font-semibold text-evergreen-text"
                    >
                        {t('projects.create')}
                    </h2>
                </div>

                <div className="max-h-[70vh] overflow-y-auto p-5 space-y-4">
                    {/* Name */}
                    <div>
                        <label className="mb-1 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.name')}
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('projects.namePlaceholder')}
                            autoFocus
                            className="w-full rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="mb-1 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.description')}
                        </label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t('projects.descriptionPlaceholder')}
                            className="w-full rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                        />
                    </div>

                    {/* Type selector */}
                    <div>
                        <p className="mb-1 font-sans text-xs font-medium text-evergreen-muted">Type</p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setType('github')
                                    setSelectedRepo(null)
                                }}
                                className={[
                                    'flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 font-sans text-sm transition-colors focus:outline-none',
                                    type === 'github'
                                        ? 'border-evergreen-accent-bright bg-evergreen-accent/20 text-evergreen-accent-bright'
                                        : 'border-evergreen-border text-evergreen-muted hover:bg-evergreen-accent/10',
                                ].join(' ')}
                            >
                                <GitHubIcon className="h-4 w-4" />
                                {t('projects.typeGithub')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setType('local')
                                    setSelectedRepo(null)
                                }}
                                className={[
                                    'flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 font-sans text-sm transition-colors focus:outline-none',
                                    type === 'local'
                                        ? 'border-evergreen-accent-bright bg-evergreen-accent/20 text-evergreen-accent-bright'
                                        : 'border-evergreen-border text-evergreen-muted hover:bg-evergreen-accent/10',
                                ].join(' ')}
                            >
                                <FolderLocalIcon className="h-4 w-4" />
                                {t('projects.typeLocal')}
                            </button>
                        </div>
                    </div>

                    {/* Repo selector (only for github type) */}
                    {type === 'github' && (
                        <div>
                            <p className="mb-1 font-sans text-xs font-medium text-evergreen-muted">
                                {t('projects.selectRepo')}
                            </p>
                            {selectedRepo ? (
                                <div className="flex items-center justify-between rounded-lg border border-evergreen-accent-bright bg-evergreen-accent/10 px-3 py-2">
                                    <span className="font-mono text-xs text-evergreen-text">
                                        {selectedRepo.full_name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedRepo(null)}
                                        className="font-sans text-xs text-evergreen-muted hover:text-evergreen-text transition-colors"
                                    >
                                        ×
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <input
                                        type="text"
                                        value={repoSearch}
                                        onChange={(e) => setRepoSearch(e.target.value)}
                                        placeholder={t('projects.searchRepo')}
                                        className="mb-2 w-full rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                                    />
                                    <div className="max-h-40 overflow-y-auto rounded-lg border border-evergreen-border">
                                        {reposLoading ? (
                                            <div className="flex justify-center py-4">
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                                            </div>
                                        ) : filteredRepos.length === 0 ? (
                                            <p className="py-4 text-center font-sans text-xs text-evergreen-muted">
                                                No repositories found
                                            </p>
                                        ) : (
                                            <ul>
                                                {filteredRepos.map((repo) => (
                                                    <li key={repo.id}>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedRepo(repo)}
                                                            className="w-full px-3 py-2 text-left font-mono text-xs text-evergreen-text transition-colors hover:bg-evergreen-accent/20 focus:outline-none"
                                                        >
                                                            {repo.full_name}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex gap-3 border-t border-evergreen-border px-5 py-4">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-1 rounded-lg border border-evergreen-border px-4 py-2 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
                    >
                        {t('auth.cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!canSubmit}
                        className="flex-1 rounded-lg bg-evergreen-accent px-4 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                    >
                        {t('projects.create')}
                    </button>
                </div>
            </div>
        </div>
    )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProjectsPage(): React.JSX.Element {
    const { t } = useTranslation()
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const [showCreateModal, setShowCreateModal] = useState(false)

    const loadProjects = async (): Promise<void> => {
        setLoading(true)
        try {
            const result = await ipc.listProjects()
            if (result.success && result.data) {
                setProjects(result.data)
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void loadProjects()
    }, [])

    const handleCreate = async (input: CreateProjectInput): Promise<void> => {
        setShowCreateModal(false)
        const result = await ipc.createProject(input)
        if (result.success && result.data) {
            setProjects((prev) => [result.data!, ...prev])
        }
    }

    const handleDelete = async (id: string): Promise<void> => {
        const result = await ipc.deleteProject(id)
        if (result.success) {
            setProjects((prev) => prev.filter((p) => p.id !== id))
        }
    }

    return (
        <div className="flex h-full flex-col overflow-hidden bg-evergreen-bg">
            {/* Header */}
            <div className="border-b border-evergreen-border px-6 py-4">
                <div className="flex items-center justify-between">
                    <h1 className="font-sans text-sm font-semibold text-evergreen-text">
                        {t('projects.title')}
                    </h1>
                    <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="rounded-lg bg-evergreen-accent px-3 py-1.5 font-sans text-xs font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                    >
                        {t('projects.newProject')}
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto px-6 py-4">
                {loading ? (
                    <div className="flex h-full items-center justify-center">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                    </div>
                ) : projects.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2">
                        <p className="font-sans text-sm text-evergreen-muted">{t('projects.empty')}</p>
                        <p className="font-sans text-xs text-evergreen-muted">{t('projects.emptyHint')}</p>
                        <button
                            type="button"
                            onClick={() => setShowCreateModal(true)}
                            className="mt-2 rounded-lg bg-evergreen-accent px-4 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                        >
                            {t('projects.newProject')}
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((project) => (
                            <ProjectCard
                                key={project.id}
                                project={project}
                                onDelete={(id) => void handleDelete(id)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {showCreateModal && (
                <CreateProjectModal
                    onConfirm={(input) => void handleCreate(input)}
                    onCancel={() => setShowCreateModal(false)}
                />
            )}
        </div>
    )
}
