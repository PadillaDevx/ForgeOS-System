/**
 * ProjectDetailPage.tsx
 *
 * Página de detalle de un proyecto con arquitectura de cinco pestañas.
 * Obtiene el proyecto por ID desde `useParams()` y renderiza:
 * General | GitHub | Issues | Sesiones | Validación.
 *
 * Se comunica con el proceso principal exclusivamente a través de projectsService.
 */

import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, FolderIcon } from 'lucide-react'
import type { Project } from '../../types/project.types'
import { resolveProjectIcon } from '../../constants/project.constants'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import * as projectsService from '../../services/projects.service'
import { GeneralTab } from './tabs/GeneralTab'
import { GitHubTab } from './tabs/GitHubTab'
import { IssuesTab } from './tabs/IssuesTab'
import { SessionsTab } from './tabs/SessionsTab'
import { ValidationTab } from './tabs/ValidationTab'
import { NotesTab } from './tabs/NotesTab'

// ─── IDs de pestañas ────────────────────────────────────────────────────────

type TabId = 'general' | 'github' | 'issues' | 'sessions' | 'validation' | 'notes'

const VALID_TABS: TabId[] = ['general', 'github', 'issues', 'sessions', 'validation', 'notes']

function resolveTab(t: string | undefined): TabId {
    return (VALID_TABS as string[]).includes(t ?? '') ? (t as TabId) : 'general'
}

// ─── Componente ──────────────────────────────────────────────────────────────

/**
 * ProjectDetailPage — full-page project view with tabbed navigation.
 */
export default function ProjectDetailPage(): React.JSX.Element {
    const { id, tab } = useParams<{ id: string; tab?: string }>()
    const navigate = useNavigate()
    const { t } = useTranslation()

    const [project, setProject] = useState<Project | null>(null)
    const [loading, setLoading] = useState(true)
    const [notFound, setNotFound] = useState(false)
    const [activeTab, setActiveTab] = useState<TabId>(() => resolveTab(tab))

    // Sync activeTab when URL param changes (deep-linking support)
    useEffect(() => {
        setActiveTab(resolveTab(tab))
    }, [tab])

    // ── Carga de datos ──────────────────────────────────────────────────────────

    useEffect(() => {
        if (!id) {
            setNotFound(true)
            setLoading(false)
            return
        }

        const fetchProject = async (): Promise<void> => {
            setLoading(true)
            try {
                const result = await projectsService.getProjectById(id)
                if (result.success && result.data) {
                    setProject(result.data)
                } else {
                    setNotFound(true)
                }
            } catch {
                setNotFound(true)
            } finally {
                setLoading(false)
            }
        }

        void fetchProject()
    }, [id])

    // ── Manejadores de eventos ──────────────────────────────────────────────────

    const handleBack = (): void => {
        navigate(ROUTES.PROJECTS)
    }

    /** Actualiza el estado local del proyecto tras una edición o archivado exitoso. */
    const handleProjectUpdate = (updated: Project): void => {
        setProject(updated)
    }

    // ── Estado de carga ───────────────────────────────────────────────────────

    if (loading) {
        return (
            <div
                className="flex h-full items-center justify-center bg-background"
                aria-label={t('common.loading')}
                data-testid="project-detail-loading"
            >
                <Spinner size="md" />
            </div>
        )
    }

    // ── Estado 404 ────────────────────────────────────────────────────────────

    if (notFound || !project) {
        return (
            <div
                className="flex h-full flex-col bg-background"
                data-testid="project-detail-not-found"
            >
                <div className="border-b border-white/[0.07] px-6 py-4">
                    <Button variant="ghost" size="sm" onClick={handleBack} className="gap-1.5">
                        <ArrowLeftIcon size={13} />
                        {t('projects.backToProjects')}
                    </Button>
                </div>
                <div className="flex flex-1 items-center justify-center">
                    <EmptyState
                        icon={<FolderIcon size={20} />}
                        title={t('projects.notFound')}
                        subtitle={t('projects.notFoundHint')}
                        action={
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={handleBack}
                                className="mt-2"
                            >
                                {t('projects.backToProjects')}
                            </Button>
                        }
                    />
                </div>
            </div>
        )
    }

    // ── Tab definitions ───────────────────────────────────────────────────────

    const tabs: { id: TabId; label: string }[] = [
        { id: 'general', label: t('projects.tabs.general') },
        { id: 'github', label: t('projects.tabs.github') },
        { id: 'issues', label: t('projects.tabs.issues') },
        { id: 'sessions', label: t('projects.tabs.sessions') },
        { id: 'validation', label: t('projects.tabs.validation') },
        { id: 'notes', label: t('projects.tabs.notes') },
    ]

    const Icon = resolveProjectIcon(project.icon)

    // ── Vista de detalle completa ─────────────────────────────────────────────────

    return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
            {/* Top accent bar */}
            <div
                className="h-0.5 w-full shrink-0"
                style={{ backgroundColor: project.color }}
                aria-hidden="true"
            />

            {/* Header */}
            <div className="border-b border-white/[0.07] px-6 py-3">
                <div className="flex items-center gap-3">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleBack}
                        aria-label={t('projects.back')}
                        className="shrink-0 gap-1.5"
                    >
                        <ArrowLeftIcon size={13} />
                        {t('projects.back')}
                    </Button>

                    <div className="mx-2 h-4 w-px bg-white/10" aria-hidden="true" />

                    <div className="flex min-w-0 items-center gap-2">
                        <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                            style={{ backgroundColor: `${project.color}22` }}
                            aria-hidden="true"
                        >
                            <Icon size={13} style={{ color: project.color }} />
                        </span>
                        <span className="truncate text-body-md font-semibold text-on-surface">
                            {project.name}
                        </span>
                    </div>
                </div>

                {/* Tab bar */}
                <nav
                    className="mt-3 flex gap-1 overflow-x-auto"
                    role="tablist"
                    aria-label="Project sections"
                >
                    {tabs.map(({ id: tabId, label }) => (
                        <button
                            key={tabId}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tabId}
                            onClick={() => setActiveTab(tabId)}
                            className={[
                                'shrink-0 rounded-md px-3 py-1 font-sans text-xs transition-colors focus:outline-none',
                                activeTab === tabId
                                    ? 'bg-secondary-container text-on-secondary-container'
                                    : 'text-on-surface-variant hover:text-on-surface',
                            ].join(' ')}
                        >
                            {label}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Tab content */}
            <div
                className="flex-1 overflow-auto"
                role="tabpanel"
                aria-label={tabs.find((t) => t.id === activeTab)?.label}
            >
                {activeTab === 'general' && (
                    <GeneralTab project={project} onProjectUpdate={handleProjectUpdate} />
                )}
                {activeTab === 'github' && (
                    <GitHubTab
                        project={project}
                        onGoToGeneral={() => setActiveTab('general')}
                    />
                )}
                {activeTab === 'issues' && (
                    <IssuesTab
                        project={project}
                        onGoToGeneral={() => setActiveTab('general')}
                    />
                )}
                {activeTab === 'sessions' && <SessionsTab project={project} />}
                {activeTab === 'validation' && <ValidationTab project={project} />}
                {activeTab === 'notes' && <NotesTab projectId={project.id} />}
            </div>
        </div>
    )
}
