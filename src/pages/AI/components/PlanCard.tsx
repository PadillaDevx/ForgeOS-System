/**
 * @file PlanCard.tsx
 *
 * Tarjeta que muestra el PLAN.md generado con opciones de Ver, Copiar y Descargar.
 */

import React, { useState } from 'react'
import type { GeneratedPlan } from '../../../types/chat-plan.types'

interface PlanCardProps {
    plan: GeneratedPlan
    onView: () => void
}

/** Tiempo relativo "hace X min". */
function timeAgo(date: Date): string {
    const diffMs = Date.now() - date.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    if (diffMin < 1) return 'hace un momento'
    if (diffMin < 60) return `hace ${diffMin} min`
    const diffH = Math.floor(diffMin / 60)
    if (diffH < 24) return `hace ${diffH}h`
    return date.toLocaleDateString('es-ES')
}

const PARTICIPANT_LABELS: Record<string, string> = {
    claude: 'Claude',
    chatgpt: 'ChatGPT',
    gemini: 'Gemini',
}

export function PlanCard({ plan, onView }: PlanCardProps): React.JSX.Element {
    const [copied, setCopied] = useState(false)

    async function handleCopy() {
        await navigator.clipboard.writeText(plan.content)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    function handleDownload() {
        const blob = new Blob([plan.content], { type: 'text/markdown' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `PLAN-${Date.now()}.md`
        a.click()
        URL.revokeObjectURL(url)
    }

    const generatedByLabel = PARTICIPANT_LABELS[plan.generatedBy] ?? plan.generatedBy

    return (
        <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4">
            <div className="flex items-center gap-2 mb-3">
                <span className="material-symbols-outlined text-[20px] text-primary">description</span>
                <div>
                    <p className="text-sm font-medium text-on-surface">PLAN.md</p>
                    <p className="text-xs text-on-surface-variant">
                        Generado por {generatedByLabel} · {timeAgo(plan.generatedAt)}
                    </p>
                </div>
            </div>

            <div className="flex gap-2">
                <button
                    onClick={onView}
                    className="text-xs px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-container-high/80 transition-colors"
                >
                    Ver
                </button>
                <button
                    onClick={() => void handleCopy()}
                    className="text-xs px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-container-high/80 transition-colors"
                >
                    {copied ? '¡Copiado!' : 'Copiar'}
                </button>
                <button
                    onClick={() => void handleDownload()}
                    className="text-xs px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-container-high/80 transition-colors"
                >
                    Descargar
                </button>
            </div>
        </div>
    )
}