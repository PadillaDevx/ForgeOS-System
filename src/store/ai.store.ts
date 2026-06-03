/**
 * ai.store.ts
 *
 * Store Zustand para el estado del Centro de IA.
 * Gestiona el catálogo de proveedores, los datos de uso,
 * los estados de disponibilidad y el historial de cambios.
 * Las API keys nunca se almacenan aquí — solo flags booleanos.
 *
 * Usa persist middleware para sobrevivir reinicios de la app.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UsageData, AIProviderMeta, ProviderState, ProviderStatusEvent, SpendingTransaction, SpendingTracker } from '../services/ai/ai-types'
import type { ChatProviderId } from '../types/chat-plan.types'
import { DEFAULT_AI_MODELS } from '../constants/ai-models.constants'

export type { AIProviderMeta } from '../services/ai/ai-types'

interface AIState {
    /** Catálogo de proveedores registrados. */
    providers: AIProviderMeta[]
    /** Mapa de datos de uso por ID de proveedor. */
    usageMap: Record<string, UsageData>
    /** Mapa de estados de disponibilidad por ID de proveedor. */
    providerStates: Record<string, ProviderState>
    /** Historial de eventos de estado por proveedor. */
    statusHistory: Record<string, ProviderStatusEvent[]>
    /** Mapa de flags indicando qué proveedores tienen API key configurada. */
    configuredProviders: Record<string, boolean>
    /** Config extra por proveedor (ej. { openai: { monthlyBudgetUsd: 10 } }). */
    providerConfigs: Record<string, { monthlyBudgetUsd?: number }>
    /** Modelo seleccionado por proveedor para el Chat PLAN. */
    selectedModels: Record<ChatProviderId, string>
    /** Indica si hay una operación de carga global en curso. */
    isLoading: boolean
    /** IDs de proveedores que están sincronizando datos de uso en este momento. */
    syncingIds: string[]

    // Acciones
    setProviders: (providers: AIProviderMeta[]) => void
    setUsage: (id: string, data: UsageData) => void
    setProviderState: (id: string, state: ProviderState) => void
    addStatusEvent: (providerId: string, event: ProviderStatusEvent) => void
    setConfigured: (id: string, value: boolean) => void
    setBulkConfigured: (map: Record<string, boolean>) => void
    setProviderConfigs: (configs: Record<string, { monthlyBudgetUsd?: number }>) => void
    setSelectedModel: (providerId: ChatProviderId, modelId: string) => void
    setLoading: (value: boolean) => void
    addSyncing: (id: string) => void
    removeSyncing: (id: string) => void
    reset: () => void

    // Spending actions
    /** Actualiza el tracking de gasto de un proveedor con una nueva transacción. */
    updateProviderSpending: (providerId: string, transaction: SpendingTransaction) => void
    /** Reinicia el período de gasto para un proveedor (normalmente al cambiar de mes). */
    resetProviderSpending: (providerId: string) => void
    /** Establece el límite de gasto mensual para un proveedor. */
    setProviderSpendingLimit: (providerId: string, limitUSD: number) => void
    /** Registra una llamada al proveedor (éxito/fallo) actualizando contadores y timestamps. */
    recordProviderRequest: (providerId: string, success: boolean) => void
}

const initialState = {
    providers: [],
    usageMap: {},
    providerStates: {},
    statusHistory: {},
    configuredProviders: {},
    providerConfigs: {},
    selectedModels: { ...DEFAULT_AI_MODELS },
    isLoading: false,
    syncingIds: [],
}

/**
 * Helper para crear estado inicial de spending tracker.
 */
function createInitialSpendingTracker(): SpendingTracker {
    const now = new Date()
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    return {
        totalUSD: 0,
        limitUSD: 10, // Default $10 USD mensual (alineado con dashboards de proveedores)
        periodStart,
        transactions: [],
    }
}

/**
 * Helper para verificar y resetear el período si cambió el mes.
 */
function checkPeriodReset(tracker: SpendingTracker): SpendingTracker {
    const now = new Date()
    const currentPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

    if (tracker.periodStart !== currentPeriodStart) {
        // Nuevo mes — resetear tracking
        return {
            ...tracker,
            totalUSD: 0,
            periodStart: currentPeriodStart,
            transactions: [],
        }
    }
    return tracker
}

