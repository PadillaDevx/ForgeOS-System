/**
 * @file ProjectsPage.tsx
 * @description Projects list page — rich redesign with status filters, cards, and creation modal.
 */

import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusIcon, FolderIcon } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'
import * as ipc from '../../services/ipc.bridge'
import type { ProjectWithProgress, CreateProjectInput, ProjectStatus } from '../../types/project.types'
import { EmptyState } from '../../components/EmptyState'
import { ProjectCard } from '../../components/ProjectCard'
import { Button } from '../../components/ui/Button'
import { ColorPalette } from '../../components/ui/ColorPalette'
import { IconPicker } from '../../components/ui/IconPicker'
import { Spinner } from '../../components/ui/Spinner'
import { DEFAULT_PROJECT_COLOR, DEFAULT_PROJECT_ICON } from '../../constants/project.constants'
import { ROUTES } from '../../constants/routes.constants'

// ─── Types ────────────────────────────────────────────────────────────────────

type FilterTab = 'all' | ProjectStatus

// ─── Create Modal ─────────────────────────────────────────────────────────────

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
            <div className="w-full max-w-md rounded-xl border border-white/[0.08] bg-zinc-900 shadow-2xl shadow-black/60">
                {/* Header */}
                <div className="border-b border-white/[0.07] px-5 py-4">
                    <h2
                        id="create-project-title"
                        className="font-sans text-sm font-semibold text-evergreen-text"
                    >
                        {t('projects.create')}
                    </h2>
                </div>

                {/* Body */}
                <div className="max-h-[70vh] overflow-y-auto p-5 space-y-4">
                    {/* Name */}
                    <div>
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.name')} <span className="text-red-400">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('projects.namePlaceholder')}
                            autoFocus
                            onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit() }}
                            className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.description')}
                        </label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t('projects.descriptionPlaceholder')}
                            className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                        />
                    </div>

                    {/* Color */}
                    <div>
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.color')}
                        </label>
                        <ColorPalette value={color} onChange={setColor} />
                    </div>

                    {/* Icon */}
                    <div>
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.icon')}
                        </label>
                        <IconPicker value={icon} onChange={setIcon} />
                    </div>

                    {/* Status */}
                    <div>
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.status')}
                        </label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                            className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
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
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.tags')}
                        </label>
                        <input
                            type="text"
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                            placeholder={t('projects.tagsPlaceholder')}
                            className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                        />
                        <p className="mt-1 font-sans text-[10px] text-evergreen-muted">
                            {t('projects.tagsHelp')}
                        </p>
                    </div>

                    {/* Repo name */}
                    <div>
                        <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                            {t('projects.repo')}{' '}
                            <span className="font-normal text-evergreen-muted">{t('projects.optional')}</span>
                        </label>
                        <input
                            type="text"
                            value={repoName}
                            onChange={(e) => setRepoName(e.target.value)}
                            placeholder="owner/repo-name"
                            className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-mono text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 border-t border-white/[0.07] px-5 py-4">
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

    const loadProjects = async (): Promise<void> => {
        setLoading(true)
        setError(null)
        try {
            const result = await ipc.listProjects()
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
            const result = await ipc.createProject(input)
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
            const result = await ipc.deleteProject(confirmDeleteId)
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

    // ─── Filtered list ──────────────────────────────────────────────────────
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
        <div className="flex h-full flex-col overflow-hidden bg-evergreen-bg">
            {/* ── Header ── */}
            <div className="border-b border-white/[0.07] px-6 py-4">
                <div className="flex items-center justify-between">
                    <h1 className="font-sans text-sm font-semibold text-evergreen-text">
                        {t('projects.title')}
                    </h1>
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

                {/* ── Filter tabs ── */}
                <div className="mt-3 flex gap-1 overflow-x-auto">
                    {filterTabs.map(({ key, label }) => {
                        const count =
                            key === 'all'
                                ? projects.length
                                : projects.filter((p) => p.status === key).length
                        const isActive = activeFilter === key
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActiveFilter(key)}
                                className={[
                                    'flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1 font-sans text-xs transition-colors focus:outline-none',
                                    isActive
                                        ? 'bg-evergreen-accent/30 text-evergreen-accent-bright'
                                        : 'text-evergreen-muted hover:text-evergreen-text',
                                ].join(' ')}
                            >
                                {label}
                                {count > 0 && (
                                    <span
                                        className={[
                                            'rounded-full px-1.5 py-px text-[10px] font-medium',
                                            isActive
                                                ? 'bg-evergreen-accent/40 text-evergreen-accent-bright'
                                                : 'bg-zinc-800 text-evergreen-muted',
                                        ].join(' ')}
                                    >
                                        {count}
                                    </span>
                                )}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* ── Error banner ── */}
            {error && (
                <div role="alert" className="mx-6 mt-3 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2">
                    <span className="font-sans text-xs text-red-400">{error}</span>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        className="ml-auto text-red-400 hover:text-red-300 focus:outline-none"
                        aria-label="Dismiss"
                    >
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                            <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>
            )}

            {/* ── Content ── */}
            <div className="flex-1 overflow-auto px-6 py-5">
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
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredProjects.map((project) => (
                            <div key={project.id} className="group/card relative">
                                <ProjectCard
                                    project={project}
                                    onClick={() => {
                                        navigate(ROUTES.PROJECT_DETAIL.replace(':id', project.id))
                                    }}
                                />
                                {/* Delete overlay button */}
                                <button
                                    type="button"
                                    aria-label={t('projects.delete')}
                                    title={t('projects.delete')}
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        handleDelete(project.id)
                                    }}
                                    className="absolute right-2 top-2 flex rounded p-1 text-evergreen-muted opacity-0 transition-opacity hover:text-red-400 group-hover/card:opacity-100 focus:opacity-100 focus:outline-none"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        className="h-3.5 w-3.5"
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
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ── Create modal ── */}
            {showCreateModal && (
                <CreateProjectModal
                    onConfirm={(input) => void handleCreate(input)}
                    onCancel={() => setShowCreateModal(false)}
                    creating={creating}
                />
            )}

            {/* ── Delete confirmation ── */}
            {confirmDeleteId && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="confirm-delete-title"
                    onKeyDown={(e) => { if (e.key === 'Escape') setConfirmDeleteId(null) }}
                >
                    <div className="w-full max-w-sm rounded-xl border border-white/[0.08] bg-zinc-900 p-5 shadow-2xl shadow-black/60">
                        <h2 id="confirm-delete-title" className="font-sans text-sm font-semibold text-evergreen-text">
                            {t('projects.deleteConfirm.title')}
                        </h2>
                        <p className="mt-2 font-sans text-xs text-evergreen-muted">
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

