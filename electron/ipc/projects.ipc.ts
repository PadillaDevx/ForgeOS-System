/**
 * @file projects.ipc.ts
 * @description IPC handlers for project management.
 * Projects are stored in a JSON file in the user data directory.
 */

import { ipcMain, app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { Project, CreateProjectInput } from '../../src/types/project.types'

function getProjectsFilePath(): string {
    return path.join(app.getPath('userData'), 'projects.json')
}

function readProjects(): Project[] {
    const filePath = getProjectsFilePath()
    if (!fs.existsSync(filePath)) {
        return []
    }
    try {
        const raw = fs.readFileSync(filePath, 'utf-8')
        const parsed = JSON.parse(raw) as { projects?: Project[] }
        return Array.isArray(parsed.projects) ? parsed.projects : []
    } catch {
        return []
    }
}

function writeProjects(projects: Project[]): void {
    const filePath = getProjectsFilePath()
    fs.writeFileSync(filePath, JSON.stringify({ projects }, null, 2), 'utf-8')
}

function handleListProjects(): IpcResponse<Project[]> {
    try {
        const projects = readProjects()
        return { success: true, data: projects }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error listing projects',
        }
    }
}

function handleCreateProject(_event: Electron.IpcMainInvokeEvent, input: CreateProjectInput): IpcResponse<Project> {
    try {
        const projects = readProjects()
        const newProject: Project = {
            id: crypto.randomUUID(),
            name: input.name,
            description: input.description,
            type: input.type,
            repoFullName: input.repoFullName,
            repoHtmlUrl: input.repoHtmlUrl,
            createdAt: new Date().toISOString(),
        }
        projects.push(newProject)
        writeProjects(projects)
        return { success: true, data: newProject }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error creating project',
        }
    }
}

function handleDeleteProject(_event: Electron.IpcMainInvokeEvent, id: string): IpcResponse<void> {
    try {
        const projects = readProjects()
        const filtered = projects.filter((p) => p.id !== id)
        writeProjects(filtered)
        return { success: true, data: undefined }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error deleting project',
        }
    }
}

export function registerProjectsHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.PROJECTS_LIST, () => handleListProjects())
    ipcMain.handle(IPC_CHANNELS.PROJECTS_CREATE, handleCreateProject)
    ipcMain.handle(IPC_CHANNELS.PROJECTS_DELETE, handleDeleteProject)
}
