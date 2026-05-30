/**
 * ai.store.ts
 *
 * Store Zustand para el estado del Centro de IA.
 * Gestiona el catálogo de proveedores, los datos de uso,
 * y el estado de configuración (presencia de API keys).
 * Las API keys nunca se almacenan aquí — solo flags booleanos.
 */

import { create } from 'zustand'
import type { UsageData } from '../services/ai/ai-provider.interface'

/**
 * Metadatos de un proveedor de IA expuestos al renderer.
 * No contiene claves ni información sensible.
 */
export interface AIProviderMeta {
    /** Identificador único del proveedor (minúsculas, sin espacios). */
    id: string
    /** Nombre visible del proveedor. */
    name: string
    /** Indica si el proveedor es un stub (sin API real disponible aún). */
    isStub: boolean
    /** URL del panel oficial del proveedor, para stubs. */
    officialDashboardUrl?: string
}

interface AIState {
    /** Catálogo de proveedores registrados. */
    providers: AIProviderMeta[]
    /** Mapa de datos de uso por ID de proveedor. */
    usageMap: Record<string, UsageData>
    /** Mapa de flags indicando qué proveedores tienen API key configurada. */
    configuredProviders: Record<string, boolean>
    /** Indica si hay una operación de carga global en curso. */
    isLoading: boolean
    /** IDs de proveedores que están sincronizando datos de uso en este momento. */
    syncingIds: string[]

    // Acciones
    setProviders: (providers: AIProviderMeta[]) => void
    setUsage: (id: string, data: UsageData) => void
    setConfigured: (id: string, value: boolean) => void
    setBulkConfigured: (map: Record<string, boolean>) => void
    setLoading: (value: boolean) => void
    addSyncing: (id: string) => void
    removeSyncing: (id: string) => void
    reset: () => void
}

const initialState = {
    providers: [],
    usageMap: {},
    configuredProviders: {},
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
    setLoading: (isLoading) => set({ isLoading }),
    addSyncing: (id) => set((state) => ({ syncingIds: [...state.syncingIds, id] })),
    removeSyncing: (id) => set((state) => ({ syncingIds: state.syncingIds.filter((s) => s !== id) })),
    reset: () => set(initialState),
}))
