/**
 * @file PlanModal.tsx
 *
 * Modal de solo lectura para mostrar el contenido del PLAN.md generado.
 */

import React from 'react'
import type { GeneratedPlan } from '../../../types/chat-plan.types'

interface PlanModalProps {
    plan: GeneratedPlan
    onClose: () => void
}

export function PlanModal({ plan, onClose }: PlanModalProps): React.JSX.Element {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-surface-container-low rounded-3xl w-[90%] max-w-2xl max-h-[80vh] flex flex-col border border-outline-variant">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant">
                    <h2 className="text-lg font-semibold text-on-surface">PLAN.md</h2>
                    <button
                        onClick={onClose}
                        className="text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content — scrollable */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    <pre className="text-sm text-on-surface whitespace-pre-wrap font-mono leading-relaxed">
                        {plan.content}
                    </pre>
                </div>
            </div>
        </div>
    )
}