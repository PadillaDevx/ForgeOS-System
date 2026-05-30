/**
 * ai.service.ts
 *
 * STUBS TEMPORALES — pendientes de implementación.
 *
 * El backend de proveedores de IA fue eliminado tras un rediseño de alcance.
 * Estas funciones existen únicamente para que la UI siga compilando y
 * renderizando sin crashear. No realizan ninguna llamada IPC ni I/O.
 *
 * Cuando se reimplemente el backend, restaurar las llamadas a `ipc.bridge.ts`
 * y eliminar este aviso.
 */

import type { IpcResponse } from '../types/ipc.types'

/**
 * Datos de uso de un proveedor de IA.
 * Definido localmente porque `ai-provider.interface.ts` fue eliminado.
 */
export interface UsageData {
    providerName: string
    percentageUsed: number
    used: number
    limit: number
    remaining: number
    unit: 'tokens' | 'requests' | 'usd'
    resetDate?: string
    estimatedCost?: number
    lastSync: string
    error?: string
}

/** Metadatos de un proveedor de IA expuestos al renderer. */
export interface AIProviderMeta {
    id: string
    name: string
    isStub: boolean
    officialDashboardUrl?: string
}

/** Stub: devuelve un catálogo vacío de proveedores. */
export async function getAIProviders(): Promise<IpcResponse<AIProviderMeta[]>> {
    return { success: true, data: [] }
}

/** Stub: el backend de uso no está implementado. */
export async function getAIUsage(_id: string): Promise<IpcResponse<UsageData>> {
    return { success: false, error: 'Not implemented yet' }
}

/** Stub: la verificación de conexión no está implementada. */
export async function testAIConnection(_id: string, _apiKey: string): Promise<IpcResponse<boolean>> {
    return { success: false, error: 'Not implemented yet' }
}

/** Stub: el guardado de API keys no está implementado. */
export async function saveAIKey(_providerId: string, _apiKey: string): Promise<IpcResponse<void>> {
    return { success: false, error: 'Not implemented yet' }
}

/** Stub: la lectura de una API key concreta devuelve siempre `null`. */
export async function loadAIKey(_providerId: string): Promise<IpcResponse<string | null>> {
    return { success: true, data: null }
}

/** Stub: el borrado de API keys no está implementado. */
export async function deleteAIKey(_providerId: string): Promise<IpcResponse<void>> {
    return { success: false, error: 'Not implemented yet' }
}

/** Stub: no hay proveedores configurados — devuelve un mapa vacío. */
export async function loadAllAIKeys(): Promise<IpcResponse<Record<string, boolean>>> {
    return { success: true, data: {} }
}
