/**
 * @file useChatPlan.ts
 *
 * Hook para manejar la sesión de Chat PLAN.
 * Detecta menciones, realiza llamadas a las IAs y gestiona la generación de planes.
 * Las API keys se cargan desde el proceso principal via ai.service.ts.
 *
 * Usa chatSessionsStore para persistencia entre navegación/reinicios.
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import type { ChatMessage, ChatProviderId, ChatSession, GeneratedPlan } from '../types/chat-plan.types'
import { aiCallWrapper } from '../services/ai/ai-call-wrapper'
import { extractOpenAIUsage, extractGeminiUsage } from '../services/ai/usage-adapters'
import type { ClaudeMessageResponse, OpenAIChatResponse, GeminiGenerateResponse } from '../services/ai/ai-types'
import * as aiService from '../services/ai.service'
import { useChatSessionsStore } from '../store/chat-sessions.store'
import { useAIStore } from '../store/ai.store'
import { DEFAULT_AI_MODELS } from '../constants/ai-models.constants'

/** Función para generar IDs únicos. */
function generateId(): string {
    return crypto.randomUUID()
}

/** Tiempo actual como Date. */
function now(): Date {
    return new Date()
}

/**
 * Detecta qué IAs fueron mencionadas en el texto.
 * Retorna array vacío si no hay menciones.
 */
export function parseMentions(text: string): ChatProviderId[] {
    const participants: ChatProviderId[] = []
    if (/@claude/i.test(text)) participants.push('claude')
    if (/@chatgpt/i.test(text)) participants.push('chatgpt')
    if (/@gemini/i.test(text)) participants.push('gemini')
    return participants
}

/** Datos del repositorio activo necesarios para el system prompt. */
interface ActiveRepoData {
    repoName: string
    description: string
    stack: string[]
    openIssues: number
    openPRs: number
}

/** Construcción del system prompt base con contexto del repo. */
function buildSystemPrompt(repoData: ActiveRepoData | null): string {
    if (!repoData) {
        return `Eres un participante en una sala de juntas de arquitectura de software.
Tu rol es debatir ideas, proponer arquitectura y ayudar a generar un plan técnico.
NO escribes código en este flujo. Solo piensas, debates y planificas.
Responde de forma concisa y directa. Cuando seas mencionado, responde solo a lo que se te pregunta.`
    }
    return `Eres un participante en una sala de juntas de arquitectura para el proyecto ${repoData.repoName}.
Stack: ${repoData.stack.join(', ')}
Descripción: ${repoData.description}
Issues abiertos: ${repoData.openIssues} · PRs abiertos: ${repoData.openPRs}

Tu rol es debater ideas, proponer arquitectura y ayudar a generar un plan técnico.
NO escribes código en este flujo. Solo piensas, debates y planificas.
Responde de forma concisa y directa. Cuando seas mencionado, responde solo a lo que se te pregunta.`
}

/** Construye el mensaje de sintetización para generar el PLAN. */
function buildSynthesizePrompt(session: ChatSession): string {
    const repoName = session.repoContext?.repoName ?? 'proyecto'
    return `Eres el sintetizador de esta sesión de arquitectura.
Basándote en toda la conversación anterior, genera un documento PLAN.md
en formato Markdown con la siguiente estructura:

# PLAN — ${repoName}

## Resumen
## Arquitectura propuesta
## Stack y decisiones técnicas
## Componentes principales
## Flujo de datos
## Tareas de implementación
## Riesgos identificados

Sé específico y concreto. Este documento será usado por herramientas de generación de código como GitHub Copilot o MiniMax.`
}

/** Formatea el historial como texto para enviar a la API. */
function formatHistory(messages: ChatMessage[]): string {
    return messages
        .filter((m) => !m.isLoading)
        .map((m) => `[${m.participant}]: ${m.content}`)
        .join('\n')
}

/** Respuesta cruda de cada API de IA. */
interface AIResponse {
    text: string
    error?: string
}

/** Convierte un HTTP status code en mensaje de error legible. */
function apiErrorMessage(provider: string, status: number): string {
    switch (status) {
        case 401: return `${provider}: API key inválida o no autorizada (401)`
        case 403: return `${provider}: Acceso denegado — revisa permisos de tu API key (403)`
        case 429: return `${provider}: Límite de solicitudes alcanzado o sin crédito suficiente. Espera un momento o revisa tu plan (429)`
        case 500:
        case 502:
        case 503: return `${provider}: El servidor de IA está saturado (${status}). Reintenta o cambia de modelo`
        default: return `${provider}: Error inesperado (${status})`
    }
}

