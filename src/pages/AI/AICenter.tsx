/**
 * AICenter.tsx
 *
 * Página principal del Centro de IA.
 * Muestra el catálogo de proveedores de IA: tarjetas activas con datos de uso
 * y tarjetas stub de próximos proveedores. Permite configurar y sincronizar
 * cada proveedor desde esta misma vista.
 */

import React, { useEffect, useState } from 'react'
import { useAIStore } from '../../store/ai.store'
import { useAuthStore } from '../../store/auth.store'
import * as aiService from '../../services/ai.service'
import { useTranslation } from '../../hooks/useTranslation'
import { AIProviderCard } from './components/AIProviderCard'
import { AIProviderStubCard } from './components/AIProviderStubCard'
import { AIConfigModal } from './components/AIConfigModal'

/**
 * AICenter — página del Centro de Comandos de IA.
 * Carga el catálogo de proveedores y el estado de configuración al montar.
 */
export default function AICenter(): React.JSX.Element {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const {
        providers,
        usageMap,
        configuredProviders,
        syncingIds,
        setProviders,
        setBulkConfigured,
        setUsage,
        addSyncing,
        removeSyncing,
        providerConfigs,
        setProviderConfigs,
    } = useAIStore()

    /** ID del proveedor cuyo modal de configuración está abierto, o null si ninguno. */
    const [openModalId, setOpenModalId] = useState<string | null>(null)

    // ─── Carga inicial ────────────────────────────────────────────────────────

    useEffect(() => {
        async function init() {
            const providers = await aiService.getAIProviders()
            setProviders(providers)

            const login = user?.login ?? ''
            if (login) {
                const keysMap = await aiService.loadAllAIKeys(login)
                setBulkConfigured(keysMap)
                const configs = await aiService.loadProviderConfig(login)
                setProviderConfigs(configs)
            }
        }
        // Se ejecuta solo al montar — las dependencias son singletons estables
        init()
    }, [setProviders, setBulkConfigured, setProviderConfigs, user?.login])

    // ─── Separación de proveedores ────────────────────────────────────────────

    const activeProviders = providers.filter((p) => !p.isStub)
    const stubProviders = providers.filter((p) => p.isStub)

    // ─── Sincronización ───────────────────────────────────────────────────────

    /**
     * Sincroniza los datos de uso de todos los proveedores activos configurados.
     * Itera cada proveedor y llama al IPC de uso (el proceso principal resuelve la clave).
     */
    async function handleSyncAll() {
        const targets = activeProviders.filter((p) => configuredProviders[p.id])
        const login = user?.login ?? ''
        for (const p of targets) {
            addSyncing(p.id)
            const usage = await aiService.getAIUsage(p.id, login)
            if (usage) {
                setUsage(p.id, usage)
            }
            removeSyncing(p.id)
        }
    }

    /**
     * Sincroniza un único proveedor por ID.
     * @param id - Identificador del proveedor a sincronizar.
     */
    async function handleSyncOne(id: string) {
        addSyncing(id)
        const login = user?.login ?? ''
        const usage = await aiService.getAIUsage(id, login)
        if (usage) {
            setUsage(id, usage)
        }
        removeSyncing(id)
    }

    /** Proveedor cuyo modal está abierto (si hay uno). */
    const modalProvider = openModalId ? providers.find((p) => p.id === openModalId) ?? null : null

    const isSyncingAny = syncingIds.length > 0

    return (
        <div className="flex flex-col bg-background min-h-full">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">

                {/* ── Encabezado ─────────────────────────────────────────── */}
                <section className="flex items-start justify-between gap-stack-md">
                    <div>
                        <h1 className="text-headline-lg font-headline-lg text-on-surface">
                            {t('ai.title')}
                        </h1>
                        <p className="mt-1 text-body-md text-on-surface-variant">
                            {t('ai.subtitle')}
                        </p>
                    </div>
                    {activeProviders.some((p) => configuredProviders[p.id]) && (
                        <button
                            type="button"
                            disabled={isSyncingAny}
                            onClick={handleSyncAll}
                            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-body-sm font-semibold text-on-primary transition-opacity disabled:opacity-50"
                        >
                            <span className="material-symbols-outlined text-[16px]">sync</span>
                            {t('ai.syncAll')}
                        </button>
                    )}
                </section>

                {/* ── Proveedores activos ────────────────────────────────── */}
                {activeProviders.length > 0 && (
                    <section className="space-y-stack-sm">
                        <h2 className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-widest">
                            {t('ai.activeProviders')}
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-stack-md">
                            {activeProviders.map((provider) => (
                                <AIProviderCard
                                    key={provider.id}
                                    provider={provider}
                                    usage={usageMap[provider.id] ?? null}
                                    isConfigured={!!configuredProviders[provider.id]}
                                    isSyncing={syncingIds.includes(provider.id)}
                                    onSync={() => handleSyncOne(provider.id)}
                                    onConfigure={() => setOpenModalId(provider.id)}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* ── Próximamente ───────────────────────────────────────── */}
                {stubProviders.length > 0 && (
                    <section className="space-y-stack-sm">
                        <h2 className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-widest">
                            {t('ai.comingSoonProviders')}
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-stack-md">
                            {stubProviders.map((provider) => (
                                <AIProviderStubCard key={provider.id} provider={provider} />
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {/* ── Modal de configuración ────────────────────────────────── */}
            {modalProvider && (
                <AIConfigModal
                    providerId={modalProvider.id}
                    providerName={modalProvider.name}
                    isOpen={openModalId !== null}
                    onClose={() => setOpenModalId(null)}
                    onSaved={async () => {
                        setOpenModalId(null)
                        const login = user?.login ?? ''
                        const keysMap = await aiService.loadAllAIKeys(login)
                        setBulkConfigured(keysMap)
                        const configs = await aiService.loadProviderConfig(login)
                        setProviderConfigs(configs)
                    }}
                    currentLogin={user?.login ?? ''}
                    isConfigured={!!configuredProviders[modalProvider.id]}
                    requiresBudget={!!modalProvider.requiresBudget}
                    currentBudgetUsd={providerConfigs[modalProvider.id]?.monthlyBudgetUsd}
                />
            )}
        </div>
    )
}
