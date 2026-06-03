/**
 * @file chat-sessions.store.ts
 *
 * Store Zustand para gestionar múltiples sesiones de Chat PLAN.
 * Persiste en localStorage para sobrevivir reinicios de la app,
 * pero se reinicia cuando el usuario crea explícitamente una nueva sesión.
 *
 * El historial de sesiones persiste; la sesión activa se mantiene
 * al navegar entre secciones.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ChatSession, ChatMessage, RepoContext, GeneratedPlan } from '../types/chat-plan.types'

/** Tiempo actual como Date. */
function now(): Date {
    return new Date()
}

/** Genera un ID único. */
function generateId(): string {
    return crypto.randomUUID()
}

/**
 * Crea una sesión vacía con valores por defecto.
 */
function createEmptySession(repoContext: RepoContext | null = null): ChatSession {
    return {
        id: generateId(),
        createdAt: now(),
        title: 'Nueva conversación',
        repoContext,
        messages: [],
        plan: null,
    }
}

/** Estado del store de sesiones de chat. */
interface ChatSessionsState {
    /** Lista de sesiones guardadas (historial). */
    sessions: ChatSession[]
    /** ID de la sesión activa actual. Null si no hay ninguna activa. */
    activeSessionId: string | null
    /** Timestamp del último acceso a la sesión activa (para ordenamiento). */
    lastActiveAt: string | null

    // ─── Acciones ───────────────────────────────────────────────────────────

    /** Obtiene la sesión activa actual. Retorna null si no hay ninguna. */
    getActiveSession: () => ChatSession | null
    /** Establece una sesión como activa por su ID. */
    setActiveSession: (sessionId: string | null) => void
    /** Crea una nueva sesión vacía y la establece como activa. */
    createNewSession: (repoContext: RepoContext | null) => ChatSession
    /** Elimina una sesión del historial por su ID. */
    deleteSession: (sessionId: string) => void
    /** Actualiza la sesión activa con nuevos datos (mensajes, plan, etc). */
    updateActiveSession: (updates: Partial<ChatSession>) => void
    /** Agrega un mensaje a la sesión activa. */
    addMessageToActive: (message: ChatMessage) => void
    /** Actualiza un mensaje específico en la sesión activa. */
    updateMessageInActive: (messageId: string, updates: Partial<ChatMessage>) => void
    /** Establece el plan en la sesión activa. */
    setPlanInActive: (plan: GeneratedPlan) => void
    /** Busca una sesión por ID. */
    getSessionById: (sessionId: string) => ChatSession | undefined
    /** Actualiza el título de una sesión basándose en su primer mensaje. */
    updateSessionTitle: (sessionId: string) => void
}

export const useChatSessionsStore = create<ChatSessionsState>()(
    persist(
        (set, get) => ({
            sessions: [],
            activeSessionId: null,
            lastActiveAt: null,

            // ─── Getters ───────────────────────────────────────────────────────

            getActiveSession: () => {
                const { sessions, activeSessionId } = get()
                if (!activeSessionId) return null
                return sessions.find((s) => s.id === activeSessionId) ?? null
            },

            getSessionById: (sessionId: string) => {
                return get().sessions.find((s) => s.id === sessionId)
            },

            // ─── Setters ────────────────────────────────────────────────────────

            setActiveSession: (sessionId) => {
                set({
                    activeSessionId: sessionId,
                    lastActiveAt: sessionId ? now().toISOString() : null,
                })
            },

            createNewSession: (repoContext) => {
                const newSession = createEmptySession(repoContext)
                set((state) => ({
                    sessions: [newSession, ...state.sessions].slice(0, 50), // Máx 50 sesiones
                    activeSessionId: newSession.id,
                    lastActiveAt: now().toISOString(),
                }))
                return newSession
            },

            deleteSession: (sessionId) => {
                set((state) => {
                    const newSessions = state.sessions.filter((s) => s.id !== sessionId)
                    // Si se borra la activa, seleccionar la primera disponible o null
                    let newActiveId = state.activeSessionId
                    if (state.activeSessionId === sessionId) {
                        newActiveId = newSessions.length > 0 ? newSessions[0].id : null
                    }
                    return {
                        sessions: newSessions,
                        activeSessionId: newActiveId,
                    }
                })
            },

            updateActiveSession: (updates) => {
                const { activeSessionId } = get()
                if (!activeSessionId) return

                set((state) => ({
                    sessions: state.sessions.map((s) =>
                        s.id === activeSessionId ? { ...s, ...updates } : s,
                    ),
                    lastActiveAt: now().toISOString(),
                }))
            },

            addMessageToActive: (message) => {
                const { activeSessionId } = get()
                if (!activeSessionId) return

                set((state) => ({
                    sessions: state.sessions.map((s) =>
                        s.id === activeSessionId
                            ? { ...s, messages: [...s.messages, message] }
                            : s,
                    ),
                    lastActiveAt: now().toISOString(),
                }))
            },

            updateMessageInActive: (messageId, updates) => {
                const { activeSessionId } = get()
                if (!activeSessionId) return

                set((state) => ({
                    sessions: state.sessions.map((s) =>
                        s.id === activeSessionId
                            ? {
                                ...s,
                                messages: s.messages.map((m) =>
                                    m.id === messageId ? { ...m, ...updates } : m,
                                ),
                            }
                            : s,
                    ),
                    lastActiveAt: now().toISOString(),
                }))
            },

            setPlanInActive: (plan) => {
                const { activeSessionId } = get()
                if (!activeSessionId) return

                set((state) => ({
                    sessions: state.sessions.map((s) =>
                        s.id === activeSessionId ? { ...s, plan } : s,
                    ),
                    lastActiveAt: now().toISOString(),
                }))
            },

            updateSessionTitle: (sessionId) => {
                const session = get().sessions.find((s) => s.id === sessionId)
                if (!session || session.messages.length === 0) return

                // Tomar el primer mensaje del usuario como título
                const firstUserMessage = session.messages.find((m) => m.participant === 'user')
                if (firstUserMessage) {
                    const title = firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? '...' : '')
                    set((state) => ({
                        sessions: state.sessions.map((s) =>
                            s.id === sessionId ? { ...s, title } : s,
                        ),
                    }))
                }
            },
        }),
        {
            name: 'forge-chat-sessions',
            partialize: (state) => ({
                sessions: state.sessions,
                activeSessionId: state.activeSessionId,
            }),
        }
    )
)