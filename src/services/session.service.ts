/**
 * @file session.service.ts
 * @description Service layer for work session lifecycle operations.
 * Orchestrates IPC calls for creating, updating, and managing sessions.
 */

import * as ipc from './ipc.bridge'
import type { IpcResponse } from '../types/ipc.types'
import type { WorkSession, ChecklistItem, SessionNote, SessionIssueRef } from '../types/session.types'

/**
 * Creates a new work session for a GitHub issue, optionally linked to a project.
 */
export async function startSession(data: {
    repo_name: string
    issue_id: number
    issue_title: string
    projectId?: string
    issues?: SessionIssueRef[]
}): Promise<IpcResponse<WorkSession>> {
    return ipc.createSession(data)
}

/**
 * Pauses an active session, saving the current elapsed time.
 */
export async function pauseSession(
    sessionId: string,
    durationMs: number
): Promise<IpcResponse<WorkSession>> {
    return ipc.updateSession(sessionId, {
        status: 'pausada',
        duration_ms: durationMs,
    })
}

/**
 * Resumes a paused session.
 */
export async function resumeSession(sessionId: string): Promise<IpcResponse<WorkSession>> {
    return ipc.updateSession(sessionId, { status: 'activa' })
}

/**
 * Ends a session with a final duration and optional note.
 */
export async function endSession(
    sessionId: string,
    durationMs: number,
    resultNote?: string
): Promise<IpcResponse<WorkSession>> {
    return ipc.updateSession(sessionId, {
        status: 'finalizada',
        duration_ms: durationMs,
        ended_at: new Date().toISOString(),
        result_note: resultNote,
    })
}

/**
 * Cancels an active/paused session (marks as cancelada).
 */
export async function cancelSession(sessionId: string): Promise<IpcResponse<WorkSession>> {
    return ipc.updateSession(sessionId, { status: 'cancelada' })
}

/**
 * Fetches the active session (if any).
 */
export async function loadActiveSession(): Promise<IpcResponse<WorkSession | null>> {
    return ipc.getActiveSession()
}

/**
 * Fetches the checklist for a session.
 */
export async function loadChecklist(sessionId: string): Promise<IpcResponse<ChecklistItem[]>> {
    return ipc.getChecklist(sessionId) as Promise<IpcResponse<ChecklistItem[]>>
}

/**
 * Adds a new checklist item to the session.
 */
export async function addItem(
    sessionId: string,
    text: string
): Promise<IpcResponse<ChecklistItem>> {
    return ipc.addChecklistItem(sessionId, text) as Promise<IpcResponse<ChecklistItem>>
}

/**
 * Toggles a checklist item's completed state.
 */
export async function toggleItem(
    id: string,
    checked: 0 | 1
): Promise<IpcResponse<ChecklistItem>> {
    return ipc.toggleChecklistItem(id, checked) as Promise<IpcResponse<ChecklistItem>>
}

/**
 * Deletes a checklist item.
 */
export async function deleteItem(id: string): Promise<IpcResponse<void>> {
    return ipc.deleteChecklistItem(id) as Promise<IpcResponse<void>>
}

/**
 * Loads the session note.
 */
export async function loadNote(sessionId: string): Promise<IpcResponse<SessionNote | null>> {
    return ipc.getNote(sessionId) as Promise<IpcResponse<SessionNote | null>>
}

/**
 * Saves or updates the session note.
 */
export async function saveNote(
    sessionId: string,
    content: string
): Promise<IpcResponse<SessionNote>> {
    return ipc.upsertNote(sessionId, content) as Promise<IpcResponse<SessionNote>>
}

/**
 * Fetches checklist templates.
 */
export async function loadTemplates() {
    return ipc.getTemplates()
}

/**
 * Applies a template to a session by adding all its items.
 */
export async function applyTemplate(
    sessionId: string,
    templateId: string
): Promise<ChecklistItem[]> {
    const itemsResult = await ipc.getTemplateItems(templateId)
    const response = itemsResult as IpcResponse<Array<{ text: string }>>

    if (!response.success || !response.data) return []

    const created: ChecklistItem[] = []
    for (const templateItem of response.data) {
        const result = await addItem(sessionId, templateItem.text)
        if (result.success && result.data) {
            created.push(result.data)
        }
    }
    return created
}
