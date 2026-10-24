/**
 * @file preload.ts
 * @description Electron preload script. Exposes a typed electronAPI object to the renderer
 * via contextBridge. This is the only bridge between main and renderer processes.
 * All methods invoke IPC channels defined in src/constants/ipc.constants.ts.
 */

import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../src/constants/ipc.constants'
import type { ValidationStatus, ValidationCriticality } from '../src/types/validation.types'
import type { ClaudeUsage } from '../src/services/ai/ai-types'
/**
 * Typed interface for all methods exposed to the renderer process.
 * Must stay in sync with the IPC handlers registered in the main process.
 */
export interface ElectronAPI {
    // Authentication
    startDeviceFlow: () => Promise<unknown>
    pollDeviceFlow: (deviceCode: string) => Promise<unknown>
    saveToken: (token: string, login: string) => Promise<unknown>
    loadToken: () => Promise<unknown>
    logout: () => Promise<unknown>
    listProfiles: () => Promise<unknown>
    switchProfile: (login: string) => Promise<unknown>
    deleteProfile: (login: string) => Promise<unknown>

    // Work Sessions
    createSession: (data: { repo_name: string; issue_id: number; issue_title: string; projectId?: string }) => Promise<unknown>
    updateSession: (id: string, data: Record<string, unknown>) => Promise<unknown>
    getAllSessions: () => Promise<unknown>
    getSessionsByRepo: (repoName: string) => Promise<unknown>
    getActiveSession: () => Promise<unknown>
    getSessionsByProject: (projectId: string) => Promise<unknown>
    deleteSession: (id: string) => Promise<unknown>
    clearAllSessions: () => Promise<unknown>

    // Checklist Items
    getChecklist: (sessionId: string) => Promise<unknown>
    addChecklistItem: (sessionId: string, text: string) => Promise<unknown>
    toggleChecklistItem: (id: string, checked: 0 | 1) => Promise<unknown>
    deleteChecklistItem: (id: string) => Promise<unknown>

    // Checklist Templates
    getTemplates: () => Promise<unknown>
    createTemplate: (name: string) => Promise<unknown>
    getTemplateItems: (templateId: string) => Promise<unknown>
    deleteTemplate: (id: string) => Promise<unknown>
    addTemplateItem: (templateId: string, text: string, position: number) => Promise<unknown>

    // Session Notes
    getNote: (sessionId: string) => Promise<unknown>
    upsertNote: (sessionId: string, content: string) => Promise<unknown>

    // GitHub API
    getRepos: () => Promise<unknown>
    getIssues: (owner: string, repo: string) => Promise<unknown>
    getGitHubUser: () => Promise<unknown>
    getGitHubNotifications: () => Promise<unknown>
    markAllGitHubNotificationsRead: () => Promise<unknown>
    getGitHubProjects: () => Promise<unknown>
    createGitHubProject: (title: string, description?: string) => Promise<unknown>
    closeGitHubProject: (projectId: string) => Promise<unknown>
    reopenGitHubProject: (projectId: string) => Promise<unknown>
    getGitHubProjectItems: (projectId: string) => Promise<unknown>
    updateGitHubProjectItemStatus: (projectId: string, itemId: string, fieldId: string, optionId: string | null) => Promise<unknown>

    // Metrics
    getAllMetrics: () => Promise<unknown>

    // Projects
    listProjects: () => Promise<unknown>
    getProjectById: (id: string) => Promise<unknown>
    createProject: (input: unknown) => Promise<unknown>
    updateProject: (id: string, patch: Record<string, unknown>) => Promise<unknown>
    archiveProject: (id: string) => Promise<unknown>
    deleteProject: (id: string) => Promise<unknown>
    getProjectMetrics: (projectId: string) => Promise<unknown>

    // Shell utilities
    openExternal: (url: string) => Promise<unknown>

