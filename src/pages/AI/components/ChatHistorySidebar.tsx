/**
 * @file ChatHistorySidebar.tsx
 *
 * Sidebar que muestra el historial de sesiones de Chat PLAN.
 * Permite cambiar entre sesiones, crear nuevas o eliminar existentes.
 */

import React from 'react'
import { useChatSessionsStore } from '../../../store/chat-sessions.store'
import { useTranslation } from '../../../hooks/useTranslation'
import { useLanguageStore } from '../../../store/language.store'
import { getLocale } from '../../../utils/locale.utils'
import type { ChatSession } from '../../../types/chat-plan.types'
import type { TranslationKey } from '../../../i18n/translations'

interface ChatHistorySidebarProps {
    /** Callback cuando se selecciona una sesión diferente. */
    onSessionChange?: (sessionId: string) => void
}

function formatRelativeTime(date: Date, language: 'es' | 'en', t: (k: TranslationKey) => string): string {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)
    const locale = getLocale(language)

    if (diffMins < 1) return t('chat.relativeNow')
    if (diffMins < 60) return language === 'es' ? `hace ${diffMins}m` : `${diffMins}m ago`
    if (diffHours < 24) return language === 'es' ? `hace ${diffHours}h` : `${diffHours}h ago`
    if (diffDays === 1) return t('chat.relativeYesterday')
    if (diffDays < 7) return language === 'es' ? `hace ${diffDays}d` : `${diffDays}d ago`
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

export function ChatHistorySidebar({ onSessionChange }: ChatHistorySidebarProps): React.JSX.Element {
    const {
        sessions,
        activeSessionId,
        setActiveSession,
        createNewSession,
        deleteSession,
    } = useChatSessionsStore()
    const { t } = useTranslation()
    const { language } = useLanguageStore()

    const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null)

    function handleSelectSession(session: ChatSession) {
        setActiveSession(session.id)
        onSessionChange?.(session.id)
    }

    function handleNewChat() {
        createNewSession(null)
    }

    function handleDelete(e: React.MouseEvent, sessionId: string) {
        e.stopPropagation()
        if (confirmDelete === sessionId) {
            deleteSession(sessionId)
            setConfirmDelete(null)
        } else {
            setConfirmDelete(sessionId)
            // Reset después de 3 segundos
            setTimeout(() => setConfirmDelete(null), 3000)
        }
    }

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-2.5 py-2 border-b border-outline-variant/60">
                <button
                    onClick={handleNewChat}
                    className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-primary/15 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"
                >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                    {t('chat.newConversation')}
                </button>
            </div>

            {/* Lista de sesiones */}
            <div className="flex-1 overflow-y-auto py-1.5">
                {sessions.length === 0 && (
                    <div className="px-3 py-6 text-center text-xs text-on-surface-variant/70">
                        {t('chat.emptyConversations')}
                    </div>
                )}

                {sessions.map((session) => (
                    <div
                        key={session.id}
                        onClick={() => handleSelectSession(session)}
                        className={`group mx-1.5 mb-0.5 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${session.id === activeSessionId
                                ? 'bg-primary/15 text-on-surface'
                                : 'text-on-surface-variant hover:bg-surface-container-high/60 hover:text-on-surface'
                            }`}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate leading-snug">{session.title}</p>
                                <p className="text-[10px] opacity-70 mt-0.5">
                                    {formatRelativeTime(new Date(session.createdAt), language, t)}
                                    {session.messages.length > 0 && (
                                        <span className="ml-1">· {session.messages.length}</span>
                                    )}
                                </p>
                            </div>

                            <button
                                onClick={(e) => handleDelete(e, session.id)}
                                className={`text-[10px] px-1 py-0.5 rounded transition-colors ${confirmDelete === session.id
                                        ? 'bg-error text-on-error'
                                        : 'opacity-0 group-hover:opacity-100 hover:bg-error-container text-on-error-container'
                                    }`}
                                title={confirmDelete === session.id ? t('chat.deleteConfirm') : t('chat.delete')}
                            >
                                <span className="material-symbols-outlined text-[12px] align-middle">
                                    {confirmDelete === session.id ? 'check' : 'close'}
                                </span>
                            </button>
                        </div>

                        {session.repoContext && (
                            <p className="text-[10px] opacity-60 mt-0.5 truncate flex items-center gap-1">
                                <svg className="h-2.5 w-2.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                                </svg>
                                <span className="truncate">{session.repoContext.repoName}</span>
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}