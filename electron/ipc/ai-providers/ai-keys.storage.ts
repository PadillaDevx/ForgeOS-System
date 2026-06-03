/**
 * ai-keys.storage.ts
 *
 * Almacenamiento encriptado de API keys y configuración de proveedores de IA
 * por perfil de usuario GitHub. Usa `safeStorage` de Electron — el mismo
 * patrón que `auth.ipc.ts` para los tokens OAuth.
 *
 * Las claves se persisten en `userData/ai-keys-{login}.enc` y la config
 * extra en `userData/ai-provider-config-{login}.enc`.
 */

import { app, safeStorage } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'

export interface ProviderConfig {
    monthlyBudgetUsd?: number
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

function getKeysFilePath(login: string): string {
    return path.join(app.getPath('userData'), `ai-keys-${login}.enc`)
}

/** Lee y desencripta el mapa de API keys del perfil. Vacío si no existe. */
export function readKeysFile(login: string): Record<string, string> {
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

/** Encripta y escribe el mapa de API keys del perfil. */
export function writeKeysFile(login: string, keys: Record<string, string>): void {
    const filePath = getKeysFilePath(login)
    const json = JSON.stringify(keys)
    const encrypted = safeStorage.encryptString(json)
    fs.writeFileSync(filePath, encrypted)
}

/** Elimina el archivo encriptado del perfil si existe. */
export function deleteKeysFile(login: string): void {
    const filePath = getKeysFilePath(login)
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
}

// ─── Provider config ──────────────────────────────────────────────────────────

function getConfigFilePath(login: string): string {
    return path.join(app.getPath('userData'), `ai-provider-config-${login}.enc`)
}

/** Lee y desencripta la config de providers del perfil. Vacío si no existe. */
export function readProviderConfig(login: string): Record<string, ProviderConfig> {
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

/** Encripta y escribe la config de providers del perfil. */
export function writeProviderConfig(login: string, config: Record<string, ProviderConfig>): void {
    const filePath = getConfigFilePath(login)
    const json = JSON.stringify(config)
    const encrypted = safeStorage.encryptString(json)
    fs.writeFileSync(filePath, encrypted)
}
