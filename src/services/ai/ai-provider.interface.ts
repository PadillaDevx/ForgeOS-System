/**
 * @file ai-provider.interface.ts
 * @description Interfaces y tipos base para el sistema de proveedores de IA.
 * Todos los proveedores deben implementar la interfaz `AIProvider`.
 */

/**
 * Datos de uso de tokens/créditos de un proveedor de IA.
 */
export interface UsageData {
    /** Nombre legible del proveedor */
    providerName: string
    /** Porcentaje usado del límite total (0–100) */
    percentageUsed: number
    /** Cantidad consumida en el período actual */
    used: number
    /** Límite total del plan */
    limit: number
    /** Cantidad restante disponible */
    remaining: number
    /** Unidad de medida del consumo */
    unit: 'tokens' | 'requests' | 'usd'
    /** Fecha de reinicio del período (ISO 8601), si aplica */
    resetDate?: string
    /** Costo estimado en USD, si aplica */
    estimatedCost?: number
    /** Timestamp de la última sincronización (ISO 8601) */
    lastSync: string
    /** Mensaje de error en caso de fallo al obtener datos */
    error?: string
}

/**
 * Contrato que debe implementar cada proveedor de IA registrado.
 */
export interface AIProvider {
    /** Identificador único del proveedor (minúsculas, sin espacios) */
    id: string
    /** Nombre visible del proveedor */
    name: string
    /** Indica si el proveedor tiene una API key configurada y activa */
    connected: boolean
    /** Indica si es un proveedor stub (sin API real disponible aún) */
    isStub?: boolean
    /** URL del panel oficial del proveedor, para stubs */
    officialDashboardUrl?: string
    /** Obtiene los datos de uso actuales del proveedor */
    getUsage(): Promise<UsageData>
    /** Activa la conexión con el proveedor usando la API key proporcionada */
    connect(apiKey: string): Promise<void>
    /** Desactiva la conexión con el proveedor */
    disconnect(): Promise<void>
    /** Verifica si la API key es válida */
    testConnection(apiKey: string): Promise<boolean>
}

/**
 * Error lanzado cuando se intenta obtener uso de un proveedor stub
 * que aún no tiene una API de uso pública disponible.
 */
export class ProviderNotSupportedError extends Error {
    constructor() {
        super('Este proveedor no tiene una API de uso disponible todavía')
        this.name = 'ProviderNotSupportedError'
    }
}
