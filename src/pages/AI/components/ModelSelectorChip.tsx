/**
 * @file ModelSelectorChip.tsx
 *
 * Chip-dropdown que permite intercambiar el modelo activo de un proveedor de IA
 * dentro del Chat PLAN.
 */

import React from 'react'
import { useAIStore } from '../../../store/ai.store'
import { AI_MODELS, DEFAULT_AI_MODELS } from '../../../constants/ai-models.constants'

type ProviderId = 'claude' | 'chatgpt' | 'gemini'

interface ModelSelectorChipProps {
    provider: ProviderId
}

const PROVIDER_THEME: Record<ProviderId, { label: string; chip: string; dot: string }> = {
    claude: {
        label: 'Claude',
        chip: 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25',
        dot: 'bg-amber-400',
    },
    chatgpt: {
        label: 'ChatGPT',
        chip: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25',
        dot: 'bg-emerald-400',
    },
    gemini: {
        label: 'Gemini',
        chip: 'bg-sky-500/15 text-sky-400 border-sky-500/30 hover:bg-sky-500/25',
        dot: 'bg-sky-400',
    },
}

export function ModelSelectorChip({ provider }: ModelSelectorChipProps): React.JSX.Element {
    const theme = PROVIDER_THEME[provider]
    const selected = useAIStore((s) => s.selectedModels[provider] ?? DEFAULT_AI_MODELS[provider])
    const setSelectedModel = useAIStore((s) => s.setSelectedModel)
    const models = AI_MODELS[provider]

    const current = models.find((m) => m.id === selected) ?? models[0]

    return (
        <label
            className={`relative inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${theme.chip}`}
            title={`Cambiar modelo de ${theme.label}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
            <span>{theme.label}</span>
            <span className="opacity-70">·</span>
            <span className="truncate max-w-[120px]">{current.label.replace(/^(Claude|GPT-|Gemini)\s?/i, '')}</span>
            <svg className="h-3 w-3 opacity-70" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <select
                value={selected}
                onChange={(e) => setSelectedModel(provider, e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
                aria-label={`Modelo de ${theme.label}`}
            >
                {models.map((m) => (
                    <option key={m.id} value={m.id}>
                        {m.label}{m.badge ? ` — ${m.badge}` : ''}
                    </option>
                ))}
            </select>
        </label>
    )
}
