/**
 * @file copilot.provider.ts
 * @description Proveedor stub para GitHub Copilot.
 * No existe una API pública de uso disponible actualmente.
 * Cuando GitHub publique un endpoint, solo hay que implementar `getUsage()`.
 */

import { type AIProvider, type UsageData, ProviderNotSupportedError } from './ai-provider.interface'
import { registerProvider } from './ai-registry'

/**
 * Proveedor stub de GitHub Copilot.
 * Aparece en la UI como tarjeta "Próximamente".
 */
export class CopilotProvider implements AIProvider {
    readonly id = 'copilot'
    readonly name = 'GitHub Copilot'
    connected = false
    readonly isStub = true
    readonly officialDashboardUrl = 'https://github.com/settings/copilot'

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
registerProvider(new CopilotProvider())
