/**
 * AICenter.tsx
 *
 * Página principal del Centro de IA.
 * Muestra el catálogo de proveedores de IA con estados semafóricos,
 * datos de uso reales (MiniMax) o inferidos (ChatGPT, Claude, Gemini),
 * y controles de sincronización y configuración.
 */

import React, { useEffect, useState } from 'react'
import { useAIStore } from '../../store/ai.store'
import { useAuthStore } from '../../store/auth.store'
import * as aiService from '../../services/ai.service'
import { useTranslation } from '../../hooks/useTranslation'
import { AIProviderCard } from './components/AIProviderCard'
import { AIProviderStubCard } from './components/AIProviderStubCard'
import { ClaudeUsageCard } from './components/ClaudeUsageCard'
import { useClaudeUsage } from '../../hooks/useClaudeUsage'
import { AIConfigModal } from './components/AIConfigModal'
import { AIStatusDetailModal } from './components/AIStatusDetailModal'
import { ChatPlanView } from './components/ChatPlanView'
import {
    createInitialProviderState,
    updateProviderState,
    createStatusEvent,
} from '../../services/ai/ai-status.utils'
import { registerAIResultCallback } from '../../services/ai/ai-call-wrapper'
import type { AIWrapperResult } from '../../services/ai/ai-call-wrapper'
import { ForgeAlert } from '../../services/swal'

/**
 * AICenter — página del Centro de Comandos de IA.
 * Carga el catálogo de proveedores y el estado de configuración al montar.
 * Gestiona estados semafóricos de disponibilidad.
 */
