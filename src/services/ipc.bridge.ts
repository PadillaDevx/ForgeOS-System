/**
 * @file ipc.bridge.ts
 * @description Typed wrapper around window.electronAPI (the contextBridge-exposed API).
 * This is the ONLY file in the renderer that accesses window.electronAPI directly.
 * All other renderer files must use this module to communicate with the main process.
 */

import type { ElectronAPI } from '../../electron/preload'
import type { IpcResponse } from '../types/ipc.types'
import type { WorkSession } from '../types/session.types'
import type { GitHubRepo, GitHubIssue, GitHubUser } from '../types/github.types'
import type { MetricsData } from '../types/session.types'
import type { Project, ProjectWithProgress, CreateProjectInput } from '../types/project.types'

declare global {
    interface Window {
        electronAPI: ElectronAPI
    }
}

/**
 * Returns the electronAPI instance from the contextBridge.
 * Throws if accessed outside of an Electron renderer context.
 */
function getApi(): ElectronAPI {
    if (!window.electronAPI) {
        throw new Error('electronAPI is not available. Ensure this code runs in an Electron renderer.')
    }
    return window.electronAPI
}

// ─── Authentication ──────────────────────────────────────────────────────────

/**
 * Initiates the GitHub device flow and returns the device code + verification URI.
 */
export async function startDeviceFlow(): Promise<IpcResponse<{
    device_code: string
    user_code: string
    verification_uri: string
    expires_in: number
    interval: number
}>> {
    return getApi().startDeviceFlow() as Promise<IpcResponse<{
        device_code: string
        user_code: string
        verification_uri: string
        expires_in: number
        interval: number
    }>>
}

/**
 * Polls GitHub for the OAuth access token using the device code.
 */
export async function pollDeviceFlow(
    deviceCode: string
): Promise<IpcResponse<{ access_token: string }>> {
    return getApi().pollDeviceFlow(deviceCode) as Promise<IpcResponse<{ access_token: string }>>
}

/**
 * Saves the OAuth token securely in the main process (via safeStorage),
 * keyed by the GitHub login for multi-user support.
 */
export async function saveToken(token: string, login: string): Promise<IpcResponse<void>> {
    return getApi().saveToken(token, login) as Promise<IpcResponse<void>>
}

/**
 * Loads the stored OAuth token from the main process.
 */
export async function loadToken(): Promise<IpcResponse<string | null>> {
    return getApi().loadToken() as Promise<IpcResponse<string | null>>
}

/**
 * Logs out by clearing the current session (token stays on disk for switching back).
 */
export async function logout(): Promise<IpcResponse<void>> {
    return getApi().logout() as Promise<IpcResponse<void>>
}

/**
 * Lists all saved GitHub profiles and the currently active login.
 */
export async function listProfiles(): Promise<IpcResponse<{ currentLogin: string; profiles: string[] }>> {
    return getApi().listProfiles() as Promise<IpcResponse<{ currentLogin: string; profiles: string[] }>>
}

/**
 * Switches the active profile to the given GitHub login.
 */
export async function switchProfile(login: string): Promise<IpcResponse<void>> {
    return getApi().switchProfile(login) as Promise<IpcResponse<void>>
}

/**
 * Deletes the stored token and profile entry for the given GitHub login.
 */
export async function deleteProfile(login: string): Promise<IpcResponse<void>> {
    return getApi().deleteProfile(login) as Promise<IpcResponse<void>>
}

// ─── GitHub API ───────────────────────────────────────────────────────────────

/**
 * Fetches the authenticated GitHub user profile from the main process.
 */
export async function getGitHubUser(): Promise<IpcResponse<GitHubUser>> {
    return getApi().getGitHubUser() as Promise<IpcResponse<GitHubUser>>
}

// ─── Work Sessions ────────────────────────────────────────────────────────────

/**
 * Creates a new work session tied to a specific GitHub issue.
 */
export async function createSession(data: {
    repo_name: string
    issue_id: number
    issue_title: string
}): Promise<IpcResponse<WorkSession>> {
    return getApi().createSession(data) as Promise<IpcResponse<WorkSession>>
}

/**
 * Updates an existing work session's fields (status, duration, notes, etc.).
 */
export async function updateSession(
    id: string,
    data: Partial<Pick<WorkSession, 'ended_at' | 'duration_ms' | 'status' | 'result_note'>>
): Promise<IpcResponse<WorkSession>> {
    return getApi().updateSession(id, data as Record<string, unknown>) as Promise<IpcResponse<WorkSession>>
}

/**
 * Retrieves all work sessions across all repositories.
 */
