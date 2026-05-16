/**
 * TemplateSaveForm.tsx
 *
 * Formulario inferior del TemplatesModal para guardar la configuración de
 * validación actual como una nueva plantilla. Muestra un botón colapsado
 * que abre el formulario al pulsar.
 */

import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'

interface TemplateSaveFormProps {
    onSave: (name: string, description?: string) => Promise<void>
    /** Callback opcional ejecutado tras un guardado exitoso (p. ej. refrescar lista). */
    onSaved?: () => void
}

/**
 * Botón + formulario inline para guardar la plantilla actual.
 */
export function TemplateSaveForm({ onSave, onSaved }: TemplateSaveFormProps): React.JSX.Element {
    const { t } = useTranslation()
    const [showForm, setShowForm] = useState(false)
    const [name, setName] = useState('')
    const [desc, setDesc] = useState('')
    const [saving, setSaving] = useState(false)
    const [success, setSuccess] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        return () => {
            if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current)
        }
    }, [])

    const handleSave = async (): Promise<void> => {
        if (!name.trim()) return
        setSaving(true)
        try {
            await onSave(name.trim(), desc.trim() || undefined)
            setSuccess(true)
            setName('')
            setDesc('')
            successTimeoutRef.current = setTimeout(() => {
                setSuccess(false)
                setShowForm(false)
                onSaved?.()
            }, 1500)
        } catch {
            setError('Failed to save template.')
        } finally {
            setSaving(false)
        }
    }

    if (!showForm) {
        return (
            <button
                type="button"
                onClick={() => setShowForm(true)}
                className="flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700 focus:outline-none"
            >
                {t('validation.saveAsTemplate')}
            </button>
        )
    }

    return (
        <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-zinc-400">{t('validation.saveAsTemplate')}</p>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <input
                autoFocus
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSave()
                    if (e.key === 'Escape') setShowForm(false)
                }}
                placeholder={t('validation.templateNamePlaceholder')}
                maxLength={100}
                className="rounded bg-zinc-800 px-2 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none ring-1 ring-zinc-600 focus:ring-zinc-400"
            />
            <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder={t('validation.templateDescriptionPlaceholder')}
                maxLength={200}
                className="rounded bg-zinc-800 px-2 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none ring-1 ring-zinc-600 focus:ring-zinc-400"
            />
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-700 focus:outline-none"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={!name.trim() || saving}
                    className="rounded bg-zinc-700 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-600 focus:outline-none disabled:opacity-50"
                >
                    {saving ? 'Saving…' : success ? t('validation.templateSaved') : 'Save'}
                </button>
            </div>
        </div>
    )
}
