/**
 * ipc.utils.ts
 *
 * Utilidad compartida para los handlers IPC del proceso principal.
 * Proporciona el wrapper genérico safeHandle<T> que normaliza los valores
 * de retorno al formato IpcResponse<T> usado en todo el proceso principal.
 */

import type { IpcResponse } from '../../src/types/ipc.types'

/**
 * Envuelve la lógica de un handler IPC en try/catch y devuelve un
 * IpcResponse<T> normalizado en los dos casos: éxito y error.
 *
 * @param fn - Función a ejecutar. Puede ser síncrona o asíncrona.
 * @returns `{ success: true, data }` si fn resuelve con éxito;
 *          `{ success: false, error }` si fn lanza una excepción.
 */
export async function safeHandle<T>(fn: () => T | Promise<T>): Promise<IpcResponse<T>> {
    try {
        return { success: true, data: await fn() }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        }
    }
}
