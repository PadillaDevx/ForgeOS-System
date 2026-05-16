/**
 * projects.ipc.ts
 *
 * Handlers IPC para la gestión de proyectos.
 * Los proyectos se almacenan en la tabla SQLite `projects` a través de projects.queries.ts.
 */

import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { Project, ProjectStatus, ProjectWithProgress, CreateProjectInput } from '../../src/types/project.types'
import { safeHandle } from './ipc.utils'

/** All valid project lifecycle statuses used for input validation. */
const VALID_STATUSES: readonly ProjectStatus[] = ['active', 'paused', 'completed', 'archived']
import {
    listProjectsWithProgress,
    getProjectById,
    createProject,
    updateProject,
    archiveProject,
    deleteProject,
} from '../db/queries/projects.queries'
import {
    getProjectTimeInvested,
    getValidationProgressByDay,
    getUnstableModules,
} from '../db/queries/project-metrics.queries'
import type { ProjectMetrics } from '../../src/types/project.types'

/**
 * Lista todos los proyectos enriquecidos con contadores de progreso de validación.
 */
async function handleListProjects(): Promise<IpcResponse<ProjectWithProgress[]>> {
    return safeHandle(() => listProjectsWithProgress())
}

/**
 * Devuelve un proyecto único por ID.
 */
async function handleGetProjectById(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): Promise<IpcResponse<Project | null>> {
    return safeHandle(() => getProjectById(id))
}

/**
 * Crea un nuevo proyecto a partir del input proporcionado.
 * Valida el nombre (no vacío, ≤200 chars), la pertenencia al status y la forma de tags
 * antes de delegar a la capa de queries.
 */
async function handleCreateProject(
    _event: Electron.IpcMainInvokeEvent,
    input: CreateProjectInput
): Promise<IpcResponse<Project>> {
    if (!input || typeof input.name !== 'string' || input.name.trim().length === 0) {
        return { success: false, error: 'Project name is required' }
    }
    if (input.name.trim().length > 200) {
        return { success: false, error: 'Project name must be 200 characters or less' }
    }
    if (input.status !== undefined && !VALID_STATUSES.includes(input.status)) {
        return { success: false, error: `Invalid project status: ${String(input.status)}` }
    }
    if (input.tags !== undefined && !Array.isArray(input.tags)) {
        return { success: false, error: 'Tags must be an array of strings' }
    }

    return safeHandle(() => createProject(input))
}

/**
 * Actualiza parcialmente un proyecto existente.
 * Valida cualquier nombre proporcionado (no vacío, ≤200 chars), pertenencia al status,
 * y forma de tags antes de delegar a la capa de queries.
 */
async function handleUpdateProject(
    _event: Electron.IpcMainInvokeEvent,
    id: string,
    patch: Partial<Omit<Project, 'id' | 'createdAt'>>
): Promise<IpcResponse<Project | null>> {
    if (typeof id !== 'string' || id.trim().length === 0) {
        return { success: false, error: 'Project ID is required' }
    }
    if (patch.name !== undefined) {
        if (typeof patch.name !== 'string' || patch.name.trim().length === 0) {
            return { success: false, error: 'Project name cannot be empty' }
        }
        if (patch.name.trim().length > 200) {
            return { success: false, error: 'Project name must be 200 characters or less' }
        }
    }
    if (patch.status !== undefined && !VALID_STATUSES.includes(patch.status)) {
        return { success: false, error: `Invalid project status: ${String(patch.status)}` }
    }
    if (patch.tags !== undefined && !Array.isArray(patch.tags)) {
        return { success: false, error: 'Tags must be an array of strings' }
    }

    return safeHandle(() => updateProject(id, patch))
}

/**
 * Archiva un proyecto estableciendo su status a 'archived'.
 */
async function handleArchiveProject(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): Promise<IpcResponse<Project | null>> {
    return safeHandle(() => archiveProject(id))
}

/**
 * Elimina permanentemente un proyecto por ID.
 * Devuelve `data: true` si la fila fue eliminada, `data: false` si no existía.
 */
async function handleDeleteProject(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): Promise<IpcResponse<boolean>> {
    return safeHandle(() => deleteProject(id))
}

/**
 * Devuelve métricas agregadas de un único proyecto: tiempo total invertido,
 * actividad de validación por día (últimos 30 días) y fases más inestables.
 */
async function handleGetProjectMetrics(
    _event: Electron.IpcMainInvokeEvent,
    projectId: string
): Promise<IpcResponse<ProjectMetrics>> {
    if (!projectId?.trim()) {
        return { success: false, error: 'Project ID required' }
    }
    return safeHandle(() => {
        const timeData = getProjectTimeInvested(projectId)
        const dailyProgress = getValidationProgressByDay(projectId)
        const unstableModules = getUnstableModules(projectId)
        return {
            totalMs: timeData.totalMs,
            sessionCount: timeData.sessionCount,
            dailyProgress,
            unstableModules,
        }
    })
}

/** Registers all project-related IPC handlers with the Electron main process. */
export function registerProjectsHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.PROJECTS_LIST, () => handleListProjects())
    ipcMain.handle(IPC_CHANNELS.PROJECTS_GET_BY_ID, handleGetProjectById)
    ipcMain.handle(IPC_CHANNELS.PROJECTS_CREATE, handleCreateProject)
    ipcMain.handle(IPC_CHANNELS.PROJECTS_UPDATE, handleUpdateProject)
    ipcMain.handle(IPC_CHANNELS.PROJECTS_ARCHIVE, handleArchiveProject)
    ipcMain.handle(IPC_CHANNELS.PROJECTS_DELETE, handleDeleteProject)
    ipcMain.handle(IPC_CHANNELS.PROJECTS_GET_METRICS, handleGetProjectMetrics)
}