/** Espera N ms — utilidad para retry. */
function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Realiza la llamada a la API de Claude. */
async function callClaude(_apiKey: string, systemPrompt: string, historyText: string, userMessage: string, login: string, model: string): Promise<AIResponse> {
    try {
        const response = await aiCallWrapper('claude', model, async (): Promise<ClaudeMessageResponse> => {
            // Llamar al backend para evitar CORS
            const res = await window.electronAPI.claudeChat({
                model,
                max_tokens: 4096,
                system: systemPrompt,
                messages: [{ role: 'user', content: `${historyText}\n\n[User]: ${userMessage}` }],
            }, login) as { success: boolean; data?: { content: string; stopReason?: string | null; usage: { inputTokens: number; outputTokens: number } }; error?: string }

            if (!res.success) {
                throw new Error(res.error ?? 'Error desconocido')
            }

            return {
                content: [{ text: res.data?.content ?? '' }],
                stopReason: res.data?.stopReason ?? null,
                usage: {
                    inputTokens: res.data?.usage?.inputTokens ?? 0,
                    outputTokens: res.data?.usage?.outputTokens ?? 0,
                },
            }
        })
        const text = response.content?.[0]?.text ?? ''
        if (!text) {
            const reason = response.stopReason ? ` (stop_reason: ${response.stopReason})` : ''
            return { text: '', error: `Claude (${model}) no devolvió contenido${reason}. Prueba con otro modelo.` }
        }
        return { text }
    } catch (err) {
        return { text: '', error: err instanceof Error ? err.message : 'Error desconocido' }
    }
}

/** Realiza la llamada a la API de ChatGPT. */
async function callChatGPT(apiKey: string, systemPrompt: string, historyText: string, userMessage: string, model: string): Promise<AIResponse> {
    try {
        const response = await aiCallWrapper('chatgpt', model, async (): Promise<OpenAIChatResponse> => {
            // Los modelos de razonamiento (o3-mini, o4-mini…) no aceptan `temperature`
            // y usan `max_completion_tokens` en lugar de `max_tokens`.
            const isReasoningModel = /^o\d/i.test(model)
            const body: Record<string, unknown> = {
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: `${historyText}\n\n[User]: ${userMessage}` },
                ],
            }
            if (isReasoningModel) {
                body['max_completion_tokens'] = 4096
            } else {
                body['max_tokens'] = 4096
                body['temperature'] = 0.7
            }
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify(body),
            })
            if (!res.ok) {
                let detail = ''
                try {
                    const errBody = await res.json()
                    detail = errBody?.error?.message ? ` — ${errBody.error.message}` : ''
                } catch {
                    /* ignore */
                }
                throw new Error(`${apiErrorMessage('ChatGPT', res.status)}${detail}`)
            }
            const data = await res.json() as OpenAIChatResponse
            return { ...data, usage: extractOpenAIUsage(data) }
        })
        const text = response.choices?.[0]?.message?.content ?? ''
        if (!text) return { text: '', error: `ChatGPT (${model}) no devolvió contenido.` }
        return { text }
    } catch (err) {
        return { text: '', error: err instanceof Error ? err.message : 'Error desconocido' }
    }
}

/** Realiza la llamada a la API de Gemini con retry automático en 503. */
async function callGemini(apiKey: string, systemPrompt: string, historyText: string, userMessage: string, model: string): Promise<AIResponse> {
    const MAX_RETRIES = 2
    let lastError: string = ''

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await aiCallWrapper('gemini', model, async (): Promise<GeminiGenerateResponse> => {
                const res = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
                    {
                        method: 'POST',
                        headers: {
                            'x-goog-api-key': apiKey,
                            'content-type': 'application/json',
                        },
                        body: JSON.stringify({
                            // systemInstruction es el canal oficial de Gemini para el system prompt;
                            // mejora la adherencia y reduce tokens vs concatenarlo en el user message
                            systemInstruction: { parts: [{ text: systemPrompt }] },
                            contents: [
                                { role: 'user', parts: [{ text: `${historyText}\n\n[User]: ${userMessage}` }] },
                            ],
                            generationConfig: {
                                temperature: 0.7,
                                maxOutputTokens: 4096,
                            },
                        }),
                    },
                )
                if (!res.ok) {
                    let detail = ''
                    try {
                        const errBody = await res.json()
                        detail = errBody?.error?.message ? ` — ${errBody.error.message}` : ''
                    } catch {
                        /* ignore */
                    }
                    const err: Error & { status?: number } = new Error(`${apiErrorMessage('Gemini', res.status)}${detail}`)
                    err.status = res.status
                    throw err
                }
                const data = await res.json() as GeminiGenerateResponse
                return { ...data, usage: extractGeminiUsage(data) }
            })
            const text = response.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
            if (!text) {
                const blockReason = response.promptFeedback?.blockReason
                const finishReason = response.candidates?.[0]?.finishReason
                return { text: '', error: `Gemini (${model}) no devolvió contenido${blockReason ? ` (bloqueado: ${blockReason})` : finishReason ? ` (${finishReason})` : ''}` }
            }
            return { text }
        } catch (err) {
            const e = err as Error & { status?: number }
            lastError = e.message ?? 'Error desconocido'
            // Retry solo si es 503 (servidor saturado) y aún quedan intentos
            if (e.status === 503 && attempt < MAX_RETRIES) {
                await delay(1000 * (attempt + 1)) // backoff: 1s, 2s
                continue
            }
            return { text: '', error: lastError }
        }
    }
    return { text: '', error: lastError }
}

