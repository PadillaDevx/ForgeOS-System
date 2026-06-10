/**
 * AIProviderCard.tsx
 *
 * Tarjeta de proveedor de IA activo.
 * Muestra estado semafórico, datos de uso (tokens/créditos/USD),
 * barra de progreso y controles de sincronización/configuración.
 */

import React from 'react'
import type { AIProviderMeta, UsageData, ProviderState, ProviderStatus } from '../../../services/ai/ai-types'
import { Badge } from '../../../components/ui/Badge'
import { useTranslation } from '../../../hooks/useTranslation'
import type { TranslationKey } from '../../../i18n/translations'
import { formatRelativeTime, formatCooldownTime, formatResetTime } from '../../../services/ai/ai-status.utils'

/** Color de barra de progreso según porcentaje usado. */
function progressColor(pct: number): string {
    if (pct >= 90) return '#ef4444'
    if (pct >= 70) return '#eab308'
    return '#22c55e'
}

/** Formatea un valor en dólares con dos decimales. */
function formatUsd(n: number): string {
    return `$${n.toFixed(2)} USD`
}

/**
 * Formatea un costo acumulado con precisión adaptativa, estilo OpenAI/Claude.
 * - Si >= $0.01 → "$X.XX"
 * - Si > $0 pero < $0.01 → "<$0.01"
 * - Si exactamente 0 → "$0.00"
 */
function formatSpend(n: number): string {
    if (n === 0) return '$0.00'
    if (n < 0.01) return '<$0.01'
    return `$${n.toFixed(2)}`
}

/** Formatea un conteo de tokens usando sufijos legibles. */
function formatTokens(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
    if (n >= 1_000) return `${Math.round(n / 1_000)}k`
    return n.toLocaleString()
}

/** Obtiene el color del indicador según el estado. */
function statusIndicatorColor(status: ProviderStatus): string {
    switch (status) {
        case 'AVAILABLE': return '#22c55e'
        case 'SATURATED': return '#ef4444'
        case 'ERROR': return '#f97316'
        case 'UNVERIFIED': return '#eab308'
    }
}

/** Obtiene la clave i18n del estado. */
function statusLabelKey(status: ProviderStatus): TranslationKey {
    switch (status) {
        case 'AVAILABLE': return 'ai.status.available'
        case 'SATURATED': return 'ai.status.saturated'
        case 'ERROR': return 'ai.status.error'
        case 'UNVERIFIED': return 'ai.status.unverified'
    }
}

interface AIProviderCardProps {
    provider: AIProviderMeta
    usage: UsageData | null
    providerState?: ProviderState | null
    isConfigured: boolean
    isSyncing: boolean
    onSync: () => void
    onConfigure: () => void
    onViewMore?: () => void
    /** Callback opcional para resetear el gasto acumulado del proveedor. */
    onResetSpending?: () => void
}

/**
 * AIProviderCard — muestra estado semafórico, uso y controles de un proveedor activo.
 * Soporta tanto providers reales (MiniMax) como inferidos (ChatGPT, Claude, etc).
 */
