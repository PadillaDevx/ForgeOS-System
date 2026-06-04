/**
 * @file ChatInput.tsx
 *
 * Input de chat con detección de menciones @ y carga de archivos de texto.
 * Incluye botón de enviar y estado de disabled mientras hay loading.
 */

import React, { useState, useRef } from 'react'
import { parseMentions } from '../../../hooks/useChatPlan'
import { useTranslation } from '../../../hooks/useTranslation'

interface AttachedFile {
    name: string
    content: string
    /** true mientras se lee el archivo del disco. */
    loading?: boolean
}

interface ChatInputProps {
    onSend: (text: string) => Promise<void>
    disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps): React.JSX.Element {
    const [value, setValue] = useState('')
    const [sending, setSending] = useState(false)
    const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([])
    const [loadingFiles, setLoadingFiles] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { t } = useTranslation()

    const mentions = parseMentions(value)
    const hasMentions = mentions.length > 0

    async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const files = e.target.files
        if (!files || files.length === 0) return

        setLoadingFiles(true)

        const newFiles: AttachedFile[] = []
        for (const file of Array.from(files)) {
            const filePath = (file as File & { path: string }).path
            const result = await window.electronAPI.fileReadText(filePath)
            if (result.success && result.content !== undefined) {
                newFiles.push({ name: file.name, content: result.content })
            }
        }

        setAttachedFiles((prev) => [...prev, ...newFiles])
        setLoadingFiles(false)

        // Reset file input so same file can be selected again
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    function removeFile(index: number) {
        setAttachedFiles((prev) => prev.filter((_, i) => i !== index))
    }

    async function handleSend() {
        const trimmed = value.trim()
        if (!trimmed && attachedFiles.length === 0) return
        if (disabled || sending) return

        setSending(true)
        setValue('')
        setAttachedFiles([])
        try {
            // Prepend file contents to message
            let message = trimmed
            if (attachedFiles.length > 0) {
                const fileSection = attachedFiles
                    .map((f) => `📎 **${f.name}**:\n\`\`\`\n${f.content}\n\`\`\``)
                    .join('\n\n')
                message = `${fileSection}\n\n${trimmed}`
            }
            await onSend(message)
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
            {/* Loading indicator when reading files */}
            {loadingFiles && (
                <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                                    <span>{t('chat.loadingFile')}</span>
                    {attachedFiles.map((f, i) => (
                        <span
                            key={i}
                            className="flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-lg bg-surface-container-high text-on-surface-variant border border-outline-variant/50"
                        >
                            {f.loading ? (
                                <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                </svg>
                            ) : (
                                <span className="text-xs">📎</span>
                            )}
                            <span className={f.loading ? 'opacity-60' : ''}>{f.name}</span>
                            <button
                                onClick={() => removeFile(i)}
                                className="ml-0.5 text-on-surface-variant/60 hover:text-error transition-colors"
                                type="button"
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Mention chips */}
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
                {/* File attach button */}
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled || sending}
                    type="button"
                    className="h-8 w-8 rounded-lg text-on-surface-variant flex items-center justify-center hover:bg-surface-container-high hover:text-primary transition-colors disabled:opacity-40 flex-shrink-0"
                    title={t('chat.attachFile')}
                >
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                    </svg>
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.markdown,.json,.js,.mjs,.cjs,.ts,.tsx,.jsx,.py,.rb,.go,.rs,.java,.kt,.swift,.html,.css,.scss,.less,.yaml,.yml,.toml,.ini,.conf,.cfg,.sh,.bash,.zsh,.txt,.log,.env,.gitignore,.dockerignore,.sql,.graphql,.gql,.xml,.svg,.vue,.svelte"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                />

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
                    disabled={(!value.trim() && attachedFiles.length === 0) || disabled || sending}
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