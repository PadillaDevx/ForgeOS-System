/**
 * @file preload.ts
 * @description Electron preload script. Exposes a typed electronAPI object to the renderer
 * via contextBridge. This is the only bridge between main and renderer processes.
 * All methods invoke IPC channels defined in src/constants/ipc.constants.ts.
 */

import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../src/constants/ipc.constants'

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
    createSession: (data: { repo_name: string; issue_id: number; issue_title: string }) => Promise<unknown>
    updateSession: (id: string, data: Record<string, unknown>) => Promise<unknown>
    getAllSessions: () => Promise<unknown>
    getSessionsByRepo: (repoName: string) => Promise<unknown>
    getActiveSession: () => Promise<unknown>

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

    // Metrics
    getAllMetrics: () => Promise<unknown>

    // Projects
    listProjects: () => Promise<unknown>
    getProjectById: (id: string) => Promise<unknown>
    createProject: (input: unknown) => Promise<unknown>
    updateProject: (id: string, patch: Record<string, unknown>) => Promise<unknown>
    archiveProject: (id: string) => Promise<unknown>
    deleteProject: (id: string) => Promise<unknown>

    // Shell utilities
    openExternal: (url: string) => Promise<unknown>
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

    // Metrics
    getAllMetrics: () => ipcRenderer.invoke(IPC_CHANNELS.METRICS_GET_ALL),

    // Projects
    listProjects: () => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_LIST),
    getProjectById: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_BY_ID, id),
    createProject: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_CREATE, input),
    updateProject: (id, patch) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_UPDATE, id, patch),
    archiveProject: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_ARCHIVE, id),
    deleteProject: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_DELETE, id),

    // Shell utilities
    openExternal: (url) => ipcRenderer.invoke(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, url),
}

contextBridge.exposeInMainWorld('electronAPI', api)
