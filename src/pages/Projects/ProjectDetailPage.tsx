/**
 * @file ProjectDetailPage.tsx
 * @description Project detail page with a 5-tab architecture.
 * Fetches the project by ID from `useParams()` and renders:
 * General | GitHub | Issues | Sessions | Validation (Coming Soon).
 */

import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, FolderIcon, ClockIcon } from 'lucide-react'
import type { Project } from '../../types/project.types'
import { resolveProjectIcon } from '../../constants/project.constants'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import * as ipc from '../../services/ipc.bridge'
import { GeneralTab } from './tabs/GeneralTab'
import { GitHubTab } from './tabs/GitHubTab'
import { IssuesTab } from './tabs/IssuesTab'
import { SessionsTab } from './tabs/SessionsTab'

// ─── Tab IDs ──────────────────────────────────────────────────────────────────

type TabId = 'general' | 'github' | 'issues' | 'sessions' | 'validation'

const VALID_TABS: TabId[] = ['general', 'github', 'issues', 'sessions', 'validation']

function resolveTab(t: string | undefined): TabId {
    return (VALID_TABS as string[]).includes(t ?? '') ? (t as TabId) : 'general'
}

// ─── Coming Soon placeholder ──────────────────────────────────────────────────

/**
 * Placeholder rendered for the Validation tab until Feature 5 implements it.
 */
function ComingSoon(): React.JSX.Element {
    const { t } = useTranslation()
    return (
        <div className="p-6">
            <EmptyState
                icon={<ClockIcon size={20} />}
                title={t('projects.comingSoon')}
                subtitle={t('projects.comingSoonHint')}
            />
        </div>
    )
}

// ─── Component ────────────────────────────────────────────────────────────────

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

    // ── Data fetching ─────────────────────────────────────────────────────────

    useEffect(() => {
        if (!id) {
            setNotFound(true)
            setLoading(false)
            return
        }

        const fetchProject = async (): Promise<void> => {
            setLoading(true)
            try {
                const result = await ipc.getProjectById(id)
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

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleBack = (): void => {
        navigate(ROUTES.PROJECTS)
    }

    /** Updates local project state after a successful edit or archive. */
    const handleProjectUpdate = (updated: Project): void => {
        setProject(updated)
    }

    // ── Loading state ─────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div
                className="flex h-full items-center justify-center bg-evergreen-bg"
                aria-label={t('common.loading')}
                data-testid="project-detail-loading"
            >
                <Spinner size="md" />
            </div>
        )
    }

    // ── 404 state ─────────────────────────────────────────────────────────────

    if (notFound || !project) {
        return (
            <div
                className="flex h-full flex-col bg-evergreen-bg"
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
    ]

    const Icon = resolveProjectIcon(project.icon)

    // ── Full detail view ──────────────────────────────────────────────────────

    return (
        <div className="flex h-full flex-col overflow-hidden bg-evergreen-bg">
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
                        <span className="truncate font-sans text-sm font-semibold text-evergreen-text">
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
                                    ? 'bg-evergreen-accent/30 text-evergreen-accent-bright'
                                    : 'text-evergreen-muted hover:text-evergreen-text',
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
                {activeTab === 'validation' && <ComingSoon />}
            </div>
        </div>
    )
}
