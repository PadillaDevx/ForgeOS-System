/**
 * ai-types.ts
 *
 * Definiciones de tipos compartidos para el módulo de IA.
 * Usados tanto en el proceso principal (Electron) como en el renderer.
 */

/**
 * Datos de uso de un proveedor de IA devueltos por el proceso principal.
 * Los campos `resetDate` y `estimatedCost` son opcionales porque no todos
 * los proveedores exponen esa información.
 */
export interface UsageData {
    /** Nombre legible del proveedor (ej. "MiniMax"). */
    providerName: string
    /** Porcentaje de uso sobre el límite total (0–100). */
    percentageUsed: number
    /** Unidades consumidas en el período actual. */
    used: number
    /** Límite total del plan. */
    limit: number
    /** Unidades restantes. */
    remaining: number
    /** Tipo de unidad que mide el proveedor. */
    unit: 'tokens' | 'requests' | 'usd'
    /** Fecha ISO en que se reinicia el contador (opcional). */
    resetDate?: string
    /** Coste estimado en USD (opcional). */
    estimatedCost?: number
    /** Timestamp ISO de la última sincronización. */
    lastSync: string
    /** Mensaje de error si la consulta falló (no lanza excepción). */
    error?: string
    /** Total de tokens usados en el período (para providers que trackean tokens + USD). */
    totalTokens?: number
    /** Presupuesto mensual configurado localmente por el usuario (en USD). */
    monthlyBudgetUsd?: number
}

/**
 * Metadatos estáticos de un proveedor de IA registrado en el catálogo.
 * Los proveedores sin API pública deben tener `isStub: true` y
 * proporcionar `officialDashboardUrl` para que la UI muestre el CTA.
 */
export interface AIProviderMeta {
    /** Identificador único en kebab-case (ej. "claude-code"). */
    id: string
    /** Nombre para mostrar al usuario (ej. "Claude Code"). */
    name: string
    /** `true` si el proveedor no tiene API real implementada aún. */
    isStub: boolean
    /** URL al dashboard oficial del proveedor (requerido si isStub). */
    officialDashboardUrl?: string
    /** Color de acento en hexadecimal para la tarjeta de la UI. */
    accentColor: string
    /** Clave i18n con la descripción corta del proveedor. */
    descriptionKey: string
    /** Si true, la UI mostrará un campo de presupuesto mensual en USD en el modal de configuración. */
    requiresBudget?: boolean
}

/**
 * Error que se lanza cuando se intenta obtener datos de un proveedor
 * que no tiene una API pública de uso implementada.
 */
export class ProviderNotSupportedError extends Error {
    constructor() {
        super('Este proveedor no tiene una API pública de uso todavía')
        this.name = 'ProviderNotSupportedError'
    }
}
