/**
 * @file ChatInput.tsx
 *
 * Input de chat con detección de menciones @ y carga de archivos de texto.
 * Incluye botón de enviar y estado de disabled mientras hay loading.
 */

import React, { useState } from 'react'
import { AlertCircle, CheckCircle2, FileText, Loader2, Paperclip, Send, X } from 'lucide-react'
import { parseMentions } from '../../../hooks/useChatPlan'
import { useTranslation } from '../../../hooks/useTranslation'

interface AttachedFile {
    id: string
    name: string
    size: number
    content: string
    status: 'loading' | 'ready' | 'error'
    error?: string
}

interface ChatInputProps {
    onSend: (text: string) => Promise<void>
    disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps): React.JSX.Element {
    const [value, setValue] = useState('')
    const [sending, setSending] = useState(false)
    const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([])
    const { t } = useTranslation()

    const mentions = parseMentions(value)
    const hasMentions = mentions.length > 0
    const loadingFiles = attachedFiles.filter((file) => file.status === 'loading').length
    const readyFiles = attachedFiles.filter((file) => file.status === 'ready')
    const errorFiles = attachedFiles.filter((file) => file.status === 'error').length
    const hasPendingFiles = loadingFiles > 0
    const canSend = (value.trim().length > 0 || readyFiles.length > 0) && !disabled && !sending && !hasPendingFiles
    const fileProgress = attachedFiles.length > 0
        ? Math.round(((readyFiles.length + errorFiles) / attachedFiles.length) * 100)
        : 0

    function formatFileSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    function getFileName(filePath: string): string {
        return filePath.split(/[\\/]/).pop() ?? filePath
    }

    function createFileId(filePath: string): string {
        return `${filePath}-${crypto.randomUUID()}`
    }

    function updateFile(id: string, patch: Partial<AttachedFile>) {
        setAttachedFiles((prev) => prev.map((file) => (file.id === id ? { ...file, ...patch } : file)))
    }

    async function handleAttachFiles() {
        const selection = await window.electronAPI.fileOpenDialog()
        if (selection.canceled || selection.filePaths.length === 0) return

        const pendingFiles: AttachedFile[] = selection.filePaths.map((filePath) => ({
            id: createFileId(filePath),
            name: getFileName(filePath),
            size: 0,
            content: '',
            status: 'loading',
        }))

        setAttachedFiles((prev) => [...prev, ...pendingFiles])

        await Promise.all(selection.filePaths.map(async (filePath, index) => {
            const pendingFile = pendingFiles[index]
            try {
                const result = await window.electronAPI.fileReadText(filePath)
                if (result.success && result.content !== undefined) {
                    updateFile(pendingFile.id, {
                        name: result.name ?? pendingFile.name,
                        size: result.size ?? pendingFile.size,
                        content: result.content,
                        status: 'ready',
                    })
                    return
                }

                updateFile(pendingFile.id, {
                    status: 'error',
                    error: result.error ?? t('chat.fileErrorGeneric'),
                })
            } catch (err) {
                updateFile(pendingFile.id, {
                    status: 'error',
                    error: err instanceof Error ? err.message : t('chat.fileErrorGeneric'),
                })
            }
        }))
    }

    function removeFile(id: string) {
        setAttachedFiles((prev) => prev.filter((file) => file.id !== id))
    }

    async function handleSend() {
        const trimmed = value.trim()
        if (!trimmed && readyFiles.length === 0) return
        if (disabled || sending || hasPendingFiles) return

        setSending(true)
        setValue('')
        setAttachedFiles([])
        try {
            // Prepend file contents to message
            let message = trimmed
            if (readyFiles.length > 0) {
                const fileSection = readyFiles
                    .map((f) => `Archivo adjunto: **${f.name}**\n\`\`\`\n${f.content}\n\`\`\``)
                    .join('\n\n')
                message = trimmed ? `${fileSection}\n\n${trimmed}` : fileSection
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
        <div className="flex flex-col gap-2">
            {attachedFiles.length > 0 && (
                <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low px-3 py-2.5 shadow-sm">
                    <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <Paperclip className="h-3.5 w-3.5 flex-shrink-0 text-primary" aria-hidden="true" />
                            <span className="truncate text-xs font-semibold text-on-surface">
                                {readyFiles.length}/{attachedFiles.length} {t('chat.filesReady')}
                            </span>
                            {errorFiles > 0 && (
                                <span className="text-xs font-medium text-error">
                                    {errorFiles} {t('chat.filesWithError')}
                                </span>
                            )}
                        </div>
                        {hasPendingFiles && (
                            <span className="flex items-center gap-1.5 text-xs font-medium text-primary">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                {t('chat.loadingFile')} ({loadingFiles})
                            </span>
                        )}
                    </div>

                    <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                        <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${fileProgress}%` }}
                        />
                    </div>

                    <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto pr-1">
                        {attachedFiles.map((file) => (
                            <div
                                key={file.id}
                                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                                    file.status === 'error'
                                        ? 'border-error/40 bg-error/10'
                                        : 'border-outline-variant/40 bg-surface-container'
                                }`}
                            >
                                {file.status === 'loading' ? (
                                    <Loader2 className="h-4 w-4 flex-shrink-0 animate-spin text-primary" aria-hidden="true" />
                                ) : file.status === 'error' ? (
                                    <AlertCircle className="h-4 w-4 flex-shrink-0 text-error" aria-hidden="true" />
                                ) : (
                                    <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                                )}
                                <FileText className="h-4 w-4 flex-shrink-0 text-on-surface-variant" aria-hidden="true" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <span className="truncate font-medium text-on-surface">{file.name}</span>
                                        {file.size > 0 && (
                                            <span className="flex-shrink-0 text-on-surface-variant/70">{formatFileSize(file.size)}</span>
                                        )}
                                    </div>
                                    {file.status === 'error' && file.error && (
                                        <p className="mt-0.5 truncate text-[11px] text-error">{file.error}</p>
                                    )}
                                </div>
                                <span className={`flex-shrink-0 text-[11px] font-medium ${
                                    file.status === 'error' ? 'text-error' : file.status === 'ready' ? 'text-primary' : 'text-on-surface-variant'
                                }`}>
                                    {file.status === 'loading'
                                        ? t('chat.fileStatusLoading')
                                        : file.status === 'ready'
                                            ? t('chat.fileStatusReady')
                                            : t('chat.fileStatusError')}
                                </span>
                                <button
                                    onClick={() => removeFile(file.id)}
                                    className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-error"
                                    type="button"
                                    aria-label={`${t('chat.removeFile')} ${file.name}`}
                                    title={t('chat.removeFile')}
                                >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {attachedFiles.length > 0 && readyFiles.length === 0 && !hasPendingFiles && (
                <p className="px-1 text-[11px] text-error">
                    {t('chat.noReadableFiles')}
                </p>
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
                    onClick={() => void handleAttachFiles()}
                    disabled={disabled || sending || hasPendingFiles}
                    type="button"
                    className="h-8 w-8 rounded-lg text-on-surface-variant flex items-center justify-center hover:bg-surface-container-high hover:text-primary transition-colors disabled:opacity-40 flex-shrink-0"
                    title={t('chat.attachFile')}
                >
                    <Paperclip className="h-4 w-4" aria-hidden="true" />
                </button>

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
                    disabled={!canSend}
                    className="h-8 w-8 rounded-lg bg-primary text-on-primary flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex-shrink-0"
                    aria-label={t('chat.send')}
                    title={hasPendingFiles ? t('chat.waitForFilesTooltip') : t('chat.sendTooltip')}
                >
                    <Send className="h-4 w-4" aria-hidden="true" />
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
