/**
 * @file ipc.bridge.ts
 * @description Typed wrapper around window.electronAPI (the contextBridge-exposed API).
 * This is the ONLY file in the renderer that accesses window.electronAPI directly.
 * All other renderer files must use this module to communicate with the main process.
 */

import type { ElectronAPI } from '../../electron/preload'
import type { IpcResponse } from '../types/ipc.types'
import type { SessionIssueRef, WorkSession } from '../types/session.types'
import type { GitHubRepo, GitHubIssue, GitHubUser, GitHubProject, GitHubProjectBoard, GitHubNotification } from '../types/github.types'
import type { MetricsData } from '../types/session.types'
import type { Project, ProjectWithProgress, CreateProjectInput, ProjectMetrics, ProjectNote, MonthlyProgress, DayCount, CreateNoteInput, UpdateNoteInput } from '../types/project.types'
import type { AIProviderMeta, ClaudeUsage, UsageData } from './ai/ai-types'
import type {
    ValidationPhase,
    ValidationPhaseWithProgress,
    ValidationItem,
    ValidationStatus,
    ValidationCriticality,
    ValidationSummary,
    ParsedImport,
    ValidationTemplate,
    TemplateWithPhases,
} from '../types/validation.types'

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

/**
 * Fetches unread GitHub notifications for the authenticated user.
 */
export async function getGitHubNotifications(): Promise<IpcResponse<GitHubNotification[]>> {
    return getApi().getGitHubNotifications() as Promise<IpcResponse<GitHubNotification[]>>
}

/**
 * Marks all GitHub notifications as read.
 */
export async function markAllGitHubNotificationsRead(): Promise<IpcResponse<void>> {
    return getApi().markAllGitHubNotificationsRead() as Promise<IpcResponse<void>>
}

// ─── Work Sessions ────────────────────────────────────────────────────────────

/**
 * Creates a new work session tied to a specific GitHub issue.
 */
export async function createSession(data: {
    repo_name: string
    issue_id: number
    issue_title: string
    projectId?: string
    issues?: SessionIssueRef[]
}): Promise<IpcResponse<WorkSession>> {
    return getApi().createSession(data) as Promise<IpcResponse<WorkSession>>
}

/**
 * Retrieves all work sessions associated with a specific project.
 */
