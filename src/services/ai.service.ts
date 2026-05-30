/**
 * ai.service.ts
 *
 * Servicio de gestión de proveedores de IA en el renderer.
 * Expone funciones nombradas que delegan en ipc.bridge.ts.
 * Es el único punto de acceso del renderer a los canales IPC de IA —
 * ningún componente ni página debe llamar al bridge directamente.
 */

import type { IpcResponse } from '../types/ipc.types'
import type { UsageData } from './ai/ai-provider.interface'
import * as ipc from './ipc.bridge'

/** Metadatos de proveedor tal como los devuelve el proceso principal. */
export type AIProviderMeta = { id: string; name: string; isStub: boolean; officialDashboardUrl?: string }

/**
 * Obtiene el catálogo estático de proveedores de IA registrados.
 * @returns Lista de metadatos de proveedores (sin claves ni datos sensibles).
 */
export async function getAIProviders(): Promise<IpcResponse<AIProviderMeta[]>> {
    return ipc.getAIProviders()
}

/**
 * Obtiene los datos de uso actuales del proveedor indicado.
 * El proceso principal resuelve la API key almacenada internamente.
 * @param id - Identificador único del proveedor.
 */
export async function getAIUsage(id: string): Promise<IpcResponse<UsageData>> {
    return ipc.getAIUsage(id)
}

/**
 * Prueba la conexión con la API key proporcionada sin guardarla.
 * @param id     - Identificador único del proveedor.
 * @param apiKey - Clave API a verificar.
 * @returns `true` si la clave es válida, `false` si fue rechazada.
 */
export async function testAIConnection(id: string, apiKey: string): Promise<IpcResponse<boolean>> {
    return ipc.testAIConnection(id, apiKey)
}

/**
 * Guarda o actualiza la API key del proveedor para el perfil activo.
 * La clave se cifra con safeStorage en el proceso principal.
 * @param providerId - Identificador único del proveedor.
 * @param apiKey     - Clave API a almacenar.
 */
export async function saveAIKey(providerId: string, apiKey: string): Promise<IpcResponse<void>> {
    return ipc.saveAIKey(providerId, apiKey)
}

/**
 * Elimina la API key del proveedor indicado para el perfil activo.
 * @param providerId - Identificador único del proveedor.
 */
export async function deleteAIKey(providerId: string): Promise<IpcResponse<void>> {
    return ipc.deleteAIKey(providerId)
}

/**
 * Devuelve la API key descifrada del proveedor, o null si no existe.
 * Usar solo para operaciones temporales (ej. sincronización); no almacenar en store.
 * @param providerId - Identificador único del proveedor.
 */
export async function loadAIKey(providerId: string): Promise<IpcResponse<string | null>> {
    return ipc.loadAIKey(providerId)
}

/**
 * Devuelve un mapa de flags indicando qué proveedores tienen API key configurada.
 * Nunca devuelve las claves en sí — solo presencia/ausencia.
 * @returns Mapa `{ [providerId]: true }` para los proveedores configurados.
 */
export async function loadAllAIKeys(): Promise<IpcResponse<Record<string, boolean>>> {
    return ipc.loadAllAIKeys()
}
