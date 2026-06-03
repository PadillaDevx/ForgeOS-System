/**
 * AIStatusDetailModal.tsx
 *
 * Modal que muestra el detalle completo del estado de un proveedor de IA.
 * Incluye estado actual, último éxito, último fallo, conteo de solicitudes
 * y historial de eventos recientes.
 */

import React from 'react'
import type { AIProviderMeta, ProviderState, ProviderStatusEvent } from '../../../services/ai/ai-types'
import { useTranslation } from '../../../hooks/useTranslation'
import { formatRelativeTime, formatCooldownTime } from '../../../services/ai/ai-status.utils'

interface AIStatusDetailModalProps {
    provider: AIProviderMeta
    providerState: ProviderState
    events: ProviderStatusEvent[]
    isOpen: boolean
    onClose: () => void
}

/** Material icon for each event status. */
function eventIcon(status: string): string {
    switch (status) {
        case 'AVAILABLE': return 'check_circle'
        case 'SATURATED': return 'block'
        case 'ERROR': return 'error'
        case 'UNVERIFIED': return 'pending'
        default: return 'circle'
    }
}

/** Color para cada estado. */
function statusColor(status: string): string {
    switch (status) {
        case 'AVAILABLE': return '#22c55e'
        case 'SATURATED': return '#ef4444'
        case 'ERROR': return '#f97316'
        case 'UNVERIFIED': return '#eab308'
        default: return '#6b7280'
    }
}

/** Traduce un estado a texto legible. */
function statusLabelKey(status: string): string {
    switch (status) {
        case 'AVAILABLE': return 'ai.status.available'
        case 'SATURATED': return 'ai.status.saturated'
        case 'ERROR': return 'ai.status.error'
        case 'UNVERIFIED': return 'ai.status.unverified'
        default: return 'ai.status.unknown'
    }
}

export function AIStatusDetailModal({
    provider,
    providerState,
    events,
    isOpen,
    onClose,
}: AIStatusDetailModalProps): React.JSX.Element | null {
    const { t } = useTranslation()

    if (!isOpen) return null

    const totalSuccess = providerState.requestsSuccess ?? 0
    const totalFailed = providerState.requestsFailed ?? 0
    const totalRequests = totalSuccess + totalFailed

    // Formatear timestamp del evento para mostrar hora
    const formatEventTime = (isoDate: string): string => {
        const date = new Date(isoDate)
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-status-modal-title"
        >
            <div
                className="tonal-surface w-full max-w-lg mx-4 rounded-2xl overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-on-surface-variant/10">
                    <div className="flex items-center gap-3">
                        <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
                            style={{
                                backgroundColor: `${provider.accentColor}22`,
                                color: provider.accentColor,
                            }}
                        >
                            {provider.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                            <h2
                                id="ai-status-modal-title"
                                className="text-title-md font-title-md text-on-surface"
                            >
                                {provider.name}
                            </h2>
                            <p className="text-body-sm text-on-surface-variant">
                                {t('ai.statusDetail.title')}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-on-surface-variant hover:text-on-surface hover:bg-on-surface-variant/10 transition-colors focus:outline-none"
                        aria-label={t('common.close')}
                    >
                        <span className="material-symbols-outlined text-[20px]">close</span>
                    </button>
                </div>

                {/* Content */}
                <div className="px-6 py-5 space-y-6 max-h-[60vh] overflow-y-auto">
                    {/* Estado actual */}
                    <section className="space-y-2">
                        <h3 className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-wider">
                            {t('ai.statusDetail.currentStatus')}
                        </h3>
                        <div className="flex items-center gap-2">
                            <span
                                className="material-symbols-outlined text-[24px]"
                                style={{ color: statusColor(providerState.status) }}
                                aria-hidden="true"
                            >
                                {eventIcon(providerState.status)}
                            </span>
                            <span
                                className="text-body-lg font-semibold"
                                style={{ color: statusColor(providerState.status) }}
                            >
                                {t(statusLabelKey(providerState.status) as never)}
                            </span>
                        </div>
                        {providerState.cooldownUntil && (
                            <p className="text-body-sm text-on-surface-variant">
                                <span className="font-medium">{t('ai.statusDetail.availableAt')}:</span>{' '}
                                {formatCooldownTime(providerState.cooldownUntil)}
                            </p>
                        )}
                    </section>

                    {/* Tiempos */}
                    <section className="space-y-2">
                        <h3 className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-wider">
                            {t('ai.statusDetail.activity')}
                        </h3>
                        <div className="space-y-1.5">
                            <p className="text-body-sm text-on-surface-variant">
                                <span className="font-medium">{t('ai.statusDetail.lastSuccess')}:</span>{' '}
                                {providerState.lastSuccessAt
                                    ? formatRelativeTime(providerState.lastSuccessAt)
                                    : t('ai.statusDetail.never')}
                            </p>
                            {providerState.lastFailureAt && (
                                <p className="text-body-sm text-on-surface-variant">
                                    <span className="font-medium">{t('ai.statusDetail.lastFailure')}:</span>{' '}
                                    {formatRelativeTime(providerState.lastFailureAt)}
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Conteo de solicitudes */}
                    <section className="space-y-2">
                        <h3 className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-wider">
                            {t('ai.statusDetail.requests')}
                        </h3>
                        <p className="text-body-md text-on-surface">
                            <span className="font-semibold">{totalRequests}</span>{' '}
                            {t('ai.statusDetail.totalRequests')}
                            {' '}(
                            <span className="text-[color:rgb(34_197_94)]">{totalSuccess}</span> {t('ai.statusDetail.successCount')}
                            {' · '}
                            <span className="text-[color:rgb(239_68_68)]">{totalFailed}</span> {t('ai.statusDetail.failureCount')}
                            )
                        </p>
                    </section>

                    {/* Historial de eventos */}
                    {events.length > 0 && (
                        <section className="space-y-2">
                            <h3 className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-wider">
                                {t('ai.statusDetail.history')}
                            </h3>
                            <div className="space-y-1 max-h-48 overflow-y-auto">
                                {events
                                    .slice()
                                    .reverse()
                                    .map((event, index) => (
                                        <div
                                            key={index}
                                            className="flex items-start gap-2 py-1.5 px-2 rounded-lg hover:bg-on-surface-variant/5 transition-colors"
                                        >
                                            <span className="text-sm shrink-0 mt-0.5">
                                                {formatEventTime(event.timestamp)}
                                            </span>
                                            <span
                                                className="material-symbols-outlined text-[16px] mt-0.5"
                                                style={{ color: statusColor(event.status) }}
                                                aria-hidden="true"
                                            >
                                                {eventIcon(event.status)}
                                            </span>
                                            <span className="text-body-sm text-on-surface-variant">
                                                {t(statusLabelKey(event.status) as never)}
                                            </span>
                                            {event.description && (
                                                <span className="text-body-sm text-on-surface-variant/70 truncate">
                                                    — {event.description}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        </section>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-on-surface-variant/10">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-lg bg-primary px-4 py-2.5 text-body-md font-semibold text-on-primary hover:opacity-90 transition-opacity focus:outline-none"
                    >
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    )
}