/** Resuelve la llamada a la IA según el tipo de participante. */
async function callAI(
    participant: ChatProviderId,
    apiKey: string,
    systemPrompt: string,
    historyText: string,
    userMessage: string,
    login: string,
    model: string,
): Promise<AIResponse> {
    switch (participant) {
        case 'claude':
            return callClaude(apiKey, systemPrompt, historyText, userMessage, login, model)
        case 'chatgpt':
            return callChatGPT(apiKey, systemPrompt, historyText, userMessage, model)
        case 'gemini':
            return callGemini(apiKey, systemPrompt, historyText, userMessage, model)
    }
}

export interface UseChatPlanReturn {
    /** Sesión actual de chat. */
    session: ChatSession
    /** Flag indicando si hay alguna request en curso. */
    isLoading: boolean
    /** Callback para enviar un mensaje de usuario. */
    sendMessage: (text: string) => Promise<void>
    /** Genera un PLAN con la IA especificada. */
    generatePlan: (by: ChatProviderId) => Promise<void>
    /** Reinicia la sesión a una nueva vacía. */
    resetSession: () => void
}

export interface UseChatPlanOptions {
    /** Datos del repo activo para el system prompt. Puede ser null. */
    activeRepo: ActiveRepoData | null
    /** Login del usuario GitHub activo. Se usa para cargar API keys. */
    login: string
}

/**
 * Hook principal para el Chat PLAN.
 * Mantiene sesión persistente entre navegaciones y sobrevive a reinicios de app.
 */
