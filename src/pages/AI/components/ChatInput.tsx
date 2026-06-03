/**
 * @file ChatInput.tsx
 *
 * Input de chat con detección de menciones @.
 * Incluye botón de enviar y estado de disabled mientras hay loading.
 */

import React, { useState } from 'react'
import { parseMentions } from '../../../hooks/useChatPlan'
import { useTranslation } from '../../../hooks/useTranslation'

interface ChatInputProps {
    onSend: (text: string) => Promise<void>
    disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps): React.JSX.Element {
    const [value, setValue] = useState('')
    const [sending, setSending] = useState(false)
    const { t } = useTranslation()

    const mentions = parseMentions(value)
    const hasMentions = mentions.length > 0

    async function handleSend() {
        const trimmed = value.trim()
        if (!trimmed || disabled || sending) return

        setSending(true)
        setValue('')
        try {
            await onSend(trimmed)
        } finally {
            setSending(false)
        }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            void handleSend()
        }
    }

    return (
        <div className="flex flex-col gap-1.5">
            {hasMentions && (
                <div className="flex gap-1.5 flex-wrap">
                    {mentions.map((m) => (
                        <span
                            key={m}
                            className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                        >
                            @{m}
                        </span>
                    ))}
                </div>
            )}

            <div className="flex items-end gap-2 bg-surface-container-low rounded-2xl border border-outline-variant/50 focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20 transition-all pl-4 pr-2 py-2">
                <textarea
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t('chat.inputPlaceholder')}
                    disabled={disabled || sending}
                    rows={1}
                    className="flex-1 bg-transparent text-sm text-on-surface resize-none outline-none placeholder:text-on-surface-variant/50 disabled:opacity-50 py-1.5 max-h-32"
                />
                <button
                    onClick={() => void handleSend()}
                    disabled={!value.trim() || disabled || sending}
                    className="h-8 w-8 rounded-lg bg-primary text-on-primary flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex-shrink-0"
                    aria-label={t('chat.send')}
                    title={t('chat.sendTooltip')}
                >
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                        <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                    </svg>
                </button>
            </div>

            {!hasMentions && (
                <p className="text-[11px] text-on-surface-variant/50 px-1">
                    {t('chat.inputHintBase')} <span className="font-medium text-amber-400">@claude</span>, <span className="font-medium text-emerald-400">@chatgpt</span>, <span className="font-medium text-sky-400">@gemini</span> · {t('chat.inputHintSuffix')}
                </p>
            )}
        </div>
    )
}