export async function getAllSessions(): Promise<IpcResponse<WorkSession[]>> {
    return getApi().getAllSessions() as Promise<IpcResponse<WorkSession[]>>
}

/**
 * Retrieves all work sessions for a specific repository.
 */
export async function getSessionsByRepo(repoName: string): Promise<IpcResponse<WorkSession[]>> {
    return getApi().getSessionsByRepo(repoName) as Promise<IpcResponse<WorkSession[]>>
}

/**
 * Returns the currently active work session, or null if none is running.
 */
export async function getActiveSession(): Promise<IpcResponse<WorkSession | null>> {
    return getApi().getActiveSession() as Promise<IpcResponse<WorkSession | null>>
}

// ─── Checklist ────────────────────────────────────────────────────────────────

export async function getChecklist(sessionId: string) {
    return getApi().getChecklist(sessionId)
}

export async function addChecklistItem(sessionId: string, text: string) {
    return getApi().addChecklistItem(sessionId, text)
}

export async function toggleChecklistItem(id: string, checked: 0 | 1) {
    return getApi().toggleChecklistItem(id, checked)
}

export async function deleteChecklistItem(id: string) {
    return getApi().deleteChecklistItem(id)
}

// ─── Templates ────────────────────────────────────────────────────────────────

export async function getTemplates() {
    return getApi().getTemplates()
}

export async function createTemplate(name: string) {
    return getApi().createTemplate(name)
}

export async function getTemplateItems(templateId: string) {
    return getApi().getTemplateItems(templateId)
}

export async function deleteTemplate(id: string) {
    return getApi().deleteTemplate(id)
}

export async function addTemplateItem(templateId: string, text: string, position: number) {
    return getApi().addTemplateItem(templateId, text, position)
}

// ─── Notes ────────────────────────────────────────────────────────────────────

export async function getNote(sessionId: string) {
    return getApi().getNote(sessionId)
}

export async function upsertNote(sessionId: string, content: string) {
    return getApi().upsertNote(sessionId, content)
}

// ─── GitHub API ───────────────────────────────────────────────────────────────

/**
 * Fetches the authenticated user's GitHub repositories.
 */
export async function getRepos(): Promise<IpcResponse<GitHubRepo[]>> {
    return getApi().getRepos() as Promise<IpcResponse<GitHubRepo[]>>
}

/**
 * Fetches open issues for a specific GitHub repository.
 */
export async function getIssues(owner: string, repo: string): Promise<IpcResponse<GitHubIssue[]>> {
    return getApi().getIssues(owner, repo) as Promise<IpcResponse<GitHubIssue[]>>
}

// ─── Metrics ─────────────────────────────────────────────────────────────────

/**
 * Retrieves all aggregated metrics data for the analytics dashboard.
 */
export async function getAllMetrics(): Promise<IpcResponse<MetricsData>> {
    return getApi().getAllMetrics() as Promise<IpcResponse<MetricsData>>
}

// ─── Projects ─────────────────────────────────────────────────────────────────

/**
 * Lists all projects enriched with validation progress.
 */
export function listProjects(): Promise<IpcResponse<ProjectWithProgress[]>> {
    return getApi().listProjects() as Promise<IpcResponse<ProjectWithProgress[]>>
}

/**
 * Fetches a single project by its ID.
 */
export function getProjectById(id: string): Promise<IpcResponse<Project | null>> {
    return getApi().getProjectById(id) as Promise<IpcResponse<Project | null>>
}

/**
 * Creates a new project with the provided input.
 */
export function createProject(input: CreateProjectInput): Promise<IpcResponse<Project>> {
    return getApi().createProject(input) as Promise<IpcResponse<Project>>
}

/**
 * Partially updates an existing project by ID.
 */
export function updateProject(
    id: string,
    patch: Partial<Omit<Project, 'id' | 'createdAt'>>
): Promise<IpcResponse<Project | null>> {
    return getApi().updateProject(id, patch as Record<string, unknown>) as Promise<IpcResponse<Project | null>>
}

/**
 * Archives a project (sets status to 'archived').
 */
export function archiveProject(id: string): Promise<IpcResponse<Project | null>> {
    return getApi().archiveProject(id) as Promise<IpcResponse<Project | null>>
}

/**
 * Permanently deletes a project by ID.
 */
export function deleteProject(id: string): Promise<IpcResponse<void>> {
    return getApi().deleteProject(id) as Promise<IpcResponse<void>>
}

// ─── Shell ────────────────────────────────────────────────────────────────────

/**
 * Opens an external URL in the system default browser.
 */
export async function openExternal(url: string): Promise<void> {
    await getApi().openExternal(url)
}
