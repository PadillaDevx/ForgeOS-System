/**
 * @file ChatPlanView.tsx
 *
 * Vista principal del Chat PLAN — sala de arquitectura virtual.
 * Ensambla burbujas de chat, input, y controles de generación de planes.
 */

import React, { useState, useRef, useEffect } from 'react'
import { useChatPlan } from '../../../hooks/useChatPlan'
import { ChatBubble } from './ChatBubble'
import { ChatInput } from './ChatInput'
import { PlanCard } from './PlanCard'
import { PlanModal } from './PlanModal'
import { GeneratePlanModal } from './GeneratePlanModal'
import { ChatHistorySidebar } from './ChatHistorySidebar'
import { ModelSelectorChip } from './ModelSelectorChip'
import { useTranslation } from '../../../hooks/useTranslation'

interface ChatPlanViewProps {
    activeRepo: {
        repoName: string
        description: string
        stack: string[]
        openIssues: number
        openPRs: number
    } | null
    /** Login del usuario GitHub activo para cargar API keys. */
    login: string
    /** Si true, muestra el sidebar de historial a la izquierda. */
    showHistorySidebar?: boolean
}

/** Indica si ya hay al menos un mensaje de IA en la sesión. */
function hasIAMessage(messages: ReturnType<typeof useChatPlan>['session']['messages']): boolean {
    return messages.some((m) => m.participant !== 'user' && !m.isLoading)
}

export function ChatPlanView({ activeRepo, login, showHistorySidebar = false }: ChatPlanViewProps): React.JSX.Element {
    const { session, isLoading, sendMessage, generatePlan } = useChatPlan({ activeRepo, login })
    const { t } = useTranslation()
    const [showPlanModal, setShowPlanModal] = useState(false)
    const [showGenerateModal, setShowGenerateModal] = useState(false)

    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Auto-scroll al último mensaje
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [session.messages])

    const canGenerate = hasIAMessage(session.messages)

    async function handleGeneratePlan(by: 'claude' | 'chatgpt' | 'gemini') {
        setShowGenerateModal(false)
        await generatePlan(by)
        setShowPlanModal(true)
    }

    return (
        <div className="flex flex-row h-full bg-surface">
            {/* Sidebar de historial (opcional) */}
            {showHistorySidebar && (
                <div className="w-56 border-r border-outline-variant flex-shrink-0 bg-surface-container-low/40">
                    <ChatHistorySidebar />
                </div>
            )}

            {/* Área principal de chat */}
            <div className="flex flex-col flex-1 min-w-0">
                {/* Header */}
                <div className="flex items-center justify-between gap-3 px-5 py-2.5 border-b border-outline-variant bg-surface-container/40 backdrop-blur-sm">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="h-8 w-8 rounded-lg bg-primary/15 flex items-center justify-center text-primary flex-shrink-0">
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-semibold text-on-surface leading-tight truncate">
                                Chat PLAN
                                {activeRepo && (
                                    <span className="text-on-surface-variant font-normal"> · {activeRepo.repoName}</span>
                                )}
                            </h2>
                            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                <ModelSelectorChip provider="claude" />
                                <ModelSelectorChip provider="chatgpt" />
                                <ModelSelectorChip provider="gemini" />
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowGenerateModal(true)}
                        disabled={!canGenerate || isLoading}
                        className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 flex-shrink-0"
                        title={t('chat.generatePlanTooltip')}
                    >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z" />
                        </svg>
                        <span>{t('chat.generatePlan')}</span>
                    </button>
                </div>

                {/* Mensajes */}
                <div className="flex-1 overflow-y-auto">
                    <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
                        {session.messages.length === 0 ? (
                            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center max-w-md mx-auto">
                                <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary mb-5 shadow-sm">
                                    <svg className="h-10 w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-semibold text-on-surface mb-2">Inicia una conversación</h3>
                                <p className="text-sm text-on-surface-variant mb-5 leading-relaxed">
                                    Menciona a una IA usando <code className="px-1.5 py-0.5 rounded bg-surface-container-high text-primary text-xs">@</code> para dirigir tu mensaje.
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <code className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">@claude</code>
                                    <code className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">@chatgpt</code>
                                    <code className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400 text-xs font-semibold">@gemini</code>
                                </div>
                            </div>
                        ) : (
                            session.messages.map((msg) => <ChatBubble key={msg.id} message={msg} />)
                        )}

                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Plan generado */}
                {session.plan && !showPlanModal && (
                    <div className="max-w-3xl w-full mx-auto px-6 pb-2">
                        <PlanCard plan={session.plan} onView={() => setShowPlanModal(true)} />
                    </div>
                )}

                {/* Input */}
                <div className="border-t border-outline-variant bg-surface-container/40">
                    <div className="max-w-3xl mx-auto px-6 py-3">
                        <ChatInput onSend={sendMessage} disabled={isLoading} />
                    </div>
                </div>

                {/* Modales */}
                {showPlanModal && session.plan && (
                    <PlanModal plan={session.plan} onClose={() => setShowPlanModal(false)} />
                )}
                {showGenerateModal && (
                    <GeneratePlanModal
                        onSelect={handleGeneratePlan}
                        onClose={() => setShowGenerateModal(false)}
                        disabled={isLoading}
                    />
                )}
            </div>
        </div>
    )
}
