/**
 * ProjectsPage.tsx
 *
 * Página de lista de proyectos con filtros de estado, vista en tarjeta/lista y modal de creación.
 * Delega las llamadas de proyectos a projectsService y las llamadas de GitHub a githubService.
 */

import React, { useEffect, useState } from 'react'
import { useNavigate, generatePath } from 'react-router-dom'
import { PlusIcon, FolderIcon } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'
import * as projectsService from '../../services/projects.service'
import * as githubService from '../../services/github.service'
import type { ProjectWithProgress, CreateProjectInput, ProjectStatus } from '../../types/project.types'
import type { GitHubRepo, GitHubProject } from '../../types/github.types'
import { EmptyState } from '../../components/EmptyState'
import { ProjectCard } from '../../components/ProjectCard'
import { Button } from '../../components/ui/Button'
import { ColorPalette } from '../../components/ui/ColorPalette'
import { IconPicker } from '../../components/ui/IconPicker'
import { Spinner } from '../../components/ui/Spinner'
import { DEFAULT_PROJECT_COLOR, DEFAULT_PROJECT_ICON, resolveProjectIcon } from '../../constants/project.constants'
import { ROUTES } from '../../constants/routes.constants'

// ─── Types ────────────────────────────────────────────────────────────────────

type FilterTab = 'all' | ProjectStatus
type ViewMode = 'grid' | 'list'

// ─── Ítem de lista de proyectos (fila compacta) ──────────────────────────────────────

interface ProjectListItemProps {
    project: ProjectWithProgress
    onClick: () => void
    onDelete: () => void
}

function ProjectListItem({ project, onClick, onDelete }: ProjectListItemProps): React.JSX.Element {
    const { t } = useTranslation()
    const Icon = resolveProjectIcon(project.icon)
    const { total, ok } = project.validationProgress
    const progressPct = total > 0 ? Math.round((ok / total) * 100) : 0

    return (
        <div className="tonal-surface group relative flex items-center gap-3 rounded-xl px-4 py-3 transition-all hover:border-primary/30">
            <span
                className="absolute inset-y-0 left-0 w-1 rounded-l-xl"
                style={{ backgroundColor: project.color }}
                aria-hidden="true"
            />
            <button
                type="button"
                onClick={onClick}
                className="flex flex-1 items-center gap-3 min-w-0 pl-2 focus:outline-none"
            >
                <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: `${project.color}22` }}
                >
                    <Icon size={15} style={{ color: project.color }} />
                </span>
                <div className="flex-1 min-w-0">
                    <p className="text-body-md font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                        {project.name}
                    </p>
                    {project.description && (
                        <p className="text-code-sm font-code-sm text-on-surface-variant truncate">{project.description}</p>
                    )}
                </div>
                <div className="hidden md:flex items-center gap-4 shrink-0">
                    <div className="flex items-center gap-1.5 w-28">
                        <div className="flex-1 h-1 rounded-full bg-surface-container-highest overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                        </div>
                        <span className="text-code-sm font-code-sm text-on-surface-variant">{progressPct}%</span>
                    </div>
                    <span className="text-label-caps font-label-caps text-on-surface-variant px-2 py-0.5 rounded-full bg-surface-container-highest">
                        {t(`projects.status.${project.status}` as Parameters<typeof t>[0])}
                    </span>
                </div>
            </button>
            <button
                type="button"
                aria-label={t('projects.delete')}
                onClick={(e) => { e.stopPropagation(); onDelete() }}
                className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all focus:opacity-100 focus:outline-none p-1 rounded"
            >
                <span className="material-symbols-outlined text-[16px]">delete</span>
            </button>
        </div>
    )
}

// ─── Modal de importación desde GitHub ─────────────────────────────────────────

interface ImportGitHubModalProps {
    existingRepoNames: string[]
    onImport: (repo: GitHubRepo) => void
    onCancel: () => void
}

