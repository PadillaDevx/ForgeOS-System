/**
 * AIProviderStubCard.tsx
 *
 * Tarjeta de proveedor de IA próximo (stub).
 * Muestra el nombre del proveedor, badge "Próximamente", una descripción
 * corta y un enlace al panel oficial. La tarjeta aparece con opacidad reducida
 * para indicar que aún no está disponible.
 */

import React from 'react'
import type { AIProviderMeta } from '../../../store/ai.store'
import { Badge } from '../../../components/ui/Badge'
import { openExternal } from '../../../services/github.service'
import { useTranslation } from '../../../hooks/useTranslation'
import type { TranslationKey } from '../../../i18n/translations'

interface AIProviderStubCardProps {
    /** Metadatos del proveedor stub. */
    provider: AIProviderMeta
}

/**
 * AIProviderStubCard — tarjeta de proveedor no disponible aún.
 */
export function AIProviderStubCard({ provider }: AIProviderStubCardProps): React.JSX.Element {
    const { t } = useTranslation()
    const accentColor = provider.accentColor ?? '#6b7280'
    const description = t(provider.descriptionKey as TranslationKey)

    return (
        <div className="tonal-surface relative rounded-xl overflow-hidden opacity-60">
            {/* Barra de acento izquierda */}
            <span
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: accentColor }}
                aria-hidden="true"
            />

            <div className="px-4 py-4 pl-5 flex flex-col gap-3">
                {/* Fila superior: nombre + badge */}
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
                    <Badge variant="gray">{t('ai.comingSoon')}</Badge>
                </div>

                {/* Descripción */}
                <p className="text-code-sm font-code-sm text-on-surface-variant leading-relaxed">
                    {description}
                </p>

                {/* Enlace al panel oficial */}
                {provider.officialDashboardUrl && (
                    <button
                        type="button"
                        onClick={() => openExternal(provider.officialDashboardUrl!)}
                        className="flex items-center gap-1 self-start text-body-sm text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                        {t('ai.viewDashboard')}
                    </button>
                )}
            </div>
        </div>
    )
}
