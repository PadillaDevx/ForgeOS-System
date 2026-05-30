/**
 * ai.ipc.ts
 *
 * Handlers IPC del proceso principal para el módulo de IA.
 * Gestiona: obtención del catálogo de proveedores, consulta de uso real,
 * y almacenamiento encriptado de API keys por perfil de usuario GitHub.
 *
 * Las API keys se guardan en `ai-keys-{login}.enc` usando `safeStorage` de
 * Electron — el mismo patrón que usa `auth.ipc.ts` para los tokens OAuth.
 * Las claves NUNCA cruzan el bridge IPC hacia el renderer.
 */

import { ipcMain, app, safeStorage } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { safeHandle } from './ipc.utils'
import { AI_PROVIDERS_CATALOG } from '../../src/services/ai/ai-providers.catalog'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import { fetchMiniMaxUsage } from './ai-providers/minimax.fetch'
import { fetchOpenAIUsage } from './ai-providers/openai.fetch'

// ─── Helpers privados ─────────────────────────────────────────────────────────

/**
 * Devuelve la ruta al archivo encriptado de API keys para un perfil dado.
 *
 * @param login - Nombre de usuario GitHub del perfil activo.
 */
function getKeysFilePath(login: string): string {
    return path.join(app.getPath('userData'), `ai-keys-${login}.enc`)
}

/**
 * Lee y desencripta el archivo de API keys del perfil.
 * Si el archivo no existe, devuelve un objeto vacío.
 *
 * @param login - Nombre de usuario GitHub del perfil activo.
 * @returns Mapa `{ [providerId]: apiKey }`. Vacío si no hay keys guardadas.
 */
function readKeysFile(login: string): Record<string, string> {
    const filePath = getKeysFilePath(login)
    if (!fs.existsSync(filePath)) return {}
    try {
        const encrypted = fs.readFileSync(filePath)
        const decrypted = safeStorage.decryptString(encrypted)
        return JSON.parse(decrypted) as Record<string, string>
    } catch {
        return {}
    }
}

/**
 * Encripta y escribe el mapa de API keys en disco para el perfil dado.
 *
 * @param login - Nombre de usuario GitHub del perfil activo.
 * @param keys  - Mapa `{ [providerId]: apiKey }` a persistir.
 */
function writeKeysFile(login: string, keys: Record<string, string>): void {
    const filePath = getKeysFilePath(login)
    const json = JSON.stringify(keys)
    const encrypted = safeStorage.encryptString(json)
    fs.writeFileSync(filePath, encrypted)
}

// ─── Helpers de config de providers ──────────────────────────────────────────

/**
 * Devuelve la ruta al archivo encriptado de configuración de providers para un perfil.
 *
 * @param login - Nombre de usuario GitHub del perfil activo.
 */
function getConfigFilePath(login: string): string {
    return path.join(app.getPath('userData'), `ai-provider-config-${login}.enc`)
}

/**
 * Lee y desencripta el archivo de configuración de providers del perfil.
 * Si el archivo no existe o falla la lectura, devuelve un objeto vacío.
 *
 * @param login - Nombre de usuario GitHub del perfil activo.
 * @returns Mapa `{ [providerId]: { monthlyBudgetUsd?: number } }`. Vacío si no hay config.
 */
function readProviderConfig(login: string): Record<string, { monthlyBudgetUsd?: number }> {
    const filePath = getConfigFilePath(login)
    if (!fs.existsSync(filePath)) return {}
    try {
        const encrypted = fs.readFileSync(filePath)
        const decrypted = safeStorage.decryptString(encrypted)
        return JSON.parse(decrypted)
    } catch {
        return {}
    }
}

/**
 * Encripta y escribe el mapa de configuración de providers en disco.
 *
 * @param login  - Nombre de usuario GitHub del perfil activo.
 * @param config - Mapa `{ [providerId]: { monthlyBudgetUsd?: number } }` a persistir.
 */
function writeProviderConfig(login: string, config: Record<string, { monthlyBudgetUsd?: number }>): void {
    const filePath = getConfigFilePath(login)
    const json = JSON.stringify(config)
    const encrypted = safeStorage.encryptString(json)
    fs.writeFileSync(filePath, encrypted)
}

// ─── Registro de handlers ─────────────────────────────────────────────────────

/**
 * Registra todos los handlers IPC del módulo de IA en el proceso principal.
 * Debe llamarse una única vez durante el ciclo de vida de la app,
 * junto al resto de `register*Handlers()` en `main.ts`.
 */
export function registerAIHandlers(): void {
    /**
     * AI_GET_PROVIDERS
     * Devuelve el catálogo estático de proveedores de IA conocidos.
     */
    ipcMain.handle(IPC_CHANNELS.AI_GET_PROVIDERS, () =>
        safeHandle(() => AI_PROVIDERS_CATALOG),
    )

    /**
     * AI_GET_USAGE
     * Consulta el uso real del proveedor `id` para el perfil `login`.
     * La API key se carga del archivo encriptado — nunca llega desde el renderer.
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
                case 'openai': {
                    const config = readProviderConfig(login)
                    const budgetUsd = config['openai']?.monthlyBudgetUsd ?? 10
                    return fetchOpenAIUsage(key, budgetUsd)
                }
                default:
                    return { success: false, error: `Sin implementación para proveedor: ${id}` }
            }
        }),
    )

    /**
     * AI_SAVE_KEY
     * Guarda (o actualiza) la API key del proveedor `providerId` para el perfil `login`.
     */
    ipcMain.handle(IPC_CHANNELS.AI_SAVE_KEY, (_e, providerId: string, apiKey: string, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            keys[providerId] = apiKey
            writeKeysFile(login, keys)
        }),
    )

    /**
     * AI_DELETE_KEY
     * Elimina la API key del proveedor `providerId` para el perfil `login`.
     * Si no quedan más keys, borra el archivo encriptado.
     */
    ipcMain.handle(IPC_CHANNELS.AI_DELETE_KEY, (_e, providerId: string, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            delete keys[providerId]
            if (Object.keys(keys).length === 0) {
                const filePath = getKeysFilePath(login)
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
            } else {
                writeKeysFile(login, keys)
            }
        }),
    )

    /**
     * AI_LOAD_ALL_KEYS
     * Devuelve un mapa de banderas de presencia `{ [providerId]: true }` para
     * el perfil `login`. Las keys reales NUNCA se envían al renderer.
     */
    ipcMain.handle(IPC_CHANNELS.AI_LOAD_ALL_KEYS, (_e, login: string) =>
        safeHandle(() => {
            const keys = readKeysFile(login)
            return Object.fromEntries(Object.keys(keys).map((k) => [k, true])) as Record<string, boolean>
        }),
    )

    /**
     * AI_SAVE_PROVIDER_CONFIG
     * Guarda configuración extra del provider (ej. presupuesto mensual) para el perfil `login`.
     */
    ipcMain.handle(IPC_CHANNELS.AI_SAVE_PROVIDER_CONFIG, (_e, providerId: string, providerConfig: { monthlyBudgetUsd?: number }, login: string) =>
        safeHandle(() => {
            const config = readProviderConfig(login)
            config[providerId] = { ...config[providerId], ...providerConfig }
            writeProviderConfig(login, config)
        }),
    )

    /**
     * AI_LOAD_PROVIDER_CONFIG
     * Devuelve toda la configuración de providers guardada para el perfil `login`.
     */
    ipcMain.handle(IPC_CHANNELS.AI_LOAD_PROVIDER_CONFIG, (_e, login: string) =>
        safeHandle(() => readProviderConfig(login)),
    )
}
