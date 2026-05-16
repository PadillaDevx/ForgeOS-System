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
 * Obtiene las sesiones de trabajo asociadas a un proyecto específico.
 *
 * @param projectId - Identificador único del proyecto.
 * @returns Lista de sesiones del proyecto o error encapsulado en IpcResponse.
 */
export async function getSessionsByProject(projectId: string): Promise<IpcResponse<WorkSession[]>> {
    return ipc.getSessionsByProject(projectId)
}
