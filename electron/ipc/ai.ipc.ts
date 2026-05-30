/**
 * ai.ipc.ts
 *
 * Handlers IPC para la gestión de proveedores de IA en el proceso principal.
 * Registra 7 canales: obtención de proveedores, uso, prueba de conexión,
 * y CRUD cifrado de API keys por perfil de GitHub.
 * Las claves se cifran con safeStorage y se almacenan por login activo.
 */

import { ipcMain, app, safeStorage } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import { safeHandle } from './ipc.utils'
import { getCurrentLogin } from './session-token'
import { fetchOpenAIUsage } from './ai-providers/openai.fetch'
import { fetchMiniMaxUsage } from './ai-providers/minimax.fetch'
import type { UsageData } from '../../src/services/ai/ai-provider.interface'

// ─── Tipos locales ─────────────────────────────────────────────────────────────

/** Metadatos de un proveedor expuestos al renderer (sin claves ni datos sensibles). */
interface ProviderMetadata {
    id: string
    name: string
    isStub: boolean
    officialDashboardUrl?: string
}

// ─── Catálogo estático de proveedores ─────────────────────────────────────────

const PROVIDERS: ProviderMetadata[] = [
    { id: 'openai',  name: 'OpenAI',         isStub: false },
    { id: 'minimax', name: 'MiniMax',         isStub: false },
    { id: 'claude',  name: 'Claude',          isStub: true,  officialDashboardUrl: 'https://console.anthropic.com' },
    { id: 'gemini',  name: 'Gemini',          isStub: true,  officialDashboardUrl: 'https://aistudio.google.com' },
    { id: 'copilot', name: 'GitHub Copilot',  isStub: true,  officialDashboardUrl: 'https://github.com/settings/copilot' },
]

// ─── Helpers de almacenamiento cifrado ────────────────────────────────────────

/**
 * Devuelve la ruta al archivo cifrado de claves AI del perfil activo.
 * @param login - Login del perfil GitHub activo (o 'default' si no hay sesión).
 */
function getKeysPath(login: string): string {
    return path.join(app.getPath('userData'), `ai-keys-${login}.enc`)
}

/**
 * Lee y descifra el mapa de claves del perfil activo.
 * Devuelve un objeto vacío si el archivo no existe o no puede descifrarse.
 */
function loadKeys(login: string): Record<string, string> {
    const keysPath = getKeysPath(login)
    if (!fs.existsSync(keysPath)) return {}
    try {
        const encrypted = fs.readFileSync(keysPath)
        const decrypted = safeStorage.decryptString(encrypted)
        return JSON.parse(decrypted) as Record<string, string>
    } catch {
        return {}
    }
}

/**
 * Cifra y persiste el mapa de claves en disco para el perfil activo.
 * @param login - Login del perfil GitHub activo.
 * @param keys  - Mapa `{ [providerId]: apiKey }` a persistir.
 */
function persistKeys(login: string, keys: Record<string, string>): void {
    const encrypted = safeStorage.encryptString(JSON.stringify(keys))
    fs.writeFileSync(getKeysPath(login), encrypted)
}

// ─── Registro de handlers ──────────────────────────────────────────────────────

/**
 * Registra todos los handlers IPC relacionados con proveedores de IA.
 * Debe llamarse desde `electron/main.ts` tras `app.whenReady()`.
 */
export function registerAIHandlers(): void {
    // Devuelve el catálogo estático de proveedores (sin claves)
    ipcMain.handle(IPC_CHANNELS.AI_GET_PROVIDERS, () =>
        safeHandle<ProviderMetadata[]>(() => PROVIDERS)
    )

    // Obtiene datos de uso del proveedor indicado usando la clave almacenada
    ipcMain.handle(IPC_CHANNELS.AI_GET_USAGE, (_event, id: string) =>
        safeHandle<UsageData>(async () => {
            const login = getCurrentLogin() ?? 'default'
            const keys = loadKeys(login)
            const apiKey = keys[id]
            if (!apiKey) throw new Error(`No hay API key configurada para el proveedor '${id}'`)
            if (id === 'openai')  return fetchOpenAIUsage(apiKey)
            if (id === 'minimax') return fetchMiniMaxUsage(apiKey)
            throw new Error(`Proveedor '${id}' no soporta obtención de uso`)
        })
    )

    // Prueba la conexión con la clave proporcionada (antes de guardarla)
    ipcMain.handle(IPC_CHANNELS.AI_TEST_CONNECTION, (_event, id: string, apiKey: string) =>
        safeHandle<boolean>(async () => {
            if (id === 'openai') {
                const res = await fetch('https://api.openai.com/v1/models', {
                    headers: { Authorization: `Bearer ${apiKey}` },
                })
                return res.ok
            }
            if (id === 'minimax') {
                const usage = await fetchMiniMaxUsage(apiKey)
                return !usage.error
            }
            throw new Error(`Proveedor '${id}' no soporta prueba de conexión`)
        })
    )

    // Guarda (o actualiza) la API key del proveedor para el perfil activo
    ipcMain.handle(IPC_CHANNELS.AI_SAVE_KEY, (_event, providerId: string, apiKey: string) =>
        safeHandle<void>(() => {
            const login = getCurrentLogin() ?? 'default'
            const keys = loadKeys(login)
            keys[providerId] = apiKey
            persistKeys(login, keys)
        })
    )

    // Devuelve la API key descifrada del proveedor, o null si no existe
    ipcMain.handle(IPC_CHANNELS.AI_LOAD_KEY, (_event, providerId: string) =>
        safeHandle<string | null>(() => {
            const login = getCurrentLogin() ?? 'default'
            const keys = loadKeys(login)
            return keys[providerId] ?? null
        })
    )

    // Elimina la API key del proveedor indicado
    ipcMain.handle(IPC_CHANNELS.AI_DELETE_KEY, (_event, providerId: string) =>
        safeHandle<void>(() => {
            const login = getCurrentLogin() ?? 'default'
            const keys = loadKeys(login)
            delete keys[providerId]
            persistKeys(login, keys)
        })
    )

    // Devuelve flags de presencia de claves — nunca las claves en sí
    ipcMain.handle(IPC_CHANNELS.AI_LOAD_ALL_KEYS, () =>
        safeHandle<Record<string, boolean>>(() => {
            const login = getCurrentLogin() ?? 'default'
            const keys = loadKeys(login)
            return Object.fromEntries(
                Object.keys(keys).map((id) => [id, true])
            )
        })
    )
}
