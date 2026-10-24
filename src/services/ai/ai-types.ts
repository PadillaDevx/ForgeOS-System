/**
 * @file ai-types.ts
 *
 * Definiciones de tipos compartidos para el módulo de IA.
 * Usados tanto en el proceso principal (Electron) como en el renderer.
 */

// ─── Estados de proveedor ─────────────────────────────────────────────────────

/** Estados posibles de un proveedor de IA. */
export type ProviderStatus = 'AVAILABLE' | 'SATURATED' | 'ERROR' | 'UNVERIFIED'

// ─── Spending Tracker (nuevo) ───────────────────────────────────────────────

/**
 * Una transacción individual de gasto de IA.
 * Representa una llamada individual y su costo asociado.
 */
export interface SpendingTransaction {
    /** Timestamp ISO de la transacción. */
    timestamp: string
    /** Modelo de IA usado (ej. 'claude-sonnet-4-6'). */
    model: string
    /** Tokens de entrada consumidos. */
    inputTokens: number
    /** Tokens de salida consumidos. */
    outputTokens: number
    /** Costo en USD de la transacción. */
    costUSD: number
}

/**
 * Tracking de gasto acumulado por proveedor de IA.
 */
export interface SpendingTracker {
    /** Gasto acumulado del período actual en USD. */
    totalUSD: number
    /** Límite de gasto configurado por el usuario (en USD). */
    limitUSD: number
    /** Inicio del período de tracking (default: inicio del mes actual). */
    periodStart: string
    /** Historial de transacciones (máximo 100). */
    transactions: SpendingTransaction[]
}

// ─── ProviderState (actualizado) ──────────────────────────────────────────────

/**
 * Estado de un proveedor de IA con toda su información.
 */
export interface ProviderState {
    /** Identificador único del proveedor. */
    id: string
    /** Nombre para mostrar. */
    name: string
    /** Tipo de proveedor: inferido (sin API real) o real (con métricas). */
    providerType: 'inferred' | 'real'
    /** Estado actual del proveedor. */
    status: ProviderStatus
    /** Última llamada exitosa (ISO). */
    lastSuccessAt?: string
    /** Último error técnico (ISO). */
    lastFailureAt?: string
    /** Mensaje de error actual (si hay). */
    errorMessage?: string
    /** Cuándo estará disponible nuevamente (ISO, si hay cooldown). */
    cooldownUntil?: string

    // Campos opcionales solo para providers reales (Grupo B)
    /** Porcentaje de uso (0-100), solo para providers con API real. */
    usagePercent?: number
    /** Créditos restantes en porcentaje (0-100), solo para providers reales. */
    creditsRemaining?: number
    /** Solicitudes restantes, solo para providers reales. */
    requestsRemaining?: number
    /** Fuente de las métricas (ej. "api", "estimated"). */
    usageSource?: string

    // Conteo de solicitudes
    /** Total de solicitudes exitosas. */
    requestsSuccess?: number
    /** Total de solicitudes fallidas. */
    requestsFailed?: number

    // Spending tracker (nuevo)
    /** Tracking de gasto en USD del período actual. */
    spending: SpendingTracker
}

/**
 * Un evento en el historial de estado de un proveedor.
 */
export interface ProviderStatusEvent {
    /** Timestamp ISO del evento. */
    timestamp: string
    /** Estado en ese momento. */
    status: ProviderStatus
    /** Descripción del evento. */
    description: string
}

// ─── UsageData (existente) ────────────────────────────────────────────────────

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
    unit: 'tokens' | 'requests' | 'usd' | '%'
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
    /** Estado inferido del proveedor basado en el error. */
    inferredStatus?: ProviderStatus

    // ─── Reset & ventanas múltiples (ej. MiniMax: límite 5h + semanal) ────────
    /** Segundos restantes hasta que se reinicie el período principal (5h). */
    resetInSeconds?: number
    /** Segundos restantes hasta que se reinicie el período semanal. */
    weeklyResetInSeconds?: number
    /** Porcentaje usado en el período semanal (0-100). */
    weeklyPercentageUsed?: number
    /** Porcentaje restante en el período semanal (0-100). */
    weeklyRemaining?: number
}

// ─── AIProviderMeta (existente) ───────────────────────────────────────────────

/**
 * Metadatos estáticos de un proveedor de IA registrado en el catálogo.
 * Los proveedores sin API pública deben tener `isStub: true` y
 * proporcionar `officialDashboardUrl` para que la UI muestre el CTA.
 */
export interface AIProviderMeta {
    /** Identificador único en kebab-case (ej. "claude"). */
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
    /** Tipo de proveedor para el sistema de estado. */
    providerType?: 'inferred' | 'real'
    /**
     * URL donde el usuario puede obtener la clave para este proveedor.
     * Si es diferente de la URL estándar de API Keys, mostrar en el modal.
     * Ej: MiniMax usa Subscription Key en una URL distinta a la de API Keys.
     */
    keySourceUrl?: string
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

// ─── Respuestas de proveedores de IA ──────────────────────────────────────────

/**
 * Bloque de uso (tokens) común a todas las respuestas envueltas por aiCallWrapper.
 */
export interface AIUsageBlock {
    inputTokens?: number
    outputTokens?: number
}

/**
 * Forma normalizada que devuelve una callFn envuelta por aiCallWrapper.
 * Cada provider mapea su respuesta cruda a esta forma para tracking de costo.
 */
export interface AICallableResponse {
    usage?: AIUsageBlock
}

/** Respuesta normalizada de Claude tras el handler IPC del main process. */
export interface ClaudeMessageResponse extends AICallableResponse {
    content: { text: string }[]
    stopReason: string | null
}

/** Respuesta cruda relevante de la API de OpenAI (chat completions). */
export interface OpenAIChatResponse extends AICallableResponse {
    choices?: { message?: { content?: string } }[]
}

/** Respuesta cruda relevante de la API de Gemini (generateContent). */
export interface GeminiGenerateResponse extends AICallableResponse {
    candidates?: {
        content?: { parts?: { text?: string }[] }
        finishReason?: string
    }[]
    promptFeedback?: { blockReason?: string }
}

// ─── Claude · límite de sesión (status line de Claude Code) ───────────────────

/** Una ventana de uso de Claude (sesión de 5 h o semanal). */
export interface ClaudeWindow {
    /** Porcentaje usado de la ventana (0-100). */
    usedPercentage: number
    /** Epoch en milisegundos en que la ventana se reinicia. */
    resetsAt: number
}

/**
 * Uso de Claude leído de `~/.claude/forgeos-usage.json`.
 * `no-data` cuando el archivo no existe, está corrupto o no trae la ventana de 5 h.
 */
export type ClaudeUsage =
    | { status: 'ok'; fiveHour: ClaudeWindow; sevenDay?: ClaudeWindow; updatedAt: number }
    | { status: 'no-data' }
