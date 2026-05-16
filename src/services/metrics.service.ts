/**
 * metrics.service.ts
 *
 * Capa de servicio para métricas globales y consultas de sesiones de trabajo.
 * Encapsula las llamadas IPC de métricas y sesiones para que ningún componente
 * de la interfaz acceda directamente a ipc.bridge.
 */

import * as ipc from './ipc.bridge'
import type { IpcResponse } from '../types/ipc.types'
import type { MetricsData, WorkSession } from '../types/session.types'

/**
 * Obtiene todos los datos de métricas agregadas para el panel de analíticas.
 *
 * @returns Datos de métricas globales o error encapsulado en IpcResponse.
 */
export async function getAllMetrics(): Promise<IpcResponse<MetricsData>> {
    return ipc.getAllMetrics()
}

/**
 * Obtiene todas las sesiones de trabajo registradas en la aplicación.
 *
 * @returns Lista completa de sesiones de trabajo o error encapsulado en IpcResponse.
 */
export async function getAllSessions(): Promise<IpcResponse<WorkSession[]>> {
    return ipc.getAllSessions()
}

/**
 * Elimina una sesión de trabajo específica por su ID.
 *
 * @param id - Identificador único de la sesión a eliminar.
 * @returns true si se eliminó, false si no existe o está activa.
 */
export async function deleteSession(id: string): Promise<IpcResponse<boolean>> {
    return ipc.deleteSession(id)
}

/**
 * Elimina todas las sesiones de trabajo no activas del usuario actual.
 *
 * @returns Número de sesiones eliminadas o error encapsulado en IpcResponse.
 */
export async function clearAllSessions(): Promise<IpcResponse<number>> {
    return ipc.clearAllSessions()
}

/**
 * Obtiene las sesiones de trabajo asociadas a un proyecto específico.
 *
 * @param projectId - Identificador único del proyecto.
 * @returns Lista de sesiones del proyecto o error encapsulado en IpcResponse.
 */
export async function getSessionsByProject(projectId: string): Promise<IpcResponse<WorkSession[]>> {
    return ipc.getSessionsByProject(projectId)
}
