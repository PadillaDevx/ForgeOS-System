/**
 * GitHubProjectsSection.tsx
 *
 * Sección que muestra los GitHub Projects v2 del usuario autenticado.
 * Permite crear nuevos proyectos de GitHub, cerrar los abiertos y reabrir los cerrados.
 * Navegación al board de un proyecto individual mediante ROUTES.GITHUB_PROJECT.
 */

import React, { useEffect, useState } from 'react'
import { useNavigate, generatePath } from 'react-router-dom'
import { PlusIcon } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'
import * as githubService from '../../services/github.service'
import type { GitHubProject } from '../../types/github.types'
import { Button } from '../../components/ui/Button'
import { ROUTES } from '../../constants/routes.constants'
import { GitHubProjectRow } from './GitHubProjectRow'
import { GitHubProjectCreateForm } from './GitHubProjectCreateForm'

// ─── Componente ───────────────────────────────────────────────────────────────

export function GitHubProjectsSection(): React.JSX.Element {
    const navigate = useNavigate()
    const { t } = useTranslation()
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
                setError(result.error ?? t('common.error'))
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

    // formatDate: sin equivalente en time.utils.ts (fecha absoluta mes/día/año); se mantiene inline.
    const formatDate = (iso: string): string => {
        try { return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso)) }
        catch { return iso }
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
                    {t('common.retry')}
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
                        {`${t('projects.openTab')} (${ghProjects.filter((p) => !p.closed).length})`}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowClosed(true)}
                        className={`px-3 py-1.5 border-l border-outline-variant/30 transition-colors ${showClosed ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                    >
                        {`${t('projects.closedTab')} (${ghProjects.filter((p) => p.closed).length})`}
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void load()}
                        className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded"
                        title={t('projects.refresh')}
                    >
                        <span className="material-symbols-outlined text-[20px]">refresh</span>
                    </button>
                    <Button variant="primary" size="sm" onClick={() => setShowCreate(true)} className="gap-1.5">
                        <PlusIcon size={13} />
                        {t('projects.newGitHubProject')}
                    </Button>
                </div>
            </div>

            {/* Formulario de creación */}
            {showCreate && (
                <GitHubProjectCreateForm
                    newTitle={newTitle}
                    newDesc={newDesc}
                    creating={creating}
                    onTitleChange={setNewTitle}
                    onDescChange={setNewDesc}
                    onSubmit={() => void handleCreate()}
                    onCancel={() => setShowCreate(false)}
                />
            )}

            {/* Lista de proyectos */}
            {visible.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                    <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">table_chart</span>
                    <p className="text-body-md text-on-surface-variant">
                        {showClosed ? t('projects.emptyClosed') : t('projects.emptyOpen')}
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-1.5">
                    {visible.map((project) => (
                        <GitHubProjectRow
                            key={project.id}
                            project={project}
                            actionLoading={actionLoading}
                            formatDate={formatDate}
                            onNavigate={(p) => navigate(generatePath(ROUTES.GITHUB_PROJECT, { id: p.id }), { state: { project: p } })}
                            onClose={handleClose}
                            onReopen={handleReopen}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
