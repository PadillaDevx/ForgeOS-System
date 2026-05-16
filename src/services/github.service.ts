/**
 * github.service.ts
 *
 * Capa de servicio para todas las operaciones de la API de GitHub.
 * Centraliza las llamadas IPC relacionadas con GitHub: repositorios, issues,
 * GitHub Projects v2 y apertura de URLs externas.
 * Es el único punto de acceso autorizado a las funciones de GitHub del ipc.bridge.
 */

import * as ipc from './ipc.bridge'
import type { GitHubRepo, GitHubIssue, GitHubProject, GitHubProjectBoard } from '../types/github.types'
import type { IpcResponse } from '../types/ipc.types'

// ─── Repositorios e Issues ────────────────────────────────────────────────────

/**
 * Obtiene los repositorios del usuario autenticado.
 * Devuelve los repos ordenados por última actualización.
 * @returns Respuesta IPC con la lista de repositorios.
 */
export async function getRepos(): Promise<IpcResponse<GitHubRepo[]>> {
    return ipc.getRepos()
}

/**
 * Obtiene los issues abiertos de un repositorio.
 * @param owner - Propietario del repositorio (usuario u organización).
 * @param repo - Nombre del repositorio.
 * @returns Respuesta IPC con la lista de issues abiertos.
 */
export async function getIssues(
    owner: string,
    repo: string,
): Promise<IpcResponse<GitHubIssue[]>> {
    return ipc.getIssues(owner, repo)
}

// ─── Apertura externa ────────────────────────────────────────────────────────

/**
 * Abre una URL externa en el navegador predeterminado del sistema.
 * @param url - URL a abrir.
 */
export async function openExternal(url: string): Promise<void> {
    return ipc.openExternal(url)
}

// ─── GitHub Projects v2 ───────────────────────────────────────────────────────

/**
 * Obtiene todos los GitHub Projects v2 del usuario autenticado.
 * @returns Respuesta IPC con la lista de proyectos.
 */
export async function getGitHubProjects(): Promise<IpcResponse<GitHubProject[]>> {
    return ipc.getGitHubProjects()
}

/**
 * Crea un nuevo GitHub Project v2.
 * @param title - Título del proyecto.
 * @param description - Descripción corta opcional.
 * @returns Respuesta IPC con el proyecto creado.
 */
export async function createGitHubProject(
    title: string,
    description?: string,
): Promise<IpcResponse<GitHubProject>> {
    return ipc.createGitHubProject(title, description)
}

/**
 * Cierra un GitHub Project v2.
 * @param projectId - ID del proyecto a cerrar.
 * @returns Respuesta IPC vacía.
 */
export async function closeGitHubProject(projectId: string): Promise<IpcResponse<void>> {
    return ipc.closeGitHubProject(projectId)
}

/**
 * Reabre un GitHub Project v2 cerrado.
 * @param projectId - ID del proyecto a reabrir.
 * @returns Respuesta IPC vacía.
 */
export async function reopenGitHubProject(projectId: string): Promise<IpcResponse<void>> {
    return ipc.reopenGitHubProject(projectId)
}

/**
 * Obtiene todos los ítems de un GitHub Project v2, agrupados por columna de estado.
 * @param projectId - ID del proyecto.
 * @returns Respuesta IPC con el tablero y sus columnas.
 */
export async function getGitHubProjectItems(projectId: string): Promise<IpcResponse<GitHubProjectBoard>> {
    return ipc.getGitHubProjectItems(projectId)
}

/**
 * Mueve un ítem de proyecto a una nueva columna de estado.
 * @param projectId - ID del proyecto que contiene el ítem.
 * @param itemId - ID del ítem a mover.
 * @param fieldId - ID del campo de estado del proyecto (single-select).
 * @param optionId - ID de la opción destino (null para quitar estado).
 * @returns Respuesta IPC vacía.
 */
export async function updateGitHubProjectItemStatus(
    projectId: string,
    itemId: string,
    fieldId: string,
    optionId: string | null,
): Promise<IpcResponse<void>> {
    return ipc.updateGitHubProjectItemStatus(projectId, itemId, fieldId, optionId)
}
