/**
 * @file sessions.ipc.ts
 * @description IPC handlers for work sessions, checklist items, session notes,
 * checklist templates, and analytics metrics CRUD operations.
 */

import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { SessionStatus } from '../../src/types/session.types'
import { getCurrentLogin } from './session-token'
import {
    createSession,
    updateSession,
    getAllSessions,
    getSessionsByRepo,
    getActiveSession,
    getSessionsByProject,
} from '../db/queries/sessions.queries'
import {
    addChecklistItem,
    toggleChecklistItem,
    deleteChecklistItem,
    getChecklistBySession,
    createTemplate,
    addTemplateItem,
    getTemplates,
    getTemplateItems,
    deleteTemplate,
} from '../db/queries/checklist.queries'
import { upsertNote, getNoteBySession } from '../db/queries/notes.queries'
import {
    getWeeklyTimeByDay,
    getTimeByRepo,
    getChecklistCompletionRate,
    getTotalTime,
    getTodayTime,
    getActiveReposCount,
} from '../db/queries/metrics.queries'

interface CreateSessionInput {
    repo_name: string
    issue_id: number
    issue_title: string
    projectId?: string
}

interface UpdateSessionInput {
    ended_at?: string
    duration_ms?: number
    status?: SessionStatus
    result_note?: string
}

/**
 * Wraps an IPC handler function in try/catch, returning IpcResponse<T>.
 */
async function safeHandle<T>(fn: () => T | Promise<T>): Promise<IpcResponse<T>> {
    try {
        return { success: true, data: await fn() }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        }
    }
}

/**
 * Registers all session, checklist, notes, templates, and metrics IPC handlers.
 */
export function registerSessionHandlers(): void {
    // ─── Work Sessions ─────────────────────────────────────────────────────────
    ipcMain.handle(IPC_CHANNELS.SESSIONS_CREATE, (_, input: CreateSessionInput) => {
        if (!input?.repo_name || typeof input.repo_name !== 'string') {
            return { success: false, error: 'Invalid input: repo_name must be a non-empty string' }
        }
        if (typeof input.issue_id !== 'number') {
            return { success: false, error: 'Invalid input: issue_id must be a number' }
        }
        return safeHandle(() =>
            createSession({
                ...input,
                github_login: getCurrentLogin() ?? '',
                projectId: typeof input.projectId === 'string' && input.projectId.length > 0
                    ? input.projectId
                    : undefined,
            })
        )
    })

    ipcMain.handle(IPC_CHANNELS.SESSIONS_UPDATE, (_, id: string, input: UpdateSessionInput) =>
        safeHandle(() => updateSession(id, input))
    )

    ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_ALL, () =>
        safeHandle(() => getAllSessions(getCurrentLogin() ?? undefined))
    )

    ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_BY_REPO, (_, repoName: string) =>
        safeHandle(() => getSessionsByRepo(repoName))
    )

    ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_ACTIVE, () =>
        safeHandle(() => getActiveSession(getCurrentLogin() ?? undefined))
    )

    ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_BY_PROJECT, (_, projectId: string) => {
        if (!projectId || typeof projectId !== 'string') {
            return { success: false, error: 'Invalid input: projectId must be a non-empty string' }
        }
        return safeHandle(() => getSessionsByProject(projectId))
    })

    // ─── Checklist Items ────────────────────────────────────────────────────────
    ipcMain.handle(IPC_CHANNELS.CHECKLIST_GET, (_, sessionId: string) =>
        safeHandle(() => getChecklistBySession(sessionId))
    )

    ipcMain.handle(IPC_CHANNELS.CHECKLIST_ADD, (_, sessionId: string, text: string) =>
        safeHandle(() => addChecklistItem(sessionId, text))
    )

    ipcMain.handle(IPC_CHANNELS.CHECKLIST_TOGGLE, (_, id: string, checked: 0 | 1) =>
        safeHandle(() => toggleChecklistItem(id, checked))
    )

    ipcMain.handle(IPC_CHANNELS.CHECKLIST_DELETE, (_, id: string) =>
        safeHandle(() => deleteChecklistItem(id))
    )

    // ─── Checklist Templates ────────────────────────────────────────────────────
    ipcMain.handle(IPC_CHANNELS.TEMPLATES_GET, () => safeHandle(() => getTemplates()))

    ipcMain.handle(IPC_CHANNELS.TEMPLATES_CREATE, (_, name: string) =>
        safeHandle(() => createTemplate(name))
    )

    ipcMain.handle(IPC_CHANNELS.TEMPLATES_GET_ITEMS, (_, templateId: string) =>
        safeHandle(() => getTemplateItems(templateId))
    )

    ipcMain.handle(IPC_CHANNELS.TEMPLATES_DELETE, (_, id: string) =>
        safeHandle(() => deleteTemplate(id))
    )

    ipcMain.handle(
        IPC_CHANNELS.TEMPLATES_ADD_ITEM,
        (_, templateId: string, text: string, position: number) =>
            safeHandle(() => addTemplateItem(templateId, text, position))
    )

    // ─── Session Notes ──────────────────────────────────────────────────────────
    ipcMain.handle(IPC_CHANNELS.NOTES_GET, (_, sessionId: string) =>
        safeHandle(() => getNoteBySession(sessionId))
    )

    ipcMain.handle(IPC_CHANNELS.NOTES_UPSERT, (_, sessionId: string, content: string) =>
        safeHandle(() => upsertNote(sessionId, content))
    )

    // ─── Metrics ────────────────────────────────────────────────────────────────
    ipcMain.handle(IPC_CHANNELS.METRICS_GET_ALL, () =>
        safeHandle(() => ({
            weeklyByDay: getWeeklyTimeByDay(),
            byRepo: getTimeByRepo(),
            completionRate: getChecklistCompletionRate(),
            totalTime: getTotalTime(),
            todayTime: getTodayTime(),
            activeReposCount: getActiveReposCount(),
        }))
    )
}
