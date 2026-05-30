/**
 * @file minimax.provider.ts
 * @description Proveedor de IA para MiniMax.
 * La obtención de datos de uso se realiza vía IPC (proceso principal),
 * no directamente desde el renderer.
 */

import { type AIProvider, type UsageData, ProviderNotSupportedError } from './ai-provider.interface'
import { registerProvider } from './ai-registry'

/**
 * Implementación del proveedor MiniMax.
 * El uso real de tokens se obtiene a través del canal IPC `AI_GET_USAGE`.
 */
export class MiniMaxProvider implements AIProvider {
    readonly id = 'minimax'
    readonly name = 'MiniMax'
    connected = false
    readonly isStub = false

    /**
     * No disponible en el renderer. El uso se obtiene vía IPC.
     * @throws {ProviderNotSupportedError} Siempre.
     */
    async getUsage(): Promise<UsageData> {
        throw new ProviderNotSupportedError()
    }

    /**
     * Sin operación: el estado de conexión lo determina la existencia
     * de una API key almacenada en el sistema de persistencia.
     */
    async connect(_apiKey: string): Promise<void> {
        // La gestión del estado se realiza desde la UI vía IPC
    }

    /**
     * Sin operación: el estado de conexión lo determina la ausencia
     * de una API key en el sistema de persistencia.
     */
    async disconnect(): Promise<void> {
        // La gestión del estado se realiza desde la UI vía IPC
    }

    /**
     * No disponible en el renderer. La prueba de conexión se realiza vía IPC.
     * @throws {ProviderNotSupportedError} Siempre.
     */
    async testConnection(_apiKey: string): Promise<boolean> {
        throw new ProviderNotSupportedError()
    }
}

// Registro automático del proveedor al importar este módulo
registerProvider(new MiniMaxProvider())