    // Validation
    validationGetPhases: (projectId: string) => Promise<unknown>
    validationGetPhaseItems: (phaseId: string) => Promise<unknown>
    validationCreatePhase: (projectId: string, name: string, description?: string) => Promise<unknown>
    validationUpdatePhase: (id: string, patch: { name?: string; description?: string }) => Promise<unknown>
    validationDeletePhase: (id: string) => Promise<unknown>
    validationReorderPhases: (projectId: string, orderedIds: string[]) => Promise<unknown>
    validationCreateItem: (projectId: string, text: string, criticality: ValidationCriticality | undefined, phaseId: string) => Promise<unknown>
    validationUpdateItemStatus: (id: string, status: ValidationStatus, notes?: string) => Promise<unknown>
    validationUpdateItem: (id: string, patch: { text?: string; criticality?: ValidationCriticality }) => Promise<unknown>
    validationRemoveItemFromPhase: (itemId: string, phaseId: string) => Promise<unknown>
    validationDeleteItem: (id: string) => Promise<unknown>
    validationGetSummary: (projectId: string) => Promise<unknown>
    validationImportJson: (payload: { projectId: string; phases: unknown[]; mode: 'append' | 'replace' }) => Promise<unknown>

    // Validation Templates
    validationTemplatesList: () => Promise<unknown>
    validationTemplatesGet: (templateId: string) => Promise<unknown>
    validationTemplatesCreate: (name: string, description?: string) => Promise<unknown>
    validationTemplatesDelete: (templateId: string) => Promise<unknown>
    validationTemplatesSaveFromProject: (projectId: string, name: string, description?: string) => Promise<unknown>
    validationTemplatesApply: (projectId: string, templateId: string, mode: 'append' | 'replace') => Promise<unknown>

    // Project Notes
    projectNotesList: (projectId: string) => Promise<unknown>
    projectNotesCreate: (projectId: string, input: unknown) => Promise<unknown>
    projectNotesUpdate: (id: string, input: unknown) => Promise<unknown>
    projectNotesDelete: (id: string) => Promise<unknown>

    // Project History
    getProjectMonthlyHistory: (projectId: string) => Promise<unknown>
    getProjectDailyForMonth: (projectId: string, ym: string) => Promise<unknown>

    // AI Command Center
    getAIProviders: () => Promise<unknown>
    getAIUsage: (id: string, login: string) => Promise<unknown>
    getAIKey: (providerId: string, login: string) => Promise<unknown>
    saveAIKey: (providerId: string, apiKey: string, login: string) => Promise<unknown>
    deleteAIKey: (providerId: string, login: string) => Promise<unknown>
    loadAllAIKeys: (login: string) => Promise<unknown>
    saveProviderConfig: (providerId: string, config: { monthlyBudgetUsd?: number }, login: string) => Promise<unknown>
    loadProviderConfig: (login: string) => Promise<unknown>
    getClaudeUsage: () => Promise<unknown>
    /** Suscribe a cambios del uso de Claude. Devuelve un unsubscribe. */
    onClaudeUsageChanged: (callback: (usage: ClaudeUsage) => void) => () => void
    claudeChat: (request: {
        model: string
        max_tokens: number
        system: string
        messages: { role: 'user' | 'assistant'; content: string }[]
    }, login: string) => Promise<unknown>

    // File handler (text file upload for AI context)
    fileReadText: (filePath: string) => Promise<{ success: boolean; content?: string; name?: string; size?: number; error?: string }>
    fileOpenDialog: () => Promise<{ canceled: boolean; filePaths: string[] }>

    // Auto-updater
    updaterCheck: () => Promise<unknown>
    updaterQuitAndInstall: () => Promise<unknown>
    /** Suscribe a eventos del updater. Devuelve un unsubscribe. */
    onUpdaterEvent: (callback: (event: unknown) => void) => () => void

    // App metadata
    getAppVersion: () => Promise<string>
}

