/**
 * @file claude.provider.ts
 * @description Proveedor stub para Anthropic Claude.
 * No existe API pública de uso disponible actualmente.
 * Cuando Anthropic publique un endpoint, solo hay que implementar `getUsage()`.
 */

import { type AIProvider, type UsageData, ProviderNotSupportedError } from './ai-provider.interface'
import { registerProvider } from './ai-registry'

/**
 * Proveedor stub de Claude (Anthropic).
 * Aparece en la UI como tarjeta "Próximamente".
 */
export class ClaudeProvider implements AIProvider {
    readonly id = 'claude'
    readonly name = 'Claude'
    connected = false
    readonly isStub = true
    readonly officialDashboardUrl = 'https://console.anthropic.com'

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
registerProvider(new ClaudeProvider())
