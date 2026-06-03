/**
 * @file GeneratePlanModal.tsx
 *
 * Modal para seleccionar qué IA generará el PLAN.
 */

import React from 'react'
import { useTranslation } from '../../../hooks/useTranslation'

type ChatProviderId = 'claude' | 'chatgpt' | 'gemini'

interface GeneratePlanModalProps {
    onSelect: (ai: ChatProviderId) => void
    onClose: () => void
    disabled?: boolean
}

const AI_OPTIONS: { id: ChatProviderId; label: string; color: string }[] = [
    { id: 'claude', label: 'Claude', color: 'text-amber-400' },
    { id: 'chatgpt', label: 'ChatGPT', color: 'text-green-400' },
    { id: 'gemini', label: 'Gemini', color: 'text-blue-400' },
]

export function GeneratePlanModal({ onSelect, onClose, disabled }: GeneratePlanModalProps): React.JSX.Element {
    const { t } = useTranslation()
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-surface-container-low rounded-3xl w-[90%] max-w-md border border-outline-variant p-6">
                <h2 className="text-lg font-semibold text-on-surface mb-2">{t('chat.generatePlan')}</h2>
                <p className="text-sm text-on-surface-variant mb-6">
                    {t('chat.generatePlanQuestion')}
                </p>

                <div className="flex flex-col gap-3 mb-6">
                    {AI_OPTIONS.map((opt) => (
                        <button
                            key={opt.id}
                            onClick={() => onSelect(opt.id)}
                            disabled={disabled}
                            className={`w-full text-left px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-high hover:bg-surface-container-high/80 transition-colors ${opt.color} font-medium disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <button
                    onClick={onClose}
                    className="w-full text-center text-sm text-on-surface-variant hover:text-on-surface transition-colors py-2"
                >
                    {t('chat.cancel')}
                </button>
            </div>
        </div>
    )
}