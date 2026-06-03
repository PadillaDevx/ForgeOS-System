/**
 * ai.ipc.ts
 *
 * Handlers IPC para el módulo de IA.
 * Gestiona: catálogo de proveedores, CRUD de API keys encriptadas, consulta
 * de uso real y configuración por proveedor.
 *
 * El almacenamiento encriptado vive en `ai-providers/ai-keys.storage.ts` y
 * los handlers específicos de Claude en `ai-providers/claude.handlers.ts`.
 */

import { ipcMain } from 'electron'
import { safeHandle } from './ipc.utils'
import { AI_PROVIDERS_CATALOG } from '../../src/services/ai/ai-providers.catalog'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import { fetchMiniMaxUsage } from './ai-providers/minimax.fetch'
import {
    readKeysFile,
    writeKeysFile,
    deleteKeysFile,
    readProviderConfig,
    writeProviderConfig,
    type ProviderConfig,
} from './ai-providers/ai-keys.storage'
import { registerClaudeHandlers } from './ai-providers/claude.handlers'

/**
 * Registra todos los handlers IPC del módulo de IA en el proceso principal.
 * Debe llamarse una única vez durante el ciclo de vida de la app,
 * junto al resto de `register*Handlers()` en `main.ts`.
 */
export function registerAIHandlers(): void {
    /** Catálogo estático de proveedores conocidos. */
    ipcMain.handle(IPC_CHANNELS.AI_GET_PROVIDERS, () =>
        safeHandle(() => AI_PROVIDERS_CATALOG),
    )

    /**
     * Consulta el uso real del proveedor para el perfil indicado.
     * La API key se lee del archivo encriptado — nunca llega desde el renderer.
     */
    ipcMain.handle(IPC_CHANNELS.AI_GET_USAGE, (_e, id: string, login: string) =>
        safeHandle(async () => {
            const provider = AI_PROVIDERS_CATALOG.find((p) => p.id === id)

            if (!provider) {
                return { success: false, error: `Proveedor desconocido: ${id}` }
            }
            if (provider.isStub) {
                return { success: false, error: 'Proveedor no soportado todavía' }
            }

            const keys = readKeysFile(login)
            const key = keys[id]

            if (!key) {
                return { success: false, error: 'No hay API key configurada para este proveedor' }
            }

            switch (id) {
                case 'minimax':
                    return fetchMiniMaxUsage(key)
                default:
                    return { success: false, error: `Sin implementación para proveedor: ${id}` }
            }
        }),
    )

    /** Guarda o actualiza la API key del proveedor para el perfil indicado. */
    ipcMain.handle(IPC_CHANNELS.AI_SAVE_KEY, (_e, providerId: string, apiKey: string, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            keys[providerId] = apiKey
            writeKeysFile(login, keys)
        }),
    )

    /** Elimina la API key del proveedor; borra el archivo si queda vacío. */
    ipcMain.handle(IPC_CHANNELS.AI_DELETE_KEY, (_e, providerId: string, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            delete keys[providerId]
            if (Object.keys(keys).length === 0) {
                deleteKeysFile(login)
            } else {
                writeKeysFile(login, keys)
            }
        }),
    )

    /**
     * Devuelve un mapa de flags `{ [providerId]: true }` indicando qué
     * proveedores tienen API key configurada. Las keys NUNCA viajan al renderer.
     */
    ipcMain.handle(IPC_CHANNELS.AI_LOAD_ALL_KEYS, (_e, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            return Object.fromEntries(Object.keys(keys).map((k) => [k, true])) as Record<string, boolean>
        }),
    )

    /** Guarda configuración extra del proveedor (ej. presupuesto mensual). */
    ipcMain.handle(IPC_CHANNELS.AI_SAVE_PROVIDER_CONFIG, (_e, providerId: string, providerConfig: ProviderConfig, login: string) =>
        safeHandle(() => {
            const config = readProviderConfig(login)
            config[providerId] = { ...config[providerId], ...providerConfig }
            writeProviderConfig(login, config)
        }),
    )

    /** Devuelve toda la configuración de providers guardada para el perfil. */
    ipcMain.handle(IPC_CHANNELS.AI_LOAD_PROVIDER_CONFIG, (_e, login: string) =>
        safeHandle(() => readProviderConfig(login)),
    )

    /**
     * Devuelve la API key real del proveedor para el perfil.
     * SOLO para flujos controlados (Chat PLAN) — la respuesta NO debe almacenarse.
     */
    ipcMain.handle(IPC_CHANNELS.AI_GET_KEY, (_e, providerId: string, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            return keys[providerId] ?? null
        }),
    )

    registerClaudeHandlers()
}
