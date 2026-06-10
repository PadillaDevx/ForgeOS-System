/**
 * @file ChatBubble.tsx
 *
 * Burbuja de mensaje para el Chat PLAN.
 * Muestra el contenido, timestamp, y maneja estados de loading y error.
 */

import React from 'react'
import type { ChatMessage } from '../../../types/chat-plan.types'

interface ChatBubbleProps {
    message: ChatMessage
}

interface ParticipantTheme {
    label: string
    avatar: string
    avatarBg: string
    avatarText: string
    bubbleBg: string
    bubbleBorder: string
    accentText: string
}

const PARTICIPANT_THEME: Record<string, ParticipantTheme> = {
    user: {
        label: 'Tú',
        avatar: 'user',
        avatarBg: 'bg-primary',
        avatarText: 'text-on-primary',
        bubbleBg: 'bg-primary/15',
        bubbleBorder: 'border-primary/30',
        accentText: 'text-primary',
    },
    claude: {
        label: 'Claude',
        avatar: 'C',
        avatarBg: 'bg-amber-500',
        avatarText: 'text-amber-950',
        bubbleBg: 'bg-amber-500/10',
        bubbleBorder: 'border-amber-500/30',
        accentText: 'text-amber-400',
    },
    chatgpt: {
        label: 'ChatGPT',
        avatar: 'G',
        avatarBg: 'bg-emerald-500',
        avatarText: 'text-emerald-950',
        bubbleBg: 'bg-emerald-500/10',
        bubbleBorder: 'border-emerald-500/30',
        accentText: 'text-emerald-400',
    },
    gemini: {
        label: 'Gemini',
        avatar: 'gemini',
        avatarBg: 'bg-sky-500',
        avatarText: 'text-sky-950',
        bubbleBg: 'bg-sky-500/10',
        bubbleBorder: 'border-sky-500/30',
        accentText: 'text-sky-400',
    },
}

function formatTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date
    return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

function LoadingDots(): React.JSX.Element {
    return (
        <div className="flex items-center gap-1.5 py-1">
            <span className="h-2 w-2 rounded-full bg-current opacity-70 animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="h-2 w-2 rounded-full bg-current opacity-70 animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="h-2 w-2 rounded-full bg-current opacity-70 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
    )
}

export function ChatBubble({ message }: ChatBubbleProps): React.JSX.Element {
    const { participant, content, timestamp, isLoading, error } = message
    const theme = PARTICIPANT_THEME[participant] ?? PARTICIPANT_THEME.user
    const isUser = participant === 'user'

    return (
        <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
            <div
                className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${theme.avatarBg} ${theme.avatarText}`}
                aria-hidden="true"
            >
                {theme.avatar === 'user' ? (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                    </svg>
                ) : theme.avatar === 'gemini' ? (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 2 L13.5 9.5 L21 11 L13.5 12.5 L12 20 L10.5 12.5 L3 11 L10.5 9.5 Z" />
                    </svg>
                ) : (
                    theme.avatar
                )}
            </div>

            <div className={`flex flex-col gap-1 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-center gap-2 text-xs ${isUser ? 'flex-row-reverse' : ''}`}>
                    <span className={`font-semibold ${theme.accentText}`}>{theme.label}</span>
                    <span className="text-on-surface-variant/70">{formatTime(timestamp)}</span>
                </div>

                <div
                    className={`rounded-2xl px-4 py-2.5 border ${theme.bubbleBg} ${error ? 'border-red-500/50' : theme.bubbleBorder
                        } ${isUser ? 'rounded-tr-sm' : 'rounded-tl-sm'}`}
                >
                    {isLoading ? (
                        <div className={theme.accentText}>
                            <LoadingDots />
                        </div>
                    ) : error ? (
                        <div className="flex items-start gap-2 text-red-400">
                            <svg className="h-4 w-4 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                <line x1="12" y1="9" x2="12" y2="13" />
                                <line x1="12" y1="17" x2="12.01" y2="17" />
                            </svg>
                            <p className="text-sm whitespace-pre-wrap leading-relaxed">{error}</p>
                        </div>
                    ) : (
                        <p className="text-sm leading-relaxed text-on-surface whitespace-pre-wrap break-words">
                            {content || <span className="italic text-on-surface-variant">(sin contenido)</span>}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}