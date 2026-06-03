/**
 * SessionNotes.tsx
 *
 * Tarjeta de notas rápidas de desarrollo con guardado automático debounceado.
 * Mantiene su propio timeout interno y dispara `onSave` 2s tras el último
 * cambio del usuario.
 */

import React, { useEffect, useRef } from 'react'
import { useTranslation } from '../../hooks/useTranslation'

interface SessionNotesProps {
    value: string
    onChange: (v: string) => void
    onSave: () => Promise<void> | void
}

/**
 * Renderiza el textarea de notas con autosave diferido.
 */
export function SessionNotes({ value, onChange, onSave }: SessionNotesProps): React.JSX.Element {
    const { t } = useTranslation()
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
        }
    }, [])

    const handleChange = (content: string): void => {
        onChange(content)
        if (timeoutRef.current) clearTimeout(timeoutRef.current)
        timeoutRef.current = setTimeout(() => {
            void onSave()
        }, 2000)
    }

    return (
        <div className="tonal-surface rounded-xl p-stack-md">
            <h2 className="mb-stack-sm text-label-caps font-label-caps text-on-surface-variant uppercase">
                {t('session.notesTitle')}
            </h2>
            <textarea
                value={value}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={t('session.notesPlaceholder')}
                rows={6}
                className="w-full resize-none rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary font-mono"
            />
            <p className="mt-2 text-code-sm font-code-sm text-on-surface-variant uppercase">
                {t('session.notesMetaLine')} {Math.max(1, value.split('\n').length)} · {t('session.notesMetaEncoding')} · {t('session.notesMetaFormat')}
            </p>
        </div>
    )
}
