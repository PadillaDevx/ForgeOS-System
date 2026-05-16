/**
 * RepoLanguageDropdown.tsx
 *
 * Menú desplegable para filtrar repositorios por lenguaje de programación.
 * Incluye un backdrop transparente para cerrar al pulsar fuera.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'

interface RepoLanguageDropdownProps {
    languages: string[]
    activeLanguage: string | null
    onSelect: (lang: string | null) => void
    onClose: () => void
}

/**
 * Panel de selección de lenguaje con lista de opciones y opción "Todos".
 */
export function RepoLanguageDropdown({
    languages,
    activeLanguage,
    onSelect,
    onClose,
}: RepoLanguageDropdownProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <>
            {/* Backdrop invisible para cerrar al pulsar fuera */}
            <button
                type="button"
                className="fixed inset-0 z-40 cursor-default"
                aria-hidden="true"
                tabIndex={-1}
                onClick={onClose}
            />
            <div className="absolute right-0 top-full mt-1 z-50 min-w-[180px] max-h-72 overflow-y-auto rounded-lg bg-surface-container-high border border-outline-variant/30 shadow-lg p-1">
                <button
                    type="button"
                    onClick={() => onSelect(null)}
                    className={`w-full text-left px-3 py-2 rounded text-body-md ${activeLanguage === null ? 'bg-primary/10 text-primary' : 'text-on-surface hover:bg-surface-container-highest'}`}
                >
                    {t('repos.filter.all')}
                </button>
                {languages.map((lang) => (
                    <button
                        key={lang}
                        type="button"
                        onClick={() => onSelect(lang)}
                        className={`w-full text-left px-3 py-2 rounded text-body-md ${activeLanguage === lang ? 'bg-primary/10 text-primary' : 'text-on-surface hover:bg-surface-container-highest'}`}
                    >
                        {lang}
                    </button>
                ))}
            </div>
        </>
    )
}