const api: ElectronAPI = {
    // Authentication
    startDeviceFlow: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_START_DEVICE_FLOW),
    pollDeviceFlow: (deviceCode) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_POLL_DEVICE_FLOW, deviceCode),
    saveToken: (token, login) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SAVE_TOKEN, token, login),
    loadToken: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOAD_TOKEN),
    logout: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGOUT),
    listProfiles: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LIST_PROFILES),
    switchProfile: (login) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SWITCH_PROFILE, login),
    deleteProfile: (login) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_DELETE_PROFILE, login),

    // Work Sessions
    createSession: (data) => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_CREATE, data),
    updateSession: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_UPDATE, id, data),
    getAllSessions: () => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_ALL),
    getSessionsByRepo: (repoName) => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_BY_REPO, repoName),
    getActiveSession: () => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_ACTIVE),
    getSessionsByProject: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_BY_PROJECT, projectId),
    deleteSession: (id) => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_DELETE, id),
    clearAllSessions: () => ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_CLEAR_ALL),

    // Checklist Items
    getChecklist: (sessionId) => ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_GET, sessionId),
    addChecklistItem: (sessionId, text) => ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_ADD, sessionId, text),
    toggleChecklistItem: (id, checked) => ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_TOGGLE, id, checked),
    deleteChecklistItem: (id) => ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_DELETE, id),

    // Checklist Templates
    getTemplates: () => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_GET),
    createTemplate: (name) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_CREATE, name),
    getTemplateItems: (templateId) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_GET_ITEMS, templateId),
    deleteTemplate: (id) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_DELETE, id),
    addTemplateItem: (templateId, text, position) =>
        ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_ADD_ITEM, templateId, text, position),

    // Session Notes
    getNote: (sessionId) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_GET, sessionId),
    upsertNote: (sessionId, content) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_UPSERT, sessionId, content),

    // GitHub API
    getRepos: () => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_REPOS),
    getIssues: (owner, repo) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_ISSUES, owner, repo),
    getGitHubUser: () => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_USER),
    getGitHubNotifications: () => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_NOTIFICATIONS),
    markAllGitHubNotificationsRead: () => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_MARK_ALL_NOTIFICATIONS_READ),
    getGitHubProjects: () => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_PROJECTS),
    createGitHubProject: (title: string, description?: string) =>
        ipcRenderer.invoke(IPC_CHANNELS.GITHUB_CREATE_PROJECT, title, description),
    closeGitHubProject: (projectId: string) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_CLOSE_PROJECT, projectId),
    reopenGitHubProject: (projectId: string) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_REOPEN_PROJECT, projectId),
    getGitHubProjectItems: (projectId: string) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_PROJECT_ITEMS, projectId),
    updateGitHubProjectItemStatus: (projectId, itemId, fieldId, optionId) =>
        ipcRenderer.invoke(IPC_CHANNELS.GITHUB_UPDATE_PROJECT_ITEM_STATUS, projectId, itemId, fieldId, optionId),

    // Metrics
    getAllMetrics: () => ipcRenderer.invoke(IPC_CHANNELS.METRICS_GET_ALL),

    // Projects
    listProjects: () => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_LIST),
    getProjectById: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_BY_ID, id),
    createProject: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_CREATE, input),
    updateProject: (id, patch) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_UPDATE, id, patch),
    archiveProject: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_ARCHIVE, id),
    deleteProject: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_DELETE, id),
    getProjectMetrics: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_METRICS, projectId),

    // Shell utilities
    openExternal: (url) => ipcRenderer.invoke(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, url),

    // Validation
    validationGetPhases: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_GET_PHASES, projectId),
    validationGetPhaseItems: (phaseId) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_GET_PHASE_ITEMS, phaseId),
    validationCreatePhase: (projectId, name, description) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_CREATE_PHASE, projectId, name, description),
    validationUpdatePhase: (id, patch) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_UPDATE_PHASE, id, patch),
    validationDeletePhase: (id) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_DELETE_PHASE, id),
    validationReorderPhases: (projectId, orderedIds) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_REORDER_PHASES, projectId, orderedIds),
    validationCreateItem: (projectId, text, criticality, phaseId) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_CREATE_ITEM, projectId, text, criticality, phaseId),
    validationUpdateItemStatus: (id, status, notes) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_UPDATE_ITEM_STATUS, id, status, notes),
    validationUpdateItem: (id, patch) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_UPDATE_ITEM, id, patch),
    validationRemoveItemFromPhase: (itemId, phaseId) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_REMOVE_ITEM_FROM_PHASE, itemId, phaseId),
    validationDeleteItem: (id) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_DELETE_ITEM, id),
    validationGetSummary: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_GET_SUMMARY, projectId),
    validationImportJson: (payload) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_IMPORT_JSON, payload),

    // Validation Templates
    validationTemplatesList: () => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_LIST),
    validationTemplatesGet: (templateId) => ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_GET, templateId),
    validationTemplatesCreate: (name, description) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_CREATE, name, description),
    validationTemplatesDelete: (templateId) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_DELETE, templateId),
    validationTemplatesSaveFromProject: (projectId, name, description) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_SAVE_FROM_PROJECT, projectId, name, description),
    validationTemplatesApply: (projectId, templateId, mode) =>
        ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_APPLY, projectId, templateId, mode),

    // Project Notes
    projectNotesList: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_NOTES_LIST, projectId),
    projectNotesCreate: (projectId, input) => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_NOTES_CREATE, projectId, input),
    projectNotesUpdate: (id, input) => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_NOTES_UPDATE, id, input),
    projectNotesDelete: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_NOTES_DELETE, id),

    // Project History
    getProjectMonthlyHistory: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_MONTHLY_HISTORY, projectId),
    getProjectDailyForMonth: (projectId, ym) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_DAILY_FOR_MONTH, projectId, ym),

    // AI Command Center
    getAIProviders: () => ipcRenderer.invoke(IPC_CHANNELS.AI_GET_PROVIDERS),
    getAIUsage: (id, login) => ipcRenderer.invoke(IPC_CHANNELS.AI_GET_USAGE, id, login),
    getAIKey: (providerId, login) => ipcRenderer.invoke(IPC_CHANNELS.AI_GET_KEY, providerId, login),
    saveAIKey: (providerId, apiKey, login) => ipcRenderer.invoke(IPC_CHANNELS.AI_SAVE_KEY, providerId, apiKey, login),
    deleteAIKey: (providerId, login) => ipcRenderer.invoke(IPC_CHANNELS.AI_DELETE_KEY, providerId, login),
    loadAllAIKeys: (login) => ipcRenderer.invoke(IPC_CHANNELS.AI_LOAD_ALL_KEYS, login),
    saveProviderConfig: (providerId, config, login) =>
        ipcRenderer.invoke(IPC_CHANNELS.AI_SAVE_PROVIDER_CONFIG, providerId, config, login),
    loadProviderConfig: (login) => ipcRenderer.invoke(IPC_CHANNELS.AI_LOAD_PROVIDER_CONFIG, login),
    getClaudeUsage: () => ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_USAGE_GET),
    onClaudeUsageChanged: (callback) => {
        const listener = (_e: unknown, usage: ClaudeUsage): void => callback(usage)
        ipcRenderer.on(IPC_CHANNELS.CLAUDE_USAGE_UPDATED, listener)
        return () => ipcRenderer.removeListener(IPC_CHANNELS.CLAUDE_USAGE_UPDATED, listener)
    },
    claudeChat: (request, login) => ipcRenderer.invoke(IPC_CHANNELS.AI_CLAUDE_CHAT, request, login),

    // Auto-updater
    updaterCheck: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_CHECK),
    updaterQuitAndInstall: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_QUIT_AND_INSTALL),
    onUpdaterEvent: (callback) => {
        const listener = (_e: unknown, payload: unknown): void => callback(payload)
        ipcRenderer.on(IPC_CHANNELS.UPDATER_EVENT, listener)
        return () => ipcRenderer.removeListener(IPC_CHANNELS.UPDATER_EVENT, listener)
    },

    // App metadata
    getAppVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),

    // File handler
    fileReadText: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.FILE_READ_TEXT, filePath),
    fileOpenDialog: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_OPEN_DIALOG),
}

contextBridge.exposeInMainWorld('electronAPI', api)
