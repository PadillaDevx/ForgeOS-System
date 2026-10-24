/**
 * ClaudeUsageCard.tsx
 *
 * Tarjeta de Claude (Pro/Max) con el mismo diseño que la de MiniMax: límite de
 * 5 h y, si viene, límite semanal, cada uno con su barra y su hora de reinicio.
 * Los datos vienen de la status line de Claude Code. El gasto de API de ForgeOS
 * queda como línea secundaria.
 */

import React from 'react'
import type { AIProviderMeta, ClaudeUsage, ClaudeWindow, ProviderState } from '../../../services/ai/ai-types'
import { useTranslation } from '../../../hooks/useTranslation'
import { openExternal } from '../../../services/github.service'
import { formatRelativeTime, formatResetTime } from '../../../services/ai/ai-status.utils'
import {
    isUsageStale,
    isWindowExpired,
    levelColor,
    usageLevel,
} from '../../../services/ai/claude-usage.view'

const CLAUDE_USAGE_URL = 'https://claude.ai/settings/usage'

interface ClaudeUsageCardProps {
    provider: AIProviderMeta
    /** `null` mientras carga la lectura inicial. */
    usage: ClaudeUsage | null
    /** Reloj de referencia en ms. */
    now: number
    /** Estado local de ForgeOS; solo se usa para el gasto de API secundario. */
    providerState: ProviderState | null
    onConfigure: () => void
    onRefresh: () => void
    isRefreshing: boolean
}

/** Tarjeta de Claude con datos de sesión desde la status line. */
export function ClaudeUsageCard({
    provider,
    usage,
    now,
    providerState,
    onConfigure,
    onRefresh,
    isRefreshing,
}: ClaudeUsageCardProps): React.JSX.Element {
    const { t } = useTranslation()
    const accentColor = provider.accentColor ?? '#6b7280'
    const hasData = usage?.status === 'ok'
    const stale = usage?.status === 'ok' && isUsageStale(usage.updatedAt, now)

    const statusLabel = !hasData ? t('ai.claude.noDataShort') : stale ? t('ai.claude.stale') : t('ai.status.available')
    const statusColor = !hasData ? '#6b7280' : stale ? '#eab308' : '#22c55e'

    return (
        <div className="tonal-surface relative rounded-xl text-left overflow-hidden">
            <span
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: accentColor }}
                aria-hidden="true"
            />

            <div className="px-4 py-4 pl-5 flex flex-col gap-3">
                {/* Fila superior: nombre + estado + configuración */}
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
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1.5 text-sm" style={{ color: statusColor }}>
                            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: statusColor }} aria-hidden="true" />
                            {statusLabel}
                        </span>
                        <button
                            type="button"
                            aria-label={`Configurar ${provider.name}`}
                            onClick={onConfigure}
                            className="rounded p-1 text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[16px]">settings</span>
                        </button>
                    </div>
                </div>

                {usage?.status === 'ok' ? (
                    <div className="space-y-3">
                        <UsageBar label={t('ai.claude.session')} win={usage.fiveHour} now={now} />
                        {usage.sevenDay && (
                            <UsageBar label={t('ai.claude.weekly')} win={usage.sevenDay} now={now} />
                        )}
                    </div>
                ) : (
                    <p className="text-code-sm font-code-sm text-on-surface-variant">
                        {t('ai.claude.noData')}
                    </p>
                )}

                {/* Pie de datos */}
                <div className="space-y-0.5 text-code-sm font-code-sm text-on-surface-variant">
                    {usage?.status === 'ok' && (
                        <p className="text-on-surface-variant/60">
                            {t('ai.usage.lastSync')}: {formatRelativeTime(new Date(usage.updatedAt).toISOString())}
                        </p>
                    )}
                    <ApiSpendLine providerState={providerState} />
                </div>

                {/* Botones de acción, mismo formato que MiniMax */}
                <div className="mt-1 flex items-center gap-2 border-t border-outline-variant/10 pt-3">
                    <button
                        type="button"
                        disabled={isRefreshing}
                        onClick={onRefresh}
                        title={t('ai.claude.refreshHint')}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-body-sm whitespace-nowrap text-on-surface-variant hover:text-on-surface border border-on-surface-variant/20 hover:border-on-surface-variant/40 transition-colors disabled:opacity-50 focus:outline-none"
                    >
                        <span className={`material-symbols-outlined text-[14px] ${isRefreshing ? 'animate-spin' : ''}`}>
                            sync
                        </span>
                        {isRefreshing ? t('ai.syncing') : t('ai.sync')}
                    </button>
                    <button
                        type="button"
                        onClick={() => openExternal(CLAUDE_USAGE_URL)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-body-sm whitespace-nowrap text-on-surface-variant hover:text-on-surface border border-on-surface-variant/20 hover:border-on-surface-variant/40 transition-colors focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                        {t('ai.claude.openShort')}
                    </button>
                </div>
            </div>
        </div>
    )
}

/** Segundos desde `now` hasta `resetsAt`, sin valores negativos. */
function secondsUntil(resetsAt: number, now: number): number {
    return Math.max(0, Math.round((resetsAt - now) / 1000))
}

/** Bloque de límite al estilo MiniMax: título + reinicio a la izquierda, cupo y uso a la derecha, barra abajo. */
function UsageBar({ label, win, now }: { label: string; win: ClaudeWindow; now: number }): React.JSX.Element {
    const { t } = useTranslation()
    const expired = isWindowExpired(win, now)
    const pct = expired ? 0 : Math.min(Math.max(win.usedPercentage, 0), 100)
    const color = levelColor(usageLevel(win.usedPercentage))
    const resetClock = new Date(win.resetsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    return (
        <div>
            <div className="mb-1 flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                    <span className="text-body-md font-medium text-on-surface">{label}</span>
                    <span className="text-code-sm font-code-sm text-on-surface-variant">
                        {expired
                            ? t('ai.claude.windowReset')
                            : `${t('ai.claude.resetsIn')} ${formatResetTime(secondsUntil(win.resetsAt, now))} · ${resetClock}`}
                    </span>
                </div>
                <div className="flex shrink-0 flex-col items-end text-right">
                    <span className="text-code-sm font-code-sm text-on-surface">{t('ai.claude.totalQuota')} 100%</span>
                    <span className="text-code-sm font-code-sm text-on-surface-variant">
                        {t('ai.claude.used')} {Math.round(pct)}%
                    </span>
                </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-700/60">
                <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct > 0 ? Math.max(pct, 2) : 0}%`, backgroundColor: color }}
                />
            </div>
        </div>
    )
}

/** Gasto de API de ForgeOS: dato secundario, solo si hay transacciones. */
function ApiSpendLine({ providerState }: { providerState: ProviderState | null }): React.JSX.Element | null {
    const { t } = useTranslation()
    const transactions = providerState?.spending?.transactions ?? []
    if (transactions.length === 0) return null

    const totalUSD = providerState?.spending?.totalUSD ?? 0

    return (
        <p className="text-on-surface-variant/60">
            {t('ai.claude.apiSpend')}: ${totalUSD.toFixed(2)} · {transactions.length}{' '}
            {transactions.length === 1 ? t('ai.request') : t('ai.requests')}
        </p>
    )
}
