/**
 * auth.service.ts
 *
 * Servicio de autenticación para la capa de renderizado.
 * Encapsula todas las llamadas IPC relacionadas con autenticación de GitHub,
 * gestión de sesión y perfiles de usuario.
 *
 * Es el único módulo de la UI que debe invocar las funciones de auth de ipc.bridge.
 * Los componentes y páginas deben importar desde este servicio, no desde ipc.bridge.
 */

import * as ipc from './ipc.bridge'
import type { IpcResponse } from '../types/ipc.types'
import type { GitHubUser } from '../types/github.types'

/**
 * Inicia el flujo de autorización de dispositivo de GitHub.
 * Devuelve el código de dispositivo, el código de usuario y la URI de verificación.
 *
 * @returns Respuesta IPC con los datos del flujo de dispositivo.
 */
export async function startDeviceFlow(): Promise<IpcResponse<{
    device_code: string
    user_code: string
    verification_uri: string
    expires_in: number
    interval: number
}>> {
    return ipc.startDeviceFlow()
}

/**
 * Consulta a GitHub el token de acceso OAuth usando el código de dispositivo.
 *
 * @param deviceCode - Código de dispositivo obtenido en startDeviceFlow.
 * @returns Respuesta IPC con el access_token cuando el usuario complete la autorización.
 */
export async function pollDeviceFlow(
    deviceCode: string,
): Promise<IpcResponse<{ access_token: string }>> {
    return ipc.pollDeviceFlow(deviceCode)
}

/**
 * Persiste el token OAuth de forma segura en el proceso principal,
 * asociado al login de GitHub para soporte multi-usuario.
 *
 * @param token - Token de acceso OAuth obtenido de GitHub.
 * @param login - Nombre de usuario de GitHub al que pertenece el token.
 * @returns Respuesta IPC sin datos adicionales.
 */
export async function saveToken(token: string, login: string): Promise<IpcResponse<void>> {
    return ipc.saveToken(token, login)
}

/**
 * Carga el token OAuth almacenado desde el proceso principal.
 *
 * @returns Respuesta IPC con el token guardado, o null si no existe ninguno.
 */
export async function loadToken(): Promise<IpcResponse<string | null>> {
    return ipc.loadToken()
}

/**
 * Cierra la sesión activa limpiando el token en memoria del proceso principal.
 * El token persiste en disco para permitir volver a iniciar sesión sin reautorizar.
 *
 * @returns Respuesta IPC sin datos adicionales.
 */
export async function logout(): Promise<IpcResponse<void>> {
    return ipc.logout()
}

/**
 * Devuelve la lista de perfiles de GitHub guardados y el login activo actual.
 *
 * @returns Respuesta IPC con los perfiles guardados y el login activo.
 */
export async function listProfiles(): Promise<IpcResponse<{ currentLogin: string; profiles: string[] }>> {
    return ipc.listProfiles()
}

/**
 * Cambia el perfil activo al login de GitHub indicado.
 *
 * @param login - Nombre de usuario de GitHub al que se desea cambiar.
 * @returns Respuesta IPC sin datos adicionales.
 */
export async function switchProfile(login: string): Promise<IpcResponse<void>> {
    return ipc.switchProfile(login)
}

/**
 * Elimina el token y la entrada de perfil del login de GitHub indicado.
 *
 * @param login - Nombre de usuario de GitHub cuyo perfil se eliminará.
 * @returns Respuesta IPC sin datos adicionales.
 */
export async function deleteProfile(login: string): Promise<IpcResponse<void>> {
    return ipc.deleteProfile(login)
}

/**
 * Obtiene el perfil del usuario de GitHub autenticado desde el proceso principal.
 *
 * @returns Respuesta IPC con los datos del usuario de GitHub.
 */
export async function getGitHubUser(): Promise<IpcResponse<GitHubUser>> {
    return ipc.getGitHubUser()
}