export function AIProviderCard({
    provider,
    usage,
    providerState,
    isConfigured,
    isSyncing,
    onSync,
    onConfigure,
    onViewMore,
    onResetSpending,
}: AIProviderCardProps): React.JSX.Element {
    const { t } = useTranslation()
    const accentColor = provider.accentColor ?? '#6b7280'
    const pct = usage?.percentageUsed ?? providerState?.usagePercent ?? 0
    const isRealProvider = provider.providerType === 'real' || provider.id === 'minimax'
    const rawStatus = providerState?.status ?? 'UNVERIFIED'
    // Providers inferidos: si están configurados y no hay error reciente, se consideran disponibles
    const status: ProviderStatus =
        !isRealProvider && isConfigured && rawStatus === 'UNVERIFIED' ? 'AVAILABLE' : rawStatus
    const hasSpendingHistory = !isRealProvider && (providerState?.spending?.transactions?.length ?? 0) > 0
    const showResetButton = Boolean(onResetSpending) && hasSpendingHistory

    return (
        <div className="tonal-surface relative rounded-xl text-left overflow-hidden">
            {/* Barra de acento izquierda */}
            <span
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: accentColor }}
                aria-hidden="true"
            />

            <div className="px-4 py-4 pl-5 flex flex-col gap-3">
                {/* Fila superior: nombre + estado + acciones */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold"
                            style={{ backgroundColor: `${accentColor}22`, color: accentColor }}
                        >
                            {provider.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="truncate text-body-md font-semibold text-on-surface">
                            {provider.name}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        {isConfigured ? (
                            <span
                                className="inline-flex items-center gap-1.5 text-sm"
                                title={`Estado: ${status}`}
                            >
                                <span
                                    className="inline-block h-2 w-2 rounded-full"
                                    style={{ backgroundColor: statusIndicatorColor(status) }}
                                    aria-hidden="true"
                                />
                                <span style={{ color: statusIndicatorColor(status) }}>
                                    {t(statusLabelKey(status))}
                                </span>
                            </span>
                        ) : (
                            <Badge variant="gray">{t('ai.disconnected')}</Badge>
                        )}
                        <button
                            type="button"
                            aria-label={`Configurar ${provider.name}`}
                            onClick={onConfigure}
                            className="rounded p-1 text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[16px]">settings</span>
                        </button>
                        {showResetButton && (
                            <button
                                type="button"
                                aria-label={t('ai.resetTooltip')}
                                title={t('ai.resetTooltip')}
                                onClick={onResetSpending}
                                className="rounded p-1 text-on-surface-variant hover:text-error transition-colors focus:outline-none"
                            >
                                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Sin configurar → CTA */}
                {!isConfigured && (
                    <button
                        type="button"
                        onClick={onConfigure}
                        className="mt-1 w-full rounded-lg border border-dashed border-on-surface-variant/30 py-3 text-body-sm text-on-surface-variant hover:border-primary/50 hover:text-primary transition-colors focus:outline-none"
                    >
                        <span className="material-symbols-outlined align-middle text-[16px] mr-1">add</span>
                        {t('ai.addApiKey')}
                    </button>
                )}

                {/* Configurado → estado y datos */}
                {isConfigured && (
                    <>
                        {/* Mensaje de error inline (solo para providers reales) */}
                        {isRealProvider && providerState?.errorMessage && (
                            <p className="text-code-sm font-code-sm text-error">
                                <span className="material-symbols-outlined align-middle text-[14px] mr-1">error</span>
                                {providerState.errorMessage}
                            </p>
                        )}

                        {/* Provider real (MiniMax) → mostrar métricas */}
                        {isRealProvider && usage && !usage.error && (
                            <>
                                {/* Si la API expone reset 5h + semanal → estilo dashboard MiniMax */}
                                {usage.resetInSeconds !== undefined || usage.weeklyPercentageUsed !== undefined ? (
                                    <div className="space-y-3">
                                        {/* Barra 5h */}
                                        {usage.resetInSeconds !== undefined && (
                                            <UsageBar
                                                label={t('ai.usage.session5h')}
                                                pct={pct}
                                                resetLabel={t('ai.usage.resetsIn')}
                                                resetValue={formatResetTime(usage.resetInSeconds)}
                                                totalQuotaLabel={t('ai.usage.totalQuota')}
                                            />
                                        )}
                                        {/* Barra semanal */}
                                        {usage.weeklyPercentageUsed !== undefined && (
                                            <UsageBar
                                                label={t('ai.usage.weekly')}
                                                pct={usage.weeklyPercentageUsed}
                                                resetLabel={t('ai.usage.resetsIn')}
                                                resetValue={formatResetTime(usage.weeklyResetInSeconds)}
                                                totalQuotaLabel={t('ai.usage.totalQuota')}
                                            />
                                        )}
                                    </div>
                                ) : (
                                    /* Fallback: barra única clásica */
                                    <div>
                                        <div className="mb-1 flex items-center justify-between">
                                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                                {usage.unit === 'usd'
                                                    ? `${formatUsd(usage.used)} / ${formatUsd(usage.limit)}`
                                                    : `${usage.used.toLocaleString()} / ${usage.limit.toLocaleString()} ${usage.unit}`
                                                }
                                            </span>
                                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                                {pct.toFixed(0)}%
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-zinc-700/60">
                                            <div
                                                className="h-full rounded-full transition-all"
                                                style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: progressColor(pct) }}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Detalle de uso */}
                                <div className="space-y-0.5 text-code-sm font-code-sm text-on-surface-variant">
                                    {usage.unit === 'usd' ? (
                                        <>
                                            <p>{t('ai.usage.currentCost')}: {formatUsd(usage.used)}</p>
                                            <p>{t('ai.usage.monthlyBudget')}: {formatUsd(usage.limit)}</p>
                                            <p>{t('ai.usage.remaining')}: {formatUsd(usage.remaining)}</p>
                                            {usage.totalTokens !== undefined && (
                                                <p>{t('ai.usage.totalTokens')}: {formatTokens(usage.totalTokens)}</p>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <p>{t('ai.usage.remaining')}: {usage.remaining.toLocaleString()} {usage.unit}</p>
                                            <p>{t('ai.usage.used')}: {usage.used.toLocaleString()} {usage.unit}</p>
                                        </>
                                    )}
                                    <p className="text-on-surface-variant/60">
                                        {t('ai.usage.lastSync')}: {formatRelativeTime(usage.lastSync)}
                                    </p>
                                </div>
                            </>
                        )}

                        {/* Provider inferido → mostrar gasto + tokens + última llamada */}
                        {!isRealProvider && (() => {
                            const spending = providerState?.spending
                            const totalUSD = spending?.totalUSD ?? 0
                            const limitUSD = spending?.limitUSD ?? 5
                            const spentPct = limitUSD > 0 ? (totalUSD / limitUSD) * 100 : 0
                            const transactions = spending?.transactions ?? []
                            const totalInput = transactions.reduce((acc, tx) => acc + (tx.inputTokens ?? 0), 0)
                            const totalOutput = transactions.reduce((acc, tx) => acc + (tx.outputTokens ?? 0), 0)
                            const totalTokens = totalInput + totalOutput
                            const requests = transactions.length
                            const lastTx = transactions[0]
                            const lastUsedIso = lastTx?.timestamp ?? providerState?.lastSuccessAt

                            return (
                                <>
                                    {/* Barra de gasto vs presupuesto — estilo Claude Console */}
                                    <div>
                                        <div className="mb-1 flex items-baseline justify-between gap-2">
                                            <span className="text-body-sm text-on-surface">
                                                <span className="font-semibold">USD {totalUSD.toFixed(2)}</span>
                                                <span className="text-on-surface-variant"> {t('ai.spent')}</span>
                                            </span>
                                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                                {spentPct < 1 ? '<1%' : `${spentPct.toFixed(0)}%`} {t('ai.of')} {formatUsd(limitUSD)}
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-zinc-700/60">
                                            <div
                                                className="h-full rounded-full transition-all"
                                                style={{
                                                    width: `${Math.max(Math.min(spentPct, 100), totalUSD > 0 ? 2 : 0)}%`,
                                                    backgroundColor: progressColor(spentPct),
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* Métricas de uso — estilo Google AI Studio / OpenAI */}
                                    <div className="space-y-0.5 text-code-sm font-code-sm text-on-surface-variant">
                                        <p className="flex items-center gap-2">
                                            <span className="material-symbols-outlined text-[14px]">token</span>
                                            <span>
                                                <span className="text-on-surface">{totalTokens.toLocaleString()}</span> tokens
                                                {totalTokens > 0 && (
                                                    <span className="text-on-surface-variant/60">
                                                        {' '}({totalInput.toLocaleString()} {t('ai.tokensIn')} · {totalOutput.toLocaleString()} {t('ai.tokensOut')})
                                                    </span>
                                                )}
                                            </span>
                                        </p>
                                        <p className="flex items-center gap-2">
                                            <span className="material-symbols-outlined text-[14px]">sync_alt</span>
                                            <span>
                                                <span className="text-on-surface">{requests}</span> {requests === 1 ? t('ai.request') : t('ai.requests')}
                                                {totalUSD > 0 && (
                                                    <span className="text-on-surface-variant/60"> · {formatSpend(totalUSD)} {t('ai.totalSuffix')}</span>
                                                )}
                                            </span>
                                        </p>
                                        {lastUsedIso && (
                                            <p className="text-on-surface-variant/60">
                                                {t('ai.lastResponse')}: {formatRelativeTime(lastUsedIso)}
                                            </p>
                                        )}
                                        {providerState?.cooldownUntil && (
                                            <p>
                                                {t('ai.availableAgain')}: {formatCooldownTime(providerState.cooldownUntil)}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )
                        })()}

                        {/* Historial simple (solo para providers reales) */}
                        {isRealProvider && providerState?.lastFailureAt && (
                            <div className="text-code-sm font-code-sm text-on-surface-variant/60">
                                <p>{t('ai.lastError')}: {formatRelativeTime(providerState.lastFailureAt)}</p>
                            </div>
                        )}

                        {/* Conteo de solicitudes */}
                        {(providerState?.requestsSuccess || providerState?.requestsFailed) && (
                            <p className="text-code-sm font-code-sm text-on-surface-variant/60">
                                {providerState?.requestsSuccess ?? 0} {t('ai.statusDetail.successCount')} · {providerState?.requestsFailed ?? 0} {t('ai.statusDetail.failureCount')}
                            </p>
                        )}

                        {/* Botones de acciones */}
                        <div className="mt-1 flex items-center gap-2 border-t border-outline-variant/10 pt-3">
                            <button
                                type="button"
                                disabled={isSyncing}
                                onClick={onSync}
                                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-body-sm whitespace-nowrap text-on-surface-variant hover:text-on-surface border border-on-surface-variant/20 hover:border-on-surface-variant/40 transition-colors disabled:opacity-50 focus:outline-none"
                            >
                                <span className={`material-symbols-outlined text-[14px] ${isSyncing ? 'animate-spin' : ''}`}>
                                    {isRealProvider ? 'sync' : 'verified'}
                                </span>
                                {isSyncing
                                    ? (isRealProvider ? t('ai.syncing') : t('ai.verifying'))
                                    : (isRealProvider ? t('ai.sync') : t('ai.verify'))
                                }
                            </button>
                            {onViewMore && (
                                <button
                                    type="button"
                                    onClick={onViewMore}
                                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-body-sm whitespace-nowrap text-on-surface-variant hover:text-on-surface border border-on-surface-variant/20 hover:border-on-surface-variant/40 transition-colors focus:outline-none"
                                >
                                    <span className="material-symbols-outlined text-[14px]">info</span>
                                    {t('ai.viewMore')}
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

/**
 * UsageBar — barra horizontal estilo dashboard MiniMax.
 * Layout:
 *   [Label]                                [Total quota 100%]
 *   [Resets in ...]                        [Used N%]
 *   [================|            ]
 */
interface UsageBarProps {
    label: string
    pct: number
    resetLabel: string
    resetValue: string
    totalQuotaLabel: string
}

function UsageBar({ label, pct, resetLabel, resetValue, totalQuotaLabel }: UsageBarProps): React.JSX.Element {
    return (
        <div>
            <div className="mb-1 flex items-start justify-between gap-2">
                <div className="flex flex-col">
                    <span className="text-body-sm font-medium text-on-surface">{label}</span>
                    {resetValue && (
                        <span className="text-code-sm font-code-sm text-on-surface-variant">
                            {resetLabel} {resetValue}
                        </span>
                    )}
                </div>
                <div className="flex flex-col items-end text-right">
                    <span className="text-code-sm font-code-sm text-on-surface">
                        {totalQuotaLabel} 100%
                    </span>
                    <span className="text-code-sm font-code-sm text-on-surface-variant">
                        Used {pct.toFixed(0)}%
                    </span>
                </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-700/60">
                <div
                    className="h-full rounded-full transition-all"
                    style={{
                        width: `${Math.max(Math.min(pct, 100), pct > 0 ? 2 : 0)}%`,
                        backgroundColor: progressColor(pct),
                    }}
                />
            </div>
        </div>
    )
}
