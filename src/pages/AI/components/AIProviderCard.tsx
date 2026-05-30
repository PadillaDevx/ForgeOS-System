/**
 * AIProviderCard.tsx
 *
 * Tarjeta de proveedor de IA activo.
 * Muestra el estado de conexión, datos de uso (tokens/créditos/USD),
 * barra de progreso con color semafórico y controles de sincronización
 * y configuración. Sigue el mismo patrón de diseño que ProjectCard.tsx.
 */

import React from 'react'
import type { AIProviderMeta, UsageData } from '../../../services/ai/ai-types'
import { Badge } from '../../../components/ui/Badge'
import { useTranslation } from '../../../hooks/useTranslation'

/** Color de barra de progreso según porcentaje usado. */
function progressColor(pct: number): string {
    if (pct >= 90) return '#ef4444'
    if (pct >= 70) return '#eab308'
    return '#22c55e'
}

/** Formatea un valor en dólares con dos decimales. Ej: 3.14 → "$3.14 USD" */
function formatUsd(n: number): string {
    return `$${n.toFixed(2)} USD`
}

/**
 * Formatea un conteo de tokens usando sufijos legibles.
 * ≥ 1M → "X.XM", ≥ 1k → "Xk", menor → valor exacto.
 */
function formatTokens(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
    if (n >= 1_000) return `${Math.round(n / 1_000)}k`
    return n.toLocaleString()
}

interface AIProviderCardProps {
    /** Metadatos del proveedor de IA. */
    provider: AIProviderMeta
    /** Datos de uso actuales, o null si no se han cargado. */
    usage: UsageData | null
    /** Indica si el proveedor tiene una API key guardada. */
    isConfigured: boolean
    /** Indica si el proveedor está sincronizando datos en este momento. */
    isSyncing: boolean
    /** Callback al pulsar "Sincronizar". */
    onSync: () => void
    /** Callback al pulsar "Configurar" / icono de ajustes. */
    onConfigure: () => void
}

/**
 * AIProviderCard — muestra estado, uso y controles de un proveedor activo.
 */
export function AIProviderCard({
    provider,
    usage,
    isConfigured,
    isSyncing,
    onSync,
    onConfigure,
}: AIProviderCardProps): React.JSX.Element {
    const { t } = useTranslation()
    const accentColor = provider.accentColor ?? '#6b7280'
    const pct = usage?.percentageUsed ?? 0

    // Variante del badge de estado
    let badgeVariant: 'green' | 'red' | 'gray' = 'gray'
    let badgeLabel = t('ai.disconnected')
    if (isConfigured && usage && !usage.error) {
        badgeVariant = 'green'
        badgeLabel = t('ai.connected')
    } else if (isConfigured && usage?.error) {
        badgeVariant = 'red'
        badgeLabel = t('ai.connectionError')
    }

    return (
        <div className="tonal-surface relative rounded-xl text-left overflow-hidden">
            {/* Barra de acento izquierda */}
            <span
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: accentColor }}
                aria-hidden="true"
            />

            <div className="px-4 py-4 pl-5 flex flex-col gap-3">
                {/* Fila superior: nombre + badge + acciones */}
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
                        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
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

                {/* Sin configurar → CTA */}
                {!isConfigured && (
                    <button
                        type="button"
                        onClick={onConfigure}
                        className="mt-1 w-full rounded-lg border border-dashed border-on-surface-variant/30 py-3 text-body-sm text-on-surface-variant hover:border-primary/50 hover:text-primary transition-colors focus:outline-none"
                    >
                        <span className="material-symbols-outlined align-middle text-[16px] mr-1">add</span>
                        Añadir API key
                    </button>
                )}

                {/* Configurado → datos de uso */}
                {isConfigured && (
                    <>
                        {/* Error inline */}
                        {usage?.error && (
                            <p className="text-code-sm font-code-sm text-error">
                                <span className="material-symbols-outlined align-middle text-[14px] mr-1">error</span>
                                {usage.error}
                            </p>
                        )}

                        {/* Datos de uso */}
                        {usage && !usage.error && (
                            <>  
                                {/* Barra de progreso */}
                                <div>
                                    <div className="mb-1 flex items-center justify-between">
                                        <span className="text-code-sm font-code-sm text-on-surface-variant">
                                            {usage.unit === 'usd'
                                                ? `${formatUsd(usage.used)} / ${formatUsd(usage.limit)}`
                                                : `${usage.used.toLocaleString()} / ${usage.limit.toLocaleString()} ${usage.unit}`
                                            }
                                        </span>
                                        <span className="text-code-sm font-code-sm text-on-surface-variant">
                                            {pct}%
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-zinc-700/60">
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{ width: `${pct}%`, backgroundColor: progressColor(pct) }}
                                        />
                                    </div>
                                </div>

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
                                            {usage.resetDate && (
                                                <p>{t('ai.usage.resetDate')}: {new Date(usage.resetDate).toLocaleDateString()}</p>
                                            )}
                                            <p className="text-on-surface-variant/60">
                                                {t('ai.usage.lastSync')}: {new Date(usage.lastSync).toLocaleString()}
                                            </p>
                                        </>
                                    ) : (
                                        <>
                                            <p>{t('ai.usage.remaining')}: {usage.remaining.toLocaleString()} {usage.unit}</p>
                                            {usage.resetDate && (
                                                <p>{t('ai.usage.resetDate')}: {new Date(usage.resetDate).toLocaleDateString()}</p>
                                            )}
                                            {usage.estimatedCost !== undefined && (
                                                <p>{t('ai.usage.estimatedCost')}: ${usage.estimatedCost.toFixed(4)}</p>
                                            )}
                                            <p className="text-on-surface-variant/60">
                                                {t('ai.usage.lastSync')}: {new Date(usage.lastSync).toLocaleString()}
                                            </p>
                                        </>
                                    )}
                                </div>
                            </>
                        )}

                        {/* Botón de sincronización */}
                        <button
                            type="button"
                            disabled={isSyncing}
                            onClick={onSync}
                            className="flex items-center gap-1 self-start rounded-lg px-3 py-1.5 text-body-sm text-on-surface-variant hover:text-on-surface border border-on-surface-variant/20 hover:border-on-surface-variant/40 transition-colors disabled:opacity-50 focus:outline-none"
                        >
                            <span className={`material-symbols-outlined text-[14px] ${isSyncing ? 'animate-spin' : ''}`}>
                                sync
                            </span>
                            {isSyncing ? 'Sincronizando…' : t('ai.sync')}
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
