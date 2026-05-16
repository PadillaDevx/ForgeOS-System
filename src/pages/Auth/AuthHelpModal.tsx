/**
 * AuthHelpModal.tsx
 *
 * Modal de ayuda con instrucciones paso a paso para completar el flujo
 * OAuth de dispositivo de GitHub.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import type { TranslationKey } from '../../i18n/translations'

interface AuthHelpModalProps {
    onClose: () => void
}

const HELP_STEPS: TranslationKey[] = [
    'auth.helpStep1',
    'auth.helpStep2',
    'auth.helpStep3',
    'auth.helpStep4',
]

/**
 * Modal de ayuda que guía al usuario por el proceso de autorización de GitHub.
 */
export function AuthHelpModal({ onClose }: AuthHelpModalProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
        >
            <div className="w-full max-w-md rounded-xl border border-outline-variant/20 bg-surface-container p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-headline-sm font-headline-sm text-on-surface">
                        {t('auth.helpTitle')}
                    </h2>
                    <button
                        onClick={onClose}
                        className="material-symbols-outlined rounded p-1 text-on-surface-variant transition-colors hover:text-primary focus:outline-none"
                        aria-label="Close"
                    >
                        close
                    </button>
                </div>
                <ol className="space-y-3">
                    {HELP_STEPS.map((key, i) => (
                        <li key={key} className="flex gap-3">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-caps font-label-caps text-on-secondary-container">
                                {i + 1}
                            </span>
                            <p className="text-body-md text-on-surface-variant">{t(key)}</p>
                        </li>
                    ))}
                </ol>
                <button
                    onClick={onClose}
                    className="mt-5 w-full rounded-lg bg-primary px-4 py-2 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none"
                >
                    {t('auth.helpClose')}
                </button>
            </div>
        </div>
    )
}
