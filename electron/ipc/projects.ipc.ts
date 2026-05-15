/**
 * @file projects.ipc.ts
 * @description IPC handlers for project management.
 * Projects are stored in the SQLite `projects` table via projects.queries.ts.
 */

import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { Project, ProjectStatus, ProjectWithProgress, CreateProjectInput } from '../../src/types/project.types'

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
 * Lists all projects enriched with validation progress counters.
 */
function handleListProjects(): IpcResponse<ProjectWithProgress[]> {
    try {
        const projects = listProjectsWithProgress()
        return { success: true, data: projects }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error listing projects',
        }
    }
}

/**
 * Returns a single project by ID.
 */
function handleGetProjectById(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): IpcResponse<Project | null> {
    try {
        const project = getProjectById(id)
        return { success: true, data: project }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error fetching project',
        }
    }
}

/**
 * Creates a new project from the provided input.
 * Validates name (non-empty, ≤200 chars), status membership, and tags shape
 * before delegating to the query layer.
 */
function handleCreateProject(
    _event: Electron.IpcMainInvokeEvent,
    input: CreateProjectInput
): IpcResponse<Project> {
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

    try {
        const project = createProject(input)
        return { success: true, data: project }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error creating project',
        }
    }
}

/**
 * Partially updates an existing project.
 * Validates any provided name (non-empty, ≤200 chars), status membership,
 * and tags shape before delegating to the query layer.
 */
function handleUpdateProject(
    _event: Electron.IpcMainInvokeEvent,
    id: string,
    patch: Partial<Omit<Project, 'id' | 'createdAt'>>
): IpcResponse<Project | null> {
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

    try {
        const project = updateProject(id, patch)
        return { success: true, data: project }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error updating project',
        }
    }
}

/**
 * Archives a project by setting its status to 'archived'.
 */
function handleArchiveProject(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): IpcResponse<Project | null> {
    try {
        const project = archiveProject(id)
        return { success: true, data: project }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error archiving project',
        }
    }
}

/**
 * Permanently deletes a project by ID.
 * Returns `data: true` if the row was deleted, `data: false` if it did not exist.
 */
function handleDeleteProject(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): IpcResponse<boolean> {
    try {
        const deleted = deleteProject(id)
        return { success: true, data: deleted }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error deleting project',
        }
    }
}

/**
 * Returns aggregated metrics for a single project: total time invested,
 * per-day validation activity (last 30 days), and top unstable phases.
 */
function handleGetProjectMetrics(
    _event: Electron.IpcMainInvokeEvent,
    projectId: string
): IpcResponse<ProjectMetrics> {
    if (!projectId?.trim()) {
        return { success: false, error: 'Project ID required' }
    }
    try {
        const timeData = getProjectTimeInvested(projectId)
        const dailyProgress = getValidationProgressByDay(projectId)
        const unstableModules = getUnstableModules(projectId)
        return {
            success: true,
            data: {
                totalMs: timeData.totalMs,
                sessionCount: timeData.sessionCount,
                dailyProgress,
                unstableModules,
            },
        }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error fetching project metrics',
        }
    }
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

