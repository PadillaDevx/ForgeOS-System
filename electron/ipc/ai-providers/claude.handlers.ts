/**
 * claude.handlers.ts
 *
 * Handlers IPC específicos para Anthropic Claude:
 *  - AI_GET_CLAUDE_STATUS: consulta el estado de la cuenta (cuota/uso).
 *  - AI_CLAUDE_CHAT: realiza una llamada al endpoint /v1/messages.
 *
 * La API key se lee del almacenamiento encriptado en el backend y nunca
 * cruza al renderer. Las llamadas se hacen desde el proceso principal
 * para evitar CORS.
 */

import { ipcMain } from 'electron'
import { safeHandle } from '../ipc.utils'
import { IPC_CHANNELS } from '../../../src/constants/ipc.constants'
import { readKeysFile } from './ai-keys.storage'

interface ClaudeChatRequest {
    model: string
    max_tokens: number
    system: string
    messages: { role: 'user' | 'assistant'; content: string }[]
    temperature?: number
}

/** Registra los handlers IPC de Claude. */
export function registerClaudeHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.AI_GET_CLAUDE_STATUS, (_e, login: string) =>
        safeHandle(async () => {
            const keys = readKeysFile(login)
            const apiKey = keys['claude']

            if (!apiKey) {
                return {
                    available: false,
                    reason: 'NO_KEY',
                    message: 'No hay API key de Claude configurada',
                }
            }

            try {
                const response = await fetch('https://api.anthropic.com/v1/organizations/current/remaining_usage', {
                    method: 'GET',
                    headers: {
                        'x-api-key': apiKey,
                        'anthropic-version': '2023-06-01',
                    },
                })

                if (!response.ok) {
                    if (response.status === 401) {
                        return { available: false, reason: 'INVALID_KEY', message: 'API key de Claude inválida o no autorizada' }
                    }
                    if (response.status === 403) {
                        return { available: false, reason: 'ACCESS_DENIED', message: 'Acceso denegado a la API de Anthropic' }
                    }
                    if (response.status === 429) {
                        return { available: false, reason: 'RATE_LIMITED', message: 'Límite de solicitudes alcanzado' }
                    }
                    throw new Error(`HTTP ${response.status}`)
                }

                const data = await response.json() as {
                    plan_type?: string
                    usage_limit?: number
                    usage_current?: number
                }

                const limit = data.usage_limit ?? 0
                const current = data.usage_current ?? 0

                if (limit === 0) {
                    return {
                        available: true,
                        reason: 'UNLIMITED',
                        message: 'Cuenta con uso ilimitado',
                        usagePercent: 0,
                        limitUSD: null,
                        currentUSD: null,
                    }
                }

                const usagePercent = Math.round((current / limit) * 100)

                return {
                    available: usagePercent < 90,
                    reason: usagePercent >= 90 ? 'ALMOST_EXHAUSTED' : 'OK',
                    message: `${usagePercent}% del límite usado`,
                    usagePercent,
                    limitUSD: limit / 1_000_000,
                    currentUSD: current / 1_000_000,
                }
            } catch (err) {
                return {
                    available: false,
                    reason: 'NETWORK_ERROR',
                    message: err instanceof Error ? err.message : 'Error de red',
                }
            }
        }),
    )

    ipcMain.handle(IPC_CHANNELS.AI_CLAUDE_CHAT, (_e, request: ClaudeChatRequest, login: string) =>
        safeHandle(async () => {
            const keys = readKeysFile(login)
            const apiKey = keys['claude']

            if (!apiKey) {
                throw new Error('No hay API key de Claude configurada')
            }

            const response = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'x-api-key': apiKey,
                    'anthropic-version': '2023-06-01',
                    'content-type': 'application/json',
                },
                body: JSON.stringify({
                    model: request.model,
                    max_tokens: request.max_tokens,
                    system: request.system,
                    messages: request.messages,
                    temperature: request.temperature ?? 0.7,
                }),
            })

            if (!response.ok) {
                const status = response.status
                let detail = ''
                try {
                    const errBody = await response.json()
                    detail = errBody?.error?.message ? ` — ${errBody.error.message}` : ''
                } catch {
                    /* ignore */
                }
                if (status === 401) throw new Error(`Claude: API key inválida (401)${detail}`)
                if (status === 403) throw new Error(`Claude: Acceso denegado (403)${detail}`)
                if (status === 429) throw new Error(`Claude: Límite alcanzado (429)${detail}`)
                if (status === 400) throw new Error(`Claude: Solicitud inválida (400)${detail}`)
                throw new Error(`Claude: Error HTTP ${status}${detail}`)
            }

            const data = await response.json()

            // Anthropic devuelve content como array de bloques; concatenamos los 'text'.
            let textContent = ''
            if (Array.isArray(data.content)) {
                textContent = data.content
                    .filter((block: { type?: string }) => block?.type === 'text')
                    .map((block: { text?: string }) => block.text ?? '')
                    .join('\n')
                    .trim()
            }

            if (!textContent) {
                console.warn('[Claude] Respuesta sin texto. stop_reason=', data.stop_reason, 'content=', JSON.stringify(data.content))
            }

            return {
                content: textContent,
                stopReason: data.stop_reason ?? null,
                usage: {
                    inputTokens: data.usage?.input_tokens ?? 0,
                    outputTokens: data.usage?.output_tokens ?? 0,
                },
            }
        }),
    )
}
