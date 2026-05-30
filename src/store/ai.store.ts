/**
 * ai.store.ts
 *
 * Store Zustand para el estado del Centro de IA.
 * Gestiona el catálogo de proveedores, los datos de uso,
 * y el estado de configuración (presencia de API keys).
 * Las API keys nunca se almacenan aquí — solo flags booleanos.
 */

import { create } from 'zustand'
import type { UsageData, AIProviderMeta } from '../services/ai/ai-types'

export type { AIProviderMeta } from '../services/ai/ai-types'

interface AIState {
    /** Catálogo de proveedores registrados. */
    providers: AIProviderMeta[]
    /** Mapa de datos de uso por ID de proveedor. */
    usageMap: Record<string, UsageData>
    /** Mapa de flags indicando qué proveedores tienen API key configurada. */
    configuredProviders: Record<string, boolean>
    /** Config extra por proveedor (ej. { openai: { monthlyBudgetUsd: 10 } }). */
    providerConfigs: Record<string, { monthlyBudgetUsd?: number }>
    /** Indica si hay una operación de carga global en curso. */
    isLoading: boolean
    /** IDs de proveedores que están sincronizando datos de uso en este momento. */
    syncingIds: string[]

    // Acciones
    setProviders: (providers: AIProviderMeta[]) => void
    setUsage: (id: string, data: UsageData) => void
    setConfigured: (id: string, value: boolean) => void
    setBulkConfigured: (map: Record<string, boolean>) => void
    setProviderConfigs: (configs: Record<string, { monthlyBudgetUsd?: number }>) => void
    setLoading: (value: boolean) => void
    addSyncing: (id: string) => void
    removeSyncing: (id: string) => void
    reset: () => void
}

const initialState = {
    providers: [],
    usageMap: {},
    configuredProviders: {},
    providerConfigs: {},
    isLoading: false,
    syncingIds: [],
}

export const useAIStore = create<AIState>((set) => ({
    ...initialState,

    setProviders: (providers) => set({ providers }),
    setUsage: (id, data) => set((state) => ({ usageMap: { ...state.usageMap, [id]: data } })),
    setConfigured: (id, value) =>
        set((state) => ({ configuredProviders: { ...state.configuredProviders, [id]: value } })),
    setBulkConfigured: (map) => set({ configuredProviders: map }),
    setProviderConfigs: (configs) => set({ providerConfigs: configs }),
    setLoading: (isLoading) => set({ isLoading }),
    addSyncing: (id) => set((state) => ({ syncingIds: [...state.syncingIds, id] })),
    removeSyncing: (id) => set((state) => ({ syncingIds: state.syncingIds.filter((s) => s !== id) })),
    reset: () => set(initialState),
}))
