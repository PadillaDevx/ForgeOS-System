/**
 * projects.service.ts
 *
 * Servicio de proyectos para la capa de renderizado.
 * Encapsula todas las llamadas IPC relacionadas con la gestión de proyectos locales.
 *
 * Es el único módulo de la UI que debe invocar las funciones de proyectos de ipc.bridge.
 * Los componentes y páginas deben importar desde este servicio, no desde ipc.bridge.
 */

import * as ipc from './ipc.bridge'
import type { IpcResponse } from '../types/ipc.types'
import type { Project, ProjectWithProgress, CreateProjectInput, ProjectMetrics, ProjectNote, MonthlyProgress, DayCount, CreateNoteInput, UpdateNoteInput } from '../types/project.types'

/**
 * Obtiene todos los proyectos enriquecidos con el progreso de validación.
 *
 * @returns Respuesta IPC con la lista de proyectos con progreso.
 */
export function listProjects(): Promise<IpcResponse<ProjectWithProgress[]>> {
    return ipc.listProjects()
}

/**
 * Obtiene un proyecto por su identificador único.
 *
 * @param id - Identificador del proyecto.
 * @returns Respuesta IPC con el proyecto encontrado o null si no existe.
 */
export function getProjectById(id: string): Promise<IpcResponse<Project | null>> {
    return ipc.getProjectById(id)
}

/**
 * Crea un nuevo proyecto con los datos proporcionados.
 *
 * @param input - Datos del nuevo proyecto (nombre, descripción, color, icono, etc.).
 * @returns Respuesta IPC con el proyecto recién creado.
 */
export function createProject(input: CreateProjectInput): Promise<IpcResponse<Project>> {
    return ipc.createProject(input)
}

/**
 * Actualiza parcialmente un proyecto existente por su ID.
 *
 * @param id - Identificador del proyecto a actualizar.
 * @param patch - Campos a modificar (excluye id y createdAt).
 * @returns Respuesta IPC con el proyecto actualizado o null si no se encontró.
 */
export function updateProject(
    id: string,
    patch: Partial<Omit<Project, 'id' | 'createdAt'>>,
): Promise<IpcResponse<Project | null>> {
    return ipc.updateProject(id, patch)
}

/**
 * Archiva un proyecto cambiando su estado a 'archived'.
 *
 * @param id - Identificador del proyecto a archivar.
 * @returns Respuesta IPC con el proyecto actualizado o null si no se encontró.
 */
export function archiveProject(id: string): Promise<IpcResponse<Project | null>> {
    return ipc.archiveProject(id)
}

/**
 * Elimina permanentemente un proyecto por su ID.
 *
 * @param id - Identificador del proyecto a eliminar.
 * @returns Respuesta IPC sin datos adicionales.
 */
export function deleteProject(id: string): Promise<IpcResponse<void>> {
    return ipc.deleteProject(id)
}

/**
 * Obtiene las métricas agregadas de un proyecto: tiempo invertido,
 * progreso diario y fases con mayor inestabilidad.
 *
 * @param projectId - Identificador del proyecto.
 * @returns Respuesta IPC con las métricas del proyecto.
 */
export function getProjectMetrics(projectId: string): Promise<IpcResponse<ProjectMetrics>> {
    return ipc.getProjectMetrics(projectId)
}

// ─── Project Notes ─────────────────────────────────────────────────────────────

/**
 * Lista todas las notas técnicas de un proyecto.
 */
export function projectNotesList(projectId: string): Promise<IpcResponse<ProjectNote[]>> {
    return ipc.projectNotesList(projectId)
}

/**
 * Crea una nueva nota en un proyecto.
 */
export function projectNotesCreate(
    projectId: string,
    input: CreateNoteInput
): Promise<IpcResponse<ProjectNote>> {
    return ipc.projectNotesCreate(projectId, input)
}

/**
 * Actualiza el título, contenido, estado y/o checklist de una nota existente.
 */
export function projectNotesUpdate(
    id: string,
    input: UpdateNoteInput
): Promise<IpcResponse<ProjectNote | null>> {
    return ipc.projectNotesUpdate(id, input)
}

/**
 * Elimina permanentemente una nota de proyecto.
 */
export function projectNotesDelete(id: string): Promise<IpcResponse<void>> {
    return ipc.projectNotesDelete(id)
}

// ─── Project History ──────────────────────────────────────────────────────────

/**
 * Devuelve el historial mensual de actividad de un proyecto.
 */
export function getProjectMonthlyHistory(projectId: string): Promise<IpcResponse<MonthlyProgress[]>> {
    return ipc.getProjectMonthlyHistory(projectId)
}

/**
 * Devuelve el conteo de actividad por día para un mes específico.
 */
export function getProjectDailyForMonth(
    projectId: string,
    ym: string
): Promise<IpcResponse<DayCount[]>> {
    return ipc.getProjectDailyForMonth(projectId, ym)
}
