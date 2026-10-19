/**
 * project-notes.ipc.ts
 *
 * IPC handlers for project notes CRUD operations.
 * Notes belong to a project, can carry a workflow status (pending / in_progress /
 * completed / cancelled) and an optional checklist to track progress.
 */

import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { ProjectNote, CreateNoteInput, UpdateNoteInput } from '../../src/types/project.types'
import { safeHandle } from './ipc.utils'
import {
    getProjectNotes,
    createProjectNote,
    updateProjectNote,
    deleteProjectNote,
} from '../db/queries/project-notes.queries'

async function handleListProjectNotes(
    _event: Electron.IpcMainInvokeEvent,
    projectId: string
): Promise<IpcResponse<ProjectNote[]>> {
    if (!projectId?.trim()) return { success: false, error: 'Project ID required' }
    return safeHandle(() => getProjectNotes(projectId))
}

async function handleCreateProjectNote(
    _event: Electron.IpcMainInvokeEvent,
    projectId: string,
    input: CreateNoteInput
): Promise<IpcResponse<ProjectNote>> {
    if (!projectId?.trim()) return { success: false, error: 'Project ID required' }
    if (!input?.title?.trim() && !input?.content?.trim() && !(input.checklist && input.checklist.length > 0)) {
        return { success: false, error: 'Note must have a title, content or checklist items' }
    }
    return safeHandle(() => createProjectNote(projectId, input))
}

async function handleUpdateProjectNote(
    _event: Electron.IpcMainInvokeEvent,
    id: string,
    input: UpdateNoteInput
): Promise<IpcResponse<ProjectNote | null>> {
    if (!id?.trim()) return { success: false, error: 'Note ID required' }
    return safeHandle(() => updateProjectNote(id, input))
}

async function handleDeleteProjectNote(
    _event: Electron.IpcMainInvokeEvent,
    id: string
): Promise<IpcResponse<void>> {
    if (!id?.trim()) return { success: false, error: 'Note ID required' }
    return safeHandle(() => deleteProjectNote(id))
}

export function registerProjectNotesHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.PROJECT_NOTES_LIST, handleListProjectNotes)
    ipcMain.handle(IPC_CHANNELS.PROJECT_NOTES_CREATE, handleCreateProjectNote)
    ipcMain.handle(IPC_CHANNELS.PROJECT_NOTES_UPDATE, handleUpdateProjectNote)
    ipcMain.handle(IPC_CHANNELS.PROJECT_NOTES_DELETE, handleDeleteProjectNote)
}