function ImportGitHubModal({ existingRepoNames, onImport, onCancel }: ImportGitHubModalProps): React.JSX.Element {
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')

    useEffect(() => {
        const load = async (): Promise<void> => {
            setLoading(true)
            try {
                const result = await githubService.getRepos()
                if (result.success && result.data) {
                    // filter out repos already linked to a project
                    setRepos(result.data.filter((r) => !existingRepoNames.includes(r.full_name)))
                }
            } finally {
                setLoading(false)
            }
        }
        void load()
    }, [existingRepoNames])

    const filtered = repos.filter(
        (r) =>
            r.full_name.toLowerCase().includes(search.toLowerCase()) ||
            (r.description ?? '').toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-github-title"
            onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}
        >
            <div className="w-full max-w-lg rounded-xl border border-outline-variant/20 bg-surface-container shadow-2xl">
                <div className="border-b border-outline-variant/10 px-5 py-4">
                    <h2 id="import-github-title" className="text-headline-sm font-headline-sm text-on-surface">
                        Import from GitHub
                    </h2>
                    <p className="mt-0.5 text-code-sm font-code-sm text-on-surface-variant">
                        Create a project from one of your GitHub repositories
                    </p>
                </div>
                <div className="p-3 max-h-96 overflow-y-auto">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search repository..."
                        className="mb-2 w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                        </div>
                    ) : filtered.length === 0 ? (
                        <p className="py-6 text-center text-body-md text-on-surface-variant">
                            {repos.length === 0 ? 'All repos already linked to projects' : 'No repositories found'}
                        </p>
                    ) : (
                        <ul className="space-y-0.5">
                            {filtered.map((repo) => (
                                <li key={repo.id}>
                                    <button
                                        type="button"
                                        onClick={() => onImport(repo)}
                                        className="w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-secondary-container/40 focus:outline-none focus:ring-1 focus:ring-primary"
                                    >
                                        <p className="text-code-sm font-code-sm font-medium text-on-surface">{repo.full_name}</p>
                                        {repo.description && (
                                            <p className="mt-0.5 truncate text-code-sm font-code-sm text-on-surface-variant">{repo.description}</p>
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                <div className="border-t border-outline-variant/10 px-5 py-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors focus:outline-none"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    )
}

// ─── Page Tab ─────────────────────────────────────────────────────────────────

type PageTab = 'local' | 'github'

// ─── Sección de GitHub Projects ─────────────────────────────────────────────────

function GitHubProjectsSection(): React.JSX.Element {
    const navigate = useNavigate()
    const [ghProjects, setGhProjects] = useState<GitHubProject[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [showCreate, setShowCreate] = useState(false)
    const [newTitle, setNewTitle] = useState('')
    const [newDesc, setNewDesc] = useState('')
    const [creating, setCreating] = useState(false)
    const [actionLoading, setActionLoading] = useState<string | null>(null)
    const [showClosed, setShowClosed] = useState(false)

    const load = async (): Promise<void> => {
        setLoading(true)
        setError(null)
        try {
            const result = await githubService.getGitHubProjects()
            if (result.success && result.data) {
                setGhProjects(result.data)
            } else {
                setError(result.error ?? 'Could not load GitHub Projects')
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { void load() }, [])

    const handleCreate = async (): Promise<void> => {
        if (!newTitle.trim()) return
        setCreating(true)
        try {
            const result = await githubService.createGitHubProject(newTitle.trim(), newDesc.trim() || undefined)
            if (result.success && result.data) {
                setGhProjects((prev) => [result.data!, ...prev])
                setNewTitle('')
                setNewDesc('')
                setShowCreate(false)
            }
        } finally {
            setCreating(false)
        }
    }

    const handleClose = async (project: GitHubProject): Promise<void> => {
        setActionLoading(project.id)
        try {
            const result = await githubService.closeGitHubProject(project.id)
            if (result.success) {
                setGhProjects((prev) => prev.map((p) => p.id === project.id ? { ...p, closed: true } : p))
            }
        } finally {
            setActionLoading(null)
        }
    }

    const handleReopen = async (project: GitHubProject): Promise<void> => {
        setActionLoading(project.id)
        try {
            const result = await githubService.reopenGitHubProject(project.id)
            if (result.success) {
                setGhProjects((prev) => prev.map((p) => p.id === project.id ? { ...p, closed: false } : p))
            }
        } finally {
            setActionLoading(null)
        }
    }

    const visible = ghProjects.filter((p) => showClosed ? p.closed : !p.closed)

    const formatDate = (iso: string): string => {
        try {
            return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso))
        } catch {
            return iso
        }
    }

    if (loading) {
        return (
            <div className="flex flex-1 items-center justify-center py-20">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
                <span className="material-symbols-outlined text-[40px] text-error/60">error</span>
                <p className="text-body-md text-on-surface-variant">{error}</p>
                <button type="button" onClick={() => void load()} className="text-label-caps font-label-caps text-primary hover:underline focus:outline-none">
                    Reintentar
                </button>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4 px-margin-desktop py-5">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex rounded-lg border border-outline-variant/30 overflow-hidden text-label-caps font-label-caps">
                    <button
                        type="button"
                        onClick={() => setShowClosed(false)}
                        className={`px-3 py-1.5 transition-colors ${!showClosed ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                    >
                        Open ({ghProjects.filter((p) => !p.closed).length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowClosed(true)}
                        className={`px-3 py-1.5 border-l border-outline-variant/30 transition-colors ${showClosed ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                    >
                        Closed ({ghProjects.filter((p) => p.closed).length})
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void load()}
                        className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded"
                        title="Refresh"
                    >
                        <span className="material-symbols-outlined text-[20px]">refresh</span>
                    </button>
                    <Button variant="primary" size="sm" onClick={() => setShowCreate(true)} className="gap-1.5">
                        <PlusIcon size={13} />
                        New GitHub Project
                    </Button>
                </div>
            </div>

            {/* Create form */}
            {showCreate && (
                <div className="tonal-surface rounded-xl px-4 py-4 flex flex-col gap-3">
                    <p className="text-body-md font-semibold text-on-surface">New GitHub Project</p>
                    <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Project title *"
                        className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        onKeyDown={(e) => { if (e.key === 'Enter') void handleCreate() }}
                        autoFocus
                    />
                    <input
                        type="text"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        placeholder="Short description (optional)"
                        className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => setShowCreate(false)} className="text-label-caps font-label-caps text-on-surface-variant hover:text-on-surface transition-colors px-3 py-1.5 focus:outline-none">
                            Cancel
                        </button>
                        <Button variant="primary" size="sm" onClick={() => void handleCreate()} disabled={!newTitle.trim() || creating}>
                            {creating ? 'Creating…' : 'Create'}
                        </Button>
                    </div>
                </div>
            )}

            {/* Project list */}
            {visible.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                    <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">table_chart</span>
                    <p className="text-body-md text-on-surface-variant">
                        {showClosed ? 'No closed projects' : 'No open GitHub Projects'}
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-1.5">
                    {visible.map((project) => (
                        <div key={project.id} className="tonal-surface group flex items-center gap-3 rounded-xl transition-all hover:border-primary/30 overflow-hidden">
                            <button
                                type="button"
                                onClick={() => navigate(generatePath(ROUTES.GITHUB_PROJECT, { id: project.id }), { state: { project } })}
                                className="flex-1 min-w-0 flex items-center gap-3 px-4 py-3 text-left focus:outline-none focus:ring-1 focus:ring-inset focus:ring-primary"
                            >
                                <span className="material-symbols-outlined text-[22px] text-primary/70 shrink-0">table_chart</span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-body-md font-semibold text-on-surface truncate">
                                        {project.title}
                                        <span className="ml-2 text-code-sm font-code-sm text-on-surface-variant font-normal">#{project.number}</span>
                                    </p>
                                    {project.shortDescription && (
                                        <p className="text-code-sm font-code-sm text-on-surface-variant truncate">{project.shortDescription}</p>
                                    )}
                                </div>
                                <div className="hidden md:flex items-center gap-3 shrink-0 text-on-surface-variant">
                                    <span className="text-code-sm font-code-sm">{formatDate(project.updatedAt)}</span>
                                </div>
                            </button>
                            <div className="flex items-center gap-1 pr-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                <a
                                    href={project.url}
                                    onClick={(e) => { e.preventDefault(); void githubService.openExternal(project.url) }}
                                    className="p-1 rounded text-on-surface-variant hover:text-tertiary transition-colors"
                                    title="Open in GitHub"
                                >
                                    <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                                </a>
                                {project.closed ? (
                                    <button
                                        type="button"
                                        disabled={actionLoading === project.id}
                                        onClick={() => void handleReopen(project)}
                                        className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50"
                                        title="Reopen project"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={actionLoading === project.id}
                                        onClick={() => void handleClose(project)}
                                        className="p-1 rounded text-on-surface-variant hover:text-error transition-colors disabled:opacity-50"
                                        title="Close project"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">archive</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

// ─── Modal de creación ─────────────────────────────────────────────────────────────

interface CreateProjectModalProps {
    onConfirm: (input: CreateProjectInput) => void
    onCancel: () => void
    creating: boolean
}

/**
 * Full-featured project creation modal with name, description,
 * color picker, icon picker, status, tags, and optional repo_name.
 */
function CreateProjectModal({ onConfirm, onCancel, creating }: CreateProjectModalProps): React.JSX.Element {
    const { t } = useTranslation()
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [color, setColor] = useState(DEFAULT_PROJECT_COLOR)
    const [icon, setIcon] = useState(DEFAULT_PROJECT_ICON)
    const [status, setStatus] = useState<ProjectStatus>('active')
    const [tagsInput, setTagsInput] = useState('')
    const [repoName, setRepoName] = useState('')

    const canSubmit = name.trim().length > 0 && !creating

    const handleSubmit = (): void => {
        if (!canSubmit) return
        const tags = tagsInput
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        onConfirm({
            name: name.trim(),
            description: description.trim() || undefined,
            color,
            icon,
            status,
            tags,
            repoName: repoName.trim() || undefined,
        })
    }

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>): void => {
        if (e.target === e.currentTarget) onCancel()
    }

    const statusOptions: ProjectStatus[] = ['active', 'paused', 'completed', 'archived']

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
            onClick={handleBackdropClick}
            onKeyDown={(e) => { if (e.key === 'Escape') onCancel() }}
        >
            <div className="w-full max-w-md rounded-xl border border-outline-variant/20 bg-surface-container shadow-2xl">
                {/* Header */}
                <div className="border-b border-outline-variant/10 px-5 py-4">
                    <h2
                        id="create-project-title"
                        className="text-headline-sm font-headline-sm text-on-surface"
                    >
                        {t('projects.create')}
                    </h2>
                </div>

                {/* Body */}
                <div className="max-h-[70vh] overflow-y-auto p-5 space-y-4">
                    {/* Name */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.name')} <span className="text-error">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('projects.namePlaceholder')}
                            autoFocus
                            onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit() }}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.description')}
                        </label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t('projects.descriptionPlaceholder')}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                    </div>

                    {/* Color */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.color')}
                        </label>
                        <ColorPalette value={color} onChange={setColor} />
                    </div>

                    {/* Icon */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.icon')}
                        </label>
                        <IconPicker value={icon} onChange={setIcon} />
                    </div>

                    {/* Status */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.status')}
                        </label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            {statusOptions.map((s) => (
                                <option key={s} value={s}>
                                    {t(`projects.status.${s}` as Parameters<typeof t>[0])}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.tags')}
                        </label>
                        <input
                            type="text"
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                            placeholder={t('projects.tagsPlaceholder')}
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                            {t('projects.tagsHelp')}
                        </p>
                    </div>

                    {/* Repo name */}
                    <div>
                        <label className="mb-1.5 block text-label-caps font-label-caps text-on-surface-variant">
                            {t('projects.repo')}{' '}
                            <span className="font-normal text-on-surface-variant/60">{t('projects.optional')}</span>
                        </label>
                        <input
                            type="text"
                            value={repoName}
                            onChange={(e) => setRepoName(e.target.value)}
                            placeholder="owner/repo-name"
                            className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 font-mono text-code-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 border-t border-outline-variant/10 px-5 py-4">
                    <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={onCancel}
                        disabled={creating}
                    >
                        {t('projects.cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        className="flex-1"
                        onClick={handleSubmit}
                        disabled={!canSubmit}
                        loading={creating}
                    >
                        {t('projects.create')}
                    </Button>
                </div>
            </div>
        </div>
    )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

/**
 * Projects list page with status filter tabs, responsive card grid,
 * and a full-featured creation modal.
 */
export default function ProjectsPage(): React.JSX.Element {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [projects, setProjects] = useState<ProjectWithProgress[]>([])
    const [loading, setLoading] = useState(true)
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [creating, setCreating] = useState(false)
    const [activeFilter, setActiveFilter] = useState<FilterTab>('all')
    const [error, setError] = useState<string | null>(null)
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
    const [viewMode, setViewMode] = useState<ViewMode>('grid')
    const [showImportModal, setShowImportModal] = useState(false)
    const [pageTab, setPageTab] = useState<PageTab>('local')

    const loadProjects = async (): Promise<void> => {
        setLoading(true)
        setError(null)
        try {
            const result = await projectsService.listProjects()
            if (result.success && result.data) {
                setProjects(result.data)
            } else {
                setError(t('projects.errorLoad'))
            }
        } catch {
            setError(t('projects.errorLoad'))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void loadProjects()
    }, [])

    const handleCreate = async (input: CreateProjectInput): Promise<void> => {
        setCreating(true)
        setError(null)
        try {
            const result = await projectsService.createProject(input)
            if (result.success) {
                setShowCreateModal(false)
                void loadProjects()
            } else {
                setError(t('projects.errorCreate'))
            }
        } catch {
            setError(t('projects.errorCreate'))
        } finally {
            setCreating(false)
        }
    }

    const handleDelete = (id: string): void => {
        setConfirmDeleteId(id)
    }

    const handleDeleteConfirm = async (): Promise<void> => {
        if (!confirmDeleteId) return
        setError(null)
        try {
            const result = await projectsService.deleteProject(confirmDeleteId)
            if (result.success) {
                setProjects((prev) => prev.filter((p) => p.id !== confirmDeleteId))
            } else {
                setError(t('projects.errorDelete'))
            }
        } catch {
            setError(t('projects.errorDelete'))
        } finally {
            setConfirmDeleteId(null)
        }
    }

    // ─── Lista filtrada ────────────────────────────────────────────────────────
    const filteredProjects =
        activeFilter === 'all' ? projects : projects.filter((p) => p.status === activeFilter)

    const filterTabs: { key: FilterTab; label: string }[] = [
        { key: 'all', label: t('projects.filter.all') },
        { key: 'active', label: t('projects.status.active') },
        { key: 'paused', label: t('projects.status.paused') },
        { key: 'completed', label: t('projects.status.completed') },
        { key: 'archived', label: t('projects.status.archived') },
    ]

    return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
            {/* Header */}
            <header className="sticky top-0 z-30 flex justify-between items-center px-margin-desktop py-4 w-full bg-surface/80 backdrop-blur-md border-b border-outline-variant/10">
                <div className="flex items-center gap-3">
                    <h2 className="text-headline-md font-headline-md font-semibold text-primary">{t('projects.title')}</h2>
                    {/* Page tab: Local / GitHub */}
                    <div className="flex rounded-lg overflow-hidden border border-outline-variant/30 text-label-caps font-label-caps">
                        <button
                            type="button"
                            onClick={() => setPageTab('local')}
                            className={`px-3 py-1.5 transition-colors ${pageTab === 'local' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                        >
                            Local
                        </button>
                        <button
                            type="button"
                            onClick={() => setPageTab('github')}
                            className={`px-3 py-1.5 border-l border-outline-variant/30 transition-colors ${pageTab === 'github' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                        >
                            GitHub
                        </button>
                    </div>
                </div>
                {pageTab === 'local' && (
                    <div className="flex items-center gap-2">
                        {/* View mode toggle */}
                        <div className="flex rounded-lg overflow-hidden border border-outline-variant/30">
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                aria-label="Grid view"
                                title="Grid view"
                                className={[
                                    'px-2 py-1 transition-colors',
                                    viewMode === 'grid'
                                        ? 'bg-primary/15 text-primary'
                                        : 'text-on-surface-variant hover:text-on-surface',
                                ].join(' ')}
                            >
                                <span className="material-symbols-outlined text-[18px]">grid_view</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                aria-label="List view"
                                title="List view"
                                className={[
                                    'px-2 py-1 transition-colors border-l border-outline-variant/30',
                                    viewMode === 'list'
                                        ? 'bg-primary/15 text-primary'
                                        : 'text-on-surface-variant hover:text-on-surface',
                                ].join(' ')}
                            >
                                <span className="material-symbols-outlined text-[18px]">view_list</span>
                            </button>
                        </div>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setShowImportModal(true)}
                            className="gap-1.5"
                        >
                            <span className="material-symbols-outlined text-[14px]">download</span>
                            Import from GitHub
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setShowCreateModal(true)}
                            className="gap-1.5"
                        >
                            <PlusIcon size={13} />
                            {t('projects.newProject')}
                        </Button>
                    </div>
                )}
            </header>

            {/* GitHub Projects tab */}
            {pageTab === 'github' && <GitHubProjectsSection />}

            {/* Local projects content */}
            {pageTab === 'local' && (<>
                {/* Filter tabs */}
                <div className="flex gap-1 overflow-x-auto px-margin-desktop py-3 border-b border-outline-variant/10">
                    {filterTabs.map(({ key, label }) => {
                        const count = key === 'all' ? projects.length : projects.filter((p) => p.status === key).length
                        const isActive = activeFilter === key
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActiveFilter(key)}
                                className={[
                                    'flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-label-caps font-label-caps transition-colors focus:outline-none',
                                    isActive
                                        ? 'bg-secondary-container text-on-secondary-container'
                                        : 'text-on-surface-variant hover:text-on-surface',
                                ].join(' ')}
                            >
                                {label}
                                {count > 0 && (
                                    <span className={[
                                        'rounded-full px-1.5 py-px text-[10px] font-medium',
                                        isActive
                                            ? 'bg-primary/20 text-primary'
                                            : 'bg-surface-container-highest text-on-surface-variant',
                                    ].join(' ')}>
                                        {count}
                                    </span>
                                )}
                            </button>
                        )
                    })}
                </div>

                {/* Error banner */}
                {error && (
                    <div role="alert" className="mx-margin-desktop mt-3 flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3">
                        <span className="material-symbols-outlined text-error text-[18px]">error_outline</span>
                        <span className="text-body-md text-error flex-1">{error}</span>
                        <button
                            type="button"
                            onClick={() => setError(null)}
                            className="material-symbols-outlined text-error hover:text-on-surface transition-colors focus:outline-none"
                            aria-label="Dismiss"
                        >
                            close
                        </button>
                    </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-auto px-margin-desktop py-stack-lg">
                    {loading ? (
                        <div className="flex h-full items-center justify-center">
                            <Spinner size="md" />
                        </div>
                    ) : filteredProjects.length === 0 ? (
                        <EmptyState
                            icon={<FolderIcon size={20} />}
                            title={t('projects.empty')}
                            subtitle={t('projects.emptyHint')}
                            action={
                                activeFilter === 'all' ? (
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={() => setShowCreateModal(true)}
                                        className="mt-1 gap-1.5"
                                    >
                                        <PlusIcon size={13} />
                                        {t('projects.newProject')}
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : viewMode === 'grid' ? (
                        <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-3">
                            {filteredProjects.map((project) => (
                                <div key={project.id}>
                                    <ProjectCard
                                        project={project}
                                        onClick={() => {
                                            navigate(ROUTES.PROJECT_DETAIL.replace(':id', project.id))
                                        }}
                                        onDelete={() => handleDelete(project.id)}
                                    />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-1.5">
                            {filteredProjects.map((project) => (
                                <ProjectListItem
                                    key={project.id}
                                    project={project}
                                    onClick={() => navigate(ROUTES.PROJECT_DETAIL.replace(':id', project.id))}
                                    onDelete={() => handleDelete(project.id)}
                                />
                            ))}
                        </div>
                    )}
                </div>

            </>)}

            {/* Import from GitHub modal */}
            {showImportModal && (
                <ImportGitHubModal
                    existingRepoNames={projects.map((p) => p.repoName ?? '').filter(Boolean)}
                    onImport={(repo) => {
                        setShowImportModal(false)
                        void handleCreate({
                            name: repo.name,
                            description: repo.description ?? '',
                            color: DEFAULT_PROJECT_COLOR,
                            icon: DEFAULT_PROJECT_ICON,
                            tags: repo.language ? [repo.language] : [],
                            repoName: repo.full_name,
                        })
                    }}
                    onCancel={() => setShowImportModal(false)}
                />
            )}

            {/* Create modal */}
            {showCreateModal && (
                <CreateProjectModal
                    onConfirm={(input) => void handleCreate(input)}
                    onCancel={() => setShowCreateModal(false)}
                    creating={creating}
                />
            )}

            {/* Delete confirmation */}
            {confirmDeleteId && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="confirm-delete-title"
                    onKeyDown={(e) => { if (e.key === 'Escape') setConfirmDeleteId(null) }}
                >
                    <div className="w-full max-w-sm rounded-xl border border-outline-variant/20 bg-surface-container p-5 shadow-2xl">
                        <h2 id="confirm-delete-title" className="text-headline-sm font-headline-sm text-on-surface">
                            {t('projects.deleteConfirm.title')}
                        </h2>
                        <p className="mt-2 text-body-md text-on-surface-variant">
                            {t('projects.deleteConfirm.message')}
                        </p>
                        <div className="mt-4 flex gap-3">
                            <Button variant="secondary" size="sm" className="flex-1" onClick={() => setConfirmDeleteId(null)}>
                                {t('projects.cancel')}
                            </Button>
                            <Button variant="danger" size="sm" className="flex-1" onClick={() => void handleDeleteConfirm()}>
                                {t('projects.deleteConfirm.confirm')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

