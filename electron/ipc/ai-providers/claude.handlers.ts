/**
 * claude.handlers.ts
 *
 * Handlers IPC específicos para Anthropic Claude:
 *  - AI_CLAUDE_CHAT: realiza una llamada al endpoint /v1/messages.
 *
 * El uso de sesión (Pro/Max) NO se consulta aquí: llega por la status line
 * de Claude Code (ver claude-usage.ipc.ts).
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