export default function AICenter(): React.JSX.Element {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const {
        providers,
        usageMap,
        providerStates,
        configuredProviders,
        syncingIds,
        setProviders,
        setBulkConfigured,
        setUsage,
        setProviderState,
        addStatusEvent,
        addSyncing,
        removeSyncing,
        providerConfigs,
        setProviderConfigs,
        statusHistory,
        updateProviderSpending,
        recordProviderRequest,
        resetProviderSpending,
    } = useAIStore()

    const [openModalId, setOpenModalId] = useState<string | null>(null)
    const { usage: claudeUsage, now: claudeNow, refresh: refreshClaude, isRefreshing: isRefreshingClaude } = useClaudeUsage()
    const [detailModalProviderId, setDetailModalProviderId] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'providers' | 'chat-plan'>('providers')

    // ─── Carga inicial ────────────────────────────────────────────────────────

    useEffect(() => {
        async function init() {
            const providersList = await aiService.getAIProviders()
            setProviders(providersList)

            // Inicializar estados para cada proveedor
            for (const provider of providersList) {
                if (!providerStates[provider.id]) {
                    const providerType = provider.id === 'minimax' ? 'real' : 'inferred'
                    const initialState = createInitialProviderState(provider.id, provider.name, providerType)
                    setProviderState(provider.id, initialState)
                }
            }

            const login = user?.login ?? ''
            if (login) {
                const keysMap = await aiService.loadAllAIKeys(login)
                setBulkConfigured(keysMap)
                const configs = await aiService.loadProviderConfig(login)
                setProviderConfigs(configs)
            }
        }

        // Registrar callback global para tracking de gasto
        registerAIResultCallback((providerId, result: AIWrapperResult) => {
            recordProviderRequest(providerId, result.success)
            if (result.success && result.costUSD !== undefined && result.model) {
                updateProviderSpending(providerId, {
                    timestamp: result.timestamp,
                    model: result.model,
                    inputTokens: result.inputTokens ?? 0,
                    outputTokens: result.outputTokens ?? 0,
                    costUSD: result.costUSD,
                })
            }
        })

        init()
    }, [setProviders, setBulkConfigured, setProviderConfigs, user?.login, providerStates, setProviderState])

    // ─── Separación de proveedores ────────────────────────────────────────────

    const activeProviders = providers.filter((p) => !p.isStub)
    const stubProviders = providers.filter((p) => p.isStub)

    // ─── Sincronización con actualización de estado ────────────────────────────

    async function handleSyncAll() {
        const targets = activeProviders.filter((p) => configuredProviders[p.id])
        const login = user?.login ?? ''
        for (const p of targets) {
            await handleSyncOne(p.id, { silent: true })
        }
        if (targets.length > 0) {
            ForgeAlert.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: `${targets.length} ${targets.length === 1 ? t('ai.request') : t('ai.requests')} · ${t('ai.usage.lastSync')}`,
                showConfirmButton: false,
                timer: 1800,
                timerProgressBar: true,
            })
        }
        // login es usado dentro de handleSyncOne; mantengo la referencia para evitar lint
        void login
    }

    async function handleSyncOne(id: string, opts: { silent?: boolean } = {}) {
        addSyncing(id)
        const login = user?.login ?? ''
        const provider = providers.find((p) => p.id === id)
        const currentState = providerStates[id]
        const isRealProvider = id === 'minimax'

        // Providers inferidos (ChatGPT/Claude/Gemini): no hay API remota de uso.
        // "Sincronizar" aquí = confirmar que la vista local está al día y registrar evento.
        if (!isRealProvider) {
            if (currentState) {
                const newState = updateProviderState(currentState, { success: true })
                setProviderState(id, newState)
                addStatusEvent(id, createStatusEvent(newState.status, 'Vista local actualizada'))
            }
            if (!opts.silent) {
                ForgeAlert.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: `${provider?.name ?? id} · ${t('ai.status.available')}`,
                    showConfirmButton: false,
                    timer: 1800,
                    timerProgressBar: true,
                })
            }
            removeSyncing(id)
            return
        }

        // Providers reales: pedir uso al backend
        const usage = await aiService.getAIUsage(id, login)

        if (usage) {
            setUsage(id, usage)

            if (currentState && provider) {
                const newState = updateProviderState(currentState, {
                    success: !usage.error,
                    errorMessage: usage.error,
                    realUsagePercent: usage.percentageUsed,
                })
                setProviderState(id, newState)

                const event = createStatusEvent(
                    newState.status,
                    usage.error ? `Error: ${usage.error}` : 'Sincronización exitosa',
                )
                addStatusEvent(id, event)
            }
        } else if (currentState) {
            const newState = updateProviderState(currentState, {
                success: false,
                errorMessage: 'No se pudieron obtener datos de uso',
            })
            setProviderState(id, newState)
            const event = createStatusEvent(newState.status, 'Sin datos de uso')
            addStatusEvent(id, event)
        }

        removeSyncing(id)
        if (!opts.silent) {
            ForgeAlert.fire({
                toast: true,
                position: 'top-end',
                icon: usage && !usage.error ? 'success' : 'error',
                title: `${provider?.name ?? id} · ${usage && !usage.error ? t('ai.usage.lastSync') : t('ai.connectionError')}`,
                showConfirmButton: false,
                timer: 2200,
                timerProgressBar: true,
            })
        }
    }

    const modalProvider = openModalId ? providers.find((p) => p.id === openModalId) ?? null : null
    const isSyncingAny = syncingIds.length > 0

    // ─── Modal de detalle ──────────────────────────────────────────────────────

    const detailProvider = detailModalProviderId
        ? providers.find((p) => p.id === detailModalProviderId) ?? null
        : null
    const detailState = detailModalProviderId ? providerStates[detailModalProviderId] : null
    const detailEvents = detailModalProviderId ? statusHistory[detailModalProviderId] ?? [] : []

    return (
        <div className="flex flex-col bg-background min-h-full">
            <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">

                {/* ── Tabs: Providers / Chat PLAN ─────────────────────────── */}
                <div className="flex gap-1 bg-surface-container-low rounded-xl p-1">
                    <button
                        onClick={() => setActiveTab('providers')}
                        className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${activeTab === 'providers'
                                ? 'bg-primary text-on-primary'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                    >
                        Proveedores
                    </button>
                    <button
                        onClick={() => setActiveTab('chat-plan')}
                        className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${activeTab === 'chat-plan'
                                ? 'bg-primary text-on-primary'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                    >
                        Chat PLAN
                    </button>
                </div>

                {activeTab === 'chat-plan' ? (
                    <div className="h-[calc(100vh-180px)] min-h-[600px] rounded-2xl border border-outline-variant overflow-hidden shadow-sm">
                        <ChatPlanView activeRepo={null} login={user?.login ?? ''} showHistorySidebar={true} />
                    </div>
                ) : (
                    <>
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
                                    {activeProviders.map((provider) =>
                                        provider.id === 'claude' ? (
                                            <ClaudeUsageCard
                                                key={provider.id}
                                                provider={provider}
                                                usage={claudeUsage}
                                                now={claudeNow}
                                                providerState={providerStates[provider.id] ?? null}
                                                onConfigure={() => setOpenModalId(provider.id)}
                                                onRefresh={() => void refreshClaude()}
                                                isRefreshing={isRefreshingClaude}
                                            />
                                        ) : (
                                            <AIProviderCard
                                                key={provider.id}
                                                provider={provider}
                                                usage={usageMap[provider.id] ?? null}
                                                providerState={providerStates[provider.id] ?? null}
                                                isConfigured={!!configuredProviders[provider.id]}
                                                isSyncing={syncingIds.includes(provider.id)}
                                                onSync={() => handleSyncOne(provider.id)}
                                                onConfigure={() => setOpenModalId(provider.id)}
                                                onViewMore={() => setDetailModalProviderId(provider.id)}
                                                onResetSpending={() => resetProviderSpending(provider.id)}
                                            />
                                        ),
                                    )}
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
                    </>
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
                    providerType={modalProvider.providerType}
                    officialDashboardUrl={modalProvider.officialDashboardUrl}
                    keySourceUrl={modalProvider.keySourceUrl}
                />
            )}

            {/* ── Modal de detalle ─────────────────────────────────────── */}
            {detailProvider && detailState && (
                <AIStatusDetailModal
                    provider={detailProvider}
                    providerState={detailState}
                    events={detailEvents}
                    isOpen={detailModalProviderId !== null}
                    onClose={() => setDetailModalProviderId(null)}
                />
            )}
        </div>
    )
}