export async function getSessionsByProject(projectId: string): Promise<IpcResponse<WorkSession[]>> {
    return getApi().getSessionsByProject(projectId) as Promise<IpcResponse<WorkSession[]>>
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
 * Elimina una sesión de trabajo por su ID (no elimina sesiones activas).
 */
export async function deleteSession(id: string): Promise<IpcResponse<boolean>> {
    return getApi().deleteSession(id) as Promise<IpcResponse<boolean>>
}

/**
 * Elimina todas las sesiones de trabajo no activas del usuario actual.
 */
export async function clearAllSessions(): Promise<IpcResponse<number>> {
    return getApi().clearAllSessions() as Promise<IpcResponse<number>>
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

/**
 * Fetches all GitHub Projects v2 for the authenticated user.
 */
export async function getGitHubProjects(): Promise<IpcResponse<GitHubProject[]>> {
    return getApi().getGitHubProjects() as Promise<IpcResponse<GitHubProject[]>>
}

/**
 * Creates a new GitHub Project v2.
 */
export async function createGitHubProject(title: string, description?: string): Promise<IpcResponse<GitHubProject>> {
    return getApi().createGitHubProject(title, description) as Promise<IpcResponse<GitHubProject>>
}

/**
 * Closes a GitHub Project v2.
 */
export async function closeGitHubProject(projectId: string): Promise<IpcResponse<void>> {
    return getApi().closeGitHubProject(projectId) as Promise<IpcResponse<void>>
}

/**
 * Reopens a closed GitHub Project v2.
 */
export async function reopenGitHubProject(projectId: string): Promise<IpcResponse<void>> {
    return getApi().reopenGitHubProject(projectId) as Promise<IpcResponse<void>>
}

/**
 * Fetches all items for a GitHub Project v2 grouped by Status column.
 */
export async function getGitHubProjectItems(projectId: string): Promise<IpcResponse<GitHubProjectBoard>> {
    return getApi().getGitHubProjectItems(projectId) as Promise<IpcResponse<GitHubProjectBoard>>
}

/**
 * Moves a project item to a new Status column (null = clear / No Status).
 */
export async function updateGitHubProjectItemStatus(
    projectId: string,
    itemId: string,
    fieldId: string,
    optionId: string | null
): Promise<IpcResponse<void>> {
    return getApi().updateGitHubProjectItemStatus(projectId, itemId, fieldId, optionId) as Promise<IpcResponse<void>>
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

/**
 * Returns aggregated metrics for a project: time invested, daily progress,
 * and top unstable phases.
 */
export function getProjectMetrics(projectId: string): Promise<IpcResponse<ProjectMetrics>> {
    return getApi().getProjectMetrics(projectId) as Promise<IpcResponse<ProjectMetrics>>
}

// ─── Shell ────────────────────────────────────────────────────────────────────

/**
 * Opens an external URL in the system default browser.
 */
export async function openExternal(url: string): Promise<void> {
    await getApi().openExternal(url)
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Returns all phases for a project, each enriched with total/ok item counts.
 */
export function validationGetPhases(projectId: string): Promise<IpcResponse<ValidationPhaseWithProgress[]>> {
    return getApi().validationGetPhases(projectId) as Promise<IpcResponse<ValidationPhaseWithProgress[]>>
}

/**
 * Returns all validation items assigned to a specific phase.
 */
export function validationGetPhaseItems(phaseId: string): Promise<IpcResponse<ValidationItem[]>> {
    return getApi().validationGetPhaseItems(phaseId) as Promise<IpcResponse<ValidationItem[]>>
}

/**
 * Creates a new validation phase for the given project.
 */
export function validationCreatePhase(
    projectId: string,
    name: string,
    description?: string
): Promise<IpcResponse<ValidationPhase>> {
    return getApi().validationCreatePhase(projectId, name, description) as Promise<IpcResponse<ValidationPhase>>
}

/**
 * Updates the name and/or description of an existing phase.
 */
export function validationUpdatePhase(
    id: string,
    patch: { name?: string; description?: string }
): Promise<IpcResponse<ValidationPhase | null>> {
    return getApi().validationUpdatePhase(id, patch) as Promise<IpcResponse<ValidationPhase | null>>
}

/**
 * Deletes a validation phase by ID (CASCADE removes junction rows).
 */
export function validationDeletePhase(id: string): Promise<IpcResponse<void>> {
    return getApi().validationDeletePhase(id) as Promise<IpcResponse<void>>
}

/**
 * Reorders all phases for a project given an ordered array of phase IDs.
 */
export function validationReorderPhases(
    projectId: string,
    orderedIds: string[]
): Promise<IpcResponse<void>> {
    return getApi().validationReorderPhases(projectId, orderedIds) as Promise<IpcResponse<void>>
}

/**
 * Creates a new validation item and adds it to a phase in a single call.
 */
export function validationCreateItem(
    projectId: string,
    text: string,
    criticality: ValidationCriticality | undefined,
    phaseId: string
): Promise<IpcResponse<ValidationItem>> {
    return getApi().validationCreateItem(projectId, text, criticality, phaseId) as Promise<IpcResponse<ValidationItem>>
}

/**
 * Updates the status (and optionally notes) of a validation item.
 */
export function validationUpdateItemStatus(
    id: string,
    status: ValidationStatus,
    notes?: string
): Promise<IpcResponse<ValidationItem | null>> {
    return getApi().validationUpdateItemStatus(id, status, notes) as Promise<IpcResponse<ValidationItem | null>>
}

/**
 * Updates the text and/or criticality of a validation item.
 */
export function validationUpdateItem(
    id: string,
    patch: { text?: string; criticality?: ValidationCriticality }
): Promise<IpcResponse<ValidationItem | null>> {
    return getApi().validationUpdateItem(id, patch) as Promise<IpcResponse<ValidationItem | null>>
}

/**
 * Removes a validation item from a phase (junction row only; item stays in DB).
 */
export function validationRemoveItemFromPhase(
    itemId: string,
    phaseId: string
): Promise<IpcResponse<void>> {
    return getApi().validationRemoveItemFromPhase(itemId, phaseId) as Promise<IpcResponse<void>>
}

/**
 * Permanently deletes a validation item (CASCADE removes junction rows).
 */
export function validationDeleteItem(id: string): Promise<IpcResponse<void>> {
    return getApi().validationDeleteItem(id) as Promise<IpcResponse<void>>
}

/**
 * Returns aggregated validation counts (total, ok, broken, partial, criticalPending) for a project.
 */
export function validationGetSummary(projectId: string): Promise<IpcResponse<ValidationSummary>> {
    return getApi().validationGetSummary(projectId) as Promise<IpcResponse<ValidationSummary>>
}

/**
 * Imports a JSON validation structure into a project (append or replace mode).
 */
export function validationImportJson(payload: {
    projectId: string
    phases: ParsedImport['phases']
    mode: 'append' | 'replace'
}): Promise<IpcResponse<{ createdPhases: number; createdItems: number }>> {
    return getApi().validationImportJson(payload) as Promise<
        IpcResponse<{ createdPhases: number; createdItems: number }>
    >
}

// ─── Validation Templates ─────────────────────────────────────────────────────

/**
 * Returns all saved validation templates.
 */
export function validationTemplatesList(): Promise<IpcResponse<ValidationTemplate[]>> {
    return getApi().validationTemplatesList() as Promise<IpcResponse<ValidationTemplate[]>>
}

/**
 * Returns a single template with all its phases and items.
 */
export function validationTemplatesGet(templateId: string): Promise<IpcResponse<TemplateWithPhases | null>> {
    return getApi().validationTemplatesGet(templateId) as Promise<IpcResponse<TemplateWithPhases | null>>
}

/**
 * Creates a new empty template and returns its id.
 */
export function validationTemplatesCreate(name: string, description?: string): Promise<IpcResponse<string>> {
    return getApi().validationTemplatesCreate(name, description) as Promise<IpcResponse<string>>
}

/**
 * Deletes a template and all its phases/items.
 */
export function validationTemplatesDelete(templateId: string): Promise<IpcResponse<void>> {
    return getApi().validationTemplatesDelete(templateId) as Promise<IpcResponse<void>>
}

/**
 * Saves the current project's validation phases as a new template.
 * Returns the new template id.
 */
export function validationTemplatesSaveFromProject(
    projectId: string,
    name: string,
    description?: string
): Promise<IpcResponse<string>> {
    return getApi().validationTemplatesSaveFromProject(projectId, name, description) as Promise<IpcResponse<string>>
}

/**
 * Applies a template to a project by creating phases and items.
 * Mode 'replace' deletes all existing phases first; 'append' adds to existing.
 */
export function validationTemplatesApply(
    projectId: string,
    templateId: string,
    mode: 'append' | 'replace'
): Promise<IpcResponse<{ createdPhases: number; createdItems: number }>> {
    return getApi().validationTemplatesApply(projectId, templateId, mode) as Promise<
        IpcResponse<{ createdPhases: number; createdItems: number }>
    >
}

// ─── Project Notes ─────────────────────────────────────────────────────────────

/**
 * Lista todas las notas de un proyecto.
 */
export function projectNotesList(projectId: string): Promise<IpcResponse<ProjectNote[]>> {
    return getApi().projectNotesList(projectId) as Promise<IpcResponse<ProjectNote[]>>
}

/**
 * Crea una nueva nota en un proyecto.
 */
export function projectNotesCreate(
    projectId: string,
    input: CreateNoteInput
): Promise<IpcResponse<ProjectNote>> {
    return getApi().projectNotesCreate(projectId, input) as Promise<IpcResponse<ProjectNote>>
}

/**
 * Actualiza el título, contenido, estado y/o checklist de una nota existente.
 */
export function projectNotesUpdate(
    id: string,
    input: UpdateNoteInput
): Promise<IpcResponse<ProjectNote | null>> {
    return getApi().projectNotesUpdate(id, input) as Promise<IpcResponse<ProjectNote | null>>
}

/**
 * Elimina permanentemente una nota de proyecto.
 */
export function projectNotesDelete(id: string): Promise<IpcResponse<void>> {
    return getApi().projectNotesDelete(id) as Promise<IpcResponse<void>>
}

// ─── Project History ──────────────────────────────────────────────────────────

/**
 * Devuelve el historial mensual de actividad de un proyecto.
 */
export function getProjectMonthlyHistory(projectId: string): Promise<IpcResponse<MonthlyProgress[]>> {
    return getApi().getProjectMonthlyHistory(projectId) as Promise<IpcResponse<MonthlyProgress[]>>
}

/**
 * Devuelve el conteo de actividad por día para un mes específico.
 */
export function getProjectDailyForMonth(
    projectId: string,
    ym: string
): Promise<IpcResponse<DayCount[]>> {
    return getApi().getProjectDailyForMonth(projectId, ym) as Promise<IpcResponse<DayCount[]>>
}

// ─── AI ──────────────────────────────────────────────────────────────────────

/**
 * Obtiene el catálogo completo de proveedores de IA (activos y stubs).
 */
export async function getAIProviders(): Promise<IpcResponse<AIProviderMeta[]>> {
    return getApi().getAIProviders() as Promise<IpcResponse<AIProviderMeta[]>>
}

/**
 * Obtiene los datos de uso de un proveedor de IA para el perfil indicado.
 * La API key nunca cruza al renderer — solo se pasa el login del usuario.
 */
export async function getAIUsage(id: string, login: string): Promise<IpcResponse<UsageData>> {
    return getApi().getAIUsage(id, login) as Promise<IpcResponse<UsageData>>
}

/**
 * Guarda de forma segura una API key para el proveedor y perfil indicados.
 */
export async function saveAIKey(providerId: string, apiKey: string, login: string): Promise<IpcResponse<void>> {
    return getApi().saveAIKey(providerId, apiKey, login) as Promise<IpcResponse<void>>
}

/**
 * Elimina la API key de un proveedor para el perfil indicado.
 */
export async function deleteAIKey(providerId: string, login: string): Promise<IpcResponse<void>> {
    return getApi().deleteAIKey(providerId, login) as Promise<IpcResponse<void>>
}

/**
 * Devuelve un mapa de flags indicando qué proveedores tienen API key configurada.
 * Las keys reales nunca cruzan el bridge IPC.
 */
export async function loadAllAIKeys(login: string): Promise<IpcResponse<Record<string, boolean>>> {
    return getApi().loadAllAIKeys(login) as Promise<IpcResponse<Record<string, boolean>>>
}

/** Tipo de configuración extra por proveedor. */
export type ProviderConfig = { monthlyBudgetUsd?: number }

/**
 * Guarda la configuración extra de un proveedor (ej. presupuesto mensual) para el perfil indicado.
 */
export function saveProviderConfig(
    providerId: string,
    config: ProviderConfig,
    login: string,
): Promise<IpcResponse<void>> {
    return getApi().saveProviderConfig(providerId, config, login) as Promise<IpcResponse<void>>
}

/**
 * Carga la configuración extra de todos los proveedores para el perfil indicado.
 * Devuelve un mapa vacío si no hay configuración guardada.
 */
export function loadProviderConfig(
    login: string,
): Promise<IpcResponse<Record<string, ProviderConfig>>> {
    return getApi().loadProviderConfig(login) as Promise<IpcResponse<Record<string, ProviderConfig>>>
}

/**
 * Obtiene la API key real de un proveedor para el perfil indicado.
 * Solo debe usarse en flujos controlados (Chat PLAN) — nunca almacenar la respuesta.
 * Retorna null si no hay key configurada.
 */
export async function getAIKey(providerId: string, login: string): Promise<IpcResponse<string | null>> {
    return getApi().getAIKey(providerId, login) as Promise<IpcResponse<string | null>>
}

/** Último uso de sesión de Claude conocido por el main process. */
export async function getClaudeUsage(): Promise<IpcResponse<ClaudeUsage>> {
    return getApi().getClaudeUsage() as Promise<IpcResponse<ClaudeUsage>>
}

/** Suscribe a cambios del uso de Claude. Devuelve la función para cancelar. */
export function onClaudeUsageChanged(callback: (usage: ClaudeUsage) => void): () => void {
    return getApi().onClaudeUsageChanged(callback)
}

/**
 * Realiza una llamada de chat a Claude a través del backend.
 * Evita CORS al ejecutarse desde Electron main process.
 */
export async function claudeChat(request: {
    model: string
    max_tokens: number
    system: string
    messages: { role: 'user' | 'assistant'; content: string }[]
}, login: string): Promise<IpcResponse<{ content: string; usage: { inputTokens: number; outputTokens: number } }>> {
    return getApi().claudeChat(request, login) as Promise<IpcResponse<{ content: string; usage: { inputTokens: number; outputTokens: number } }>>
}