export const useAIStore = create<AIState>()(
    persist(
        (set) => ({
            ...initialState,

            setProviders: (providers) => set({ providers }),
            setUsage: (id, data) => set((state) => ({ usageMap: { ...state.usageMap, [id]: data } })),
            setProviderState: (id, state) =>
                set((s) => ({ providerStates: { ...s.providerStates, [id]: state } })),
            addStatusEvent: (providerId, event) =>
                set((s) => {
                    const history = s.statusHistory[providerId] ?? []
                    // Mantener solo últimos 50 eventos
                    const newHistory = [...history, event].slice(-50)
                    return { statusHistory: { ...s.statusHistory, [providerId]: newHistory } }
                }),
            setConfigured: (id, value) =>
                set((state) => ({ configuredProviders: { ...state.configuredProviders, [id]: value } })),
            setBulkConfigured: (map) => set({ configuredProviders: map }),
            setProviderConfigs: (configs) => set({ providerConfigs: configs }),
            setSelectedModel: (providerId, modelId) =>
                set((state) => ({ selectedModels: { ...state.selectedModels, [providerId]: modelId } })),
            setLoading: (isLoading) => set({ isLoading }),
            addSyncing: (id) => set((state) => ({ syncingIds: [...state.syncingIds, id] })),
            removeSyncing: (id) => set((state) => ({ syncingIds: state.syncingIds.filter((s) => s !== id) })),
            reset: () => set(initialState),

            // ── Spending actions ────────────────────────────────────────────────

            updateProviderSpending: (providerId, transaction) =>
                set((state) => {
                    const currentState = state.providerStates[providerId]
                    if (!currentState) return state

                    // Verificar reset de período si cambió el mes
                    const currentSpending = checkPeriodReset(currentState.spending)

                    // Agregar transacción y mantener máximo 100
                    const newTransactions = [transaction, ...currentSpending.transactions].slice(0, 100)

                    const newSpending: SpendingTracker = {
                        totalUSD: Math.round((currentSpending.totalUSD + transaction.costUSD) * 1_000_000) / 1_000_000,
                        limitUSD: currentSpending.limitUSD,
                        periodStart: currentSpending.periodStart,
                        transactions: newTransactions,
                    }

                    return {
                        providerStates: {
                            ...state.providerStates,
                            [providerId]: {
                                ...currentState,
                                spending: newSpending,
                            },
                        },
                    }
                }),

            resetProviderSpending: (providerId) =>
                set((state) => {
                    const currentState = state.providerStates[providerId]
                    if (!currentState) return state

                    return {
                        providerStates: {
                            ...state.providerStates,
                            [providerId]: {
                                ...currentState,
                                spending: createInitialSpendingTracker(),
                            },
                        },
                    }
                }),

            setProviderSpendingLimit: (providerId, limitUSD) =>
                set((state) => {
                    const currentState = state.providerStates[providerId]
                    if (!currentState) return state

                    return {
                        providerStates: {
                            ...state.providerStates,
                            [providerId]: {
                                ...currentState,
                                spending: {
                                    ...currentState.spending,
                                    limitUSD,
                                },
                            },
                        },
                    }
                }),

            recordProviderRequest: (providerId, success) =>
                set((state) => {
                    const currentState = state.providerStates[providerId]
                    if (!currentState) return state
                    const now = new Date().toISOString()
                    return {
                        providerStates: {
                            ...state.providerStates,
                            [providerId]: {
                                ...currentState,
                                status: success ? 'AVAILABLE' : 'ERROR',
                                requestsSuccess: (currentState.requestsSuccess ?? 0) + (success ? 1 : 0),
                                requestsFailed: (currentState.requestsFailed ?? 0) + (success ? 0 : 1),
                                lastSuccessAt: success ? now : currentState.lastSuccessAt,
                                lastFailureAt: !success ? now : currentState.lastFailureAt,
                                errorMessage: success ? undefined : currentState.errorMessage,
                            },
                        },
                    }
                }),
        }),
        {
            name: 'forge-ai-store',
            // Solo persistir estas partes del store
            partialize: (state) => ({
                providerStates: state.providerStates,
                configuredProviders: state.configuredProviders,
                providerConfigs: state.providerConfigs,
                selectedModels: state.selectedModels,
            }),
        }
    )
)
