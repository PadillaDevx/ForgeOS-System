/**
 * useProjectsList.ts
 *
 * Hook que gestiona la lista de proyectos locales: carga, creación,
 * eliminación, filtros y estado de la UI.
 */

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import * as projectsService from '../../services/projects.service'
import { DEFAULT_PROJECT_COLOR, DEFAULT_PROJECT_ICON } from '../../constants/project.constants'
import type { ProjectWithProgress, CreateProjectInput, ProjectStatus } from '../../types/project.types'

type FilterTab = 'all' | ProjectStatus
type ViewMode = 'grid' | 'list'
type PageTab = 'local' | 'github'

/**
 * Estado, cómputos y acciones para la página de lista de proyectos.
 */
export function useProjectsList() {
    const { t, language } = useTranslation()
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

    const loadProjects = useCallback(async (): Promise<void> => {
        setLoading(true)
        setError(null)
        try {
            const result = await projectsService.listProjects()
            if (result.success && result.data) setProjects(result.data)
            else setError(t('projects.errorLoad'))
        } catch {
            setError(t('projects.errorLoad'))
        } finally {
            setLoading(false)
        }
    }, [language])

    useEffect(() => { void loadProjects() }, [loadProjects])

    const handleCreate = async (input: CreateProjectInput): Promise<void> => {
        setCreating(true)
        setError(null)
        try {
            const result = await projectsService.createProject(input)
            if (result.success) { setShowCreateModal(false); void loadProjects() }
            else setError(t('projects.errorCreate'))
        } catch {
            setError(t('projects.errorCreate'))
        } finally {
            setCreating(false)
        }
    }

    const handleDelete = (id: string): void => { setConfirmDeleteId(id) }

    const handleDeleteConfirm = async (): Promise<void> => {
        if (!confirmDeleteId) return
        setError(null)
        try {
            const result = await projectsService.deleteProject(confirmDeleteId)
            if (result.success) setProjects((prev) => prev.filter((p) => p.id !== confirmDeleteId))
            else setError(t('projects.errorDelete'))
        } catch {
            setError(t('projects.errorDelete'))
        } finally {
            setConfirmDeleteId(null)
        }
    }

    /** Lista de proyectos filtrada según el filtro activo. */
    const filteredProjects = activeFilter === 'all' ? projects : projects.filter((p) => p.status === activeFilter)

    /** Pestañas de filtro con etiqueta y contador. */
    const filterTabs: { key: FilterTab; label: string; count: number }[] = [
        { key: 'all', label: t('projects.filter.all'), count: projects.length },
        { key: 'active', label: t('projects.status.active'), count: projects.filter((p) => p.status === 'active').length },
        { key: 'paused', label: t('projects.status.paused'), count: projects.filter((p) => p.status === 'paused').length },
        { key: 'completed', label: t('projects.status.completed'), count: projects.filter((p) => p.status === 'completed').length },
        { key: 'archived', label: t('projects.status.archived'), count: projects.filter((p) => p.status === 'archived').length },
    ]

    return {
        projects, loading, creating,
        showCreateModal, setShowCreateModal,
        activeFilter, setActiveFilter,
        error, setError,
        confirmDeleteId, setConfirmDeleteId,
        viewMode, setViewMode,
        showImportModal, setShowImportModal,
        pageTab, setPageTab,
        filteredProjects, filterTabs,
        handleCreate, handleDelete, handleDeleteConfirm,
        DEFAULT_PROJECT_COLOR, DEFAULT_PROJECT_ICON,
    }
}
