/**
 * @file gemini.provider.ts
 * @description Proveedor stub para Google Gemini.
 * No existe un endpoint de cuota público disponible actualmente.
 * Cuando Google publique un endpoint, solo hay que implementar `getUsage()`.
 */

import { type AIProvider, type UsageData, ProviderNotSupportedError } from './ai-provider.interface'
import { registerProvider } from './ai-registry'

/**
 * Proveedor stub de Gemini (Google).
 * Aparece en la UI como tarjeta "Próximamente".
 */
export class GeminiProvider implements AIProvider {
    readonly id = 'gemini'
    readonly name = 'Gemini'
    connected = false
    readonly isStub = true
    readonly officialDashboardUrl = 'https://aistudio.google.com'

    /**
     * Sin API de uso disponible. Lanza un error informativo.
     * @throws {ProviderNotSupportedError} Siempre.
     */
    async getUsage(): Promise<UsageData> {
        throw new ProviderNotSupportedError()
    }

    /** Sin operación para proveedores stub. */
    async connect(_apiKey: string): Promise<void> { }

    /** Sin operación para proveedores stub. */
    async disconnect(): Promise<void> { }

    /**
     * Los proveedores stub no soportan prueba de conexión.
     * @returns `false` siempre.
     */
    async testConnection(_apiKey: string): Promise<boolean> {
        return false
    }
}

// Registro automático del proveedor al importar este módulo
registerProvider(new GeminiProvider())