export function useChatPlan(options: UseChatPlanOptions): UseChatPlanReturn {
    const { activeRepo, login } = options

    const {
        getActiveSession,
        setActiveSession,
        createNewSession,
        addMessageToActive,
        updateMessageInActive,
        setPlanInActive,
        updateSessionTitle,
    } = useChatSessionsStore()

    const selectedModels = useAIStore((s) => s.selectedModels)

    const [isLoading, setIsLoading] = useState(false)
    const loadingRef = useRef(false)
    const initializedRef = useRef(false)

    // ─── Inicialización: asegurar sesión activa ───────────────────────────────

    useEffect(() => {
        if (initializedRef.current) return
        initializedRef.current = true

        const active = getActiveSession()
        if (!active) {
            createNewSession(activeRepo ? {
                repoName: activeRepo.repoName,
                description: activeRepo.description,
                stack: activeRepo.stack,
                openIssues: activeRepo.openIssues,
                openPRs: activeRepo.openPRs,
            } : null)
        }
    }, [getActiveSession, createNewSession, activeRepo])

    // ─── Helper para crear sesión vacía ───────────────────────────────────────

    function createEmptySessionForOptions(repoData: ActiveRepoData | null): ChatSession {
        return {
            id: generateId(),
            createdAt: now(),
            title: 'Nueva conversación',
            repoContext: repoData ? {
                repoName: repoData.repoName,
                description: repoData.description,
                stack: repoData.stack,
                openIssues: repoData.openIssues,
                openPRs: repoData.openPRs,
            } : null,
            messages: [],
            plan: null,
        }
    }

    // ─── Obtener sesión activa ────────────────────────────────────────────────

    const session = getActiveSession() ?? createEmptySessionForOptions(activeRepo)

    // ─── Enviar mensaje ──────────────────────────────────────────────────────

    const sendMessage = useCallback(
        async (text: string): Promise<void> => {
            if (loadingRef.current) return

            const mentions = parseMentions(text)

            // Obtener sesión activa del store
            let currentSession = getActiveSession()
            if (!currentSession) {
                const newSession = createNewSession(activeRepo ? {
                    repoName: activeRepo.repoName,
                    description: activeRepo.description,
                    stack: activeRepo.stack,
                    openIssues: activeRepo.openIssues,
                    openPRs: activeRepo.openPRs,
                } : null)
                setActiveSession(newSession.id)
                currentSession = newSession
            }

            // Siempre agregar el mensaje del usuario
            const userMessage: ChatMessage = {
                id: generateId(),
                participant: 'user',
                content: text,
                timestamp: now(),
            }

            addMessageToActive(userMessage)

            // Si no hay menciones, solo guardar el mensaje del usuario
            if (mentions.length === 0) return

            // Crear mensajes de loading para cada IA mencionada
            const loadingMessages: ChatMessage[] = mentions.map((p) => ({
                id: generateId(),
                participant: p,
                content: '',
                timestamp: now(),
                isLoading: true,
            }))

            // Agregar mensajes de loading al store
            for (const msg of loadingMessages) {
                addMessageToActive(msg)
            }

            setIsLoading(true)
            loadingRef.current = true

            const systemPrompt = buildSystemPrompt(activeRepo)
            const currentMsgs = getActiveSession()?.messages ?? []
            const historyText = formatHistory(currentMsgs.filter((m) => !m.isLoading))

            // Cargar API keys en paralelo para cada participante mencionado
            const keys = await Promise.all(
                mentions.map((p) => aiService.getAIKey(p, login)),
            )

            // Llamadas en paralelo para cada IA mencionada
            const results = await Promise.all(
                mentions.map(async (participant, idx) => {
                    const key = keys[idx]
                    if (!key) {
                        return { participant, response: { text: '', error: `No hay API key configurada para ${participant}` }, loadingId: loadingMessages[idx].id }
                    }
                    const model = selectedModels[participant] ?? DEFAULT_AI_MODELS[participant]
                    const response = await callAI(participant, key, systemPrompt, historyText, text, login, model)
                    return { participant, response, loadingId: loadingMessages[idx].id }
                }),
            )

            // Actualizar los mensajes de loading con las respuestas
            for (const { response, loadingId } of results) {
                updateMessageInActive(loadingId, {
                    content: response.text,
                    isLoading: false,
                    error: response.error,
                })
            }

            // Actualizar título de la sesión si es la primera vez
            const sessionAfterSend = getActiveSession()
            if (sessionAfterSend && sessionAfterSend.messages.length === 2) {
                updateSessionTitle(sessionAfterSend.id)
            }

            setIsLoading(false)
            loadingRef.current = false
        },
        [activeRepo, login, selectedModels, getActiveSession, setActiveSession, createNewSession, addMessageToActive, updateMessageInActive, updateSessionTitle],
    )

    // ─── Generar plan ───────────────────────────────────────────────────────

    const generatePlan = useCallback(
        async (by: ChatProviderId): Promise<void> => {
            if (loadingRef.current) return

            const currentSession = getActiveSession()
            if (!currentSession || currentSession.messages.length === 0) return

            setIsLoading(true)
            loadingRef.current = true

            const key = await aiService.getAIKey(by, login)
            if (!key) {
                setIsLoading(false)
                loadingRef.current = false
                return
            }

            const systemPrompt = buildSystemPrompt(currentSession.repoContext)
            const historyText = formatHistory(currentSession.messages)
            const synthesizePrompt = buildSynthesizePrompt(currentSession)

            const model = selectedModels[by] ?? DEFAULT_AI_MODELS[by]
            const response = await callAI(by, key, systemPrompt, historyText, synthesizePrompt, login, model)

            const plan: GeneratedPlan = {
                content: response.text || '# PLAN\n\n(Empty response)',
                generatedBy: by,
                generatedAt: now(),
            }

            setPlanInActive(plan)

            setIsLoading(false)
            loadingRef.current = false
        },
        [login, selectedModels, getActiveSession, setPlanInActive],
    )

    // ─── Reset sesión ───────────────────────────────────────────────────────

    const resetSession = useCallback(() => {
        const newSession = createNewSession(activeRepo ? {
            repoName: activeRepo.repoName,
            description: activeRepo.description,
            stack: activeRepo.stack,
            openIssues: activeRepo.openIssues,
            openPRs: activeRepo.openPRs,
        } : null)
        setActiveSession(newSession.id)
    }, [activeRepo, createNewSession, setActiveSession])

    return { session: getActiveSession() ?? session, isLoading, sendMessage, generatePlan, resetSession }
}
