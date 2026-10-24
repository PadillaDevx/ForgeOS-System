/**
 * ScopeSelector.tsx
 *
 * Selector del alcance de una nueva sesión: proyecto vinculado, repositorio,
 * uno o varios issues, o solo notas. La opción de proyecto se deshabilita si no
 * hay un proyecto con repo vinculado.
 */

import React from 'react'

export type SessionScope = 'project' | 'repo' | 'issues' | 'notes'

interface ScopeOption {
    id: SessionScope
    label: string
    hint: string
    icon: string
}

const SCOPE_OPTIONS: ScopeOption[] = [
    { id: 'project', label: 'Proyecto vinculado', hint: 'Repo del proyecto', icon: 'account_tree' },
    { id: 'repo', label: 'Repositorio', hint: 'Sesión general en un repo', icon: 'folder_code' },
    { id: 'issues', label: 'Issues', hint: 'Uno o varios issues', icon: 'checklist' },
    { id: 'notes', label: 'Notas', hint: 'Sin repo, solo notas', icon: 'edit_note' },
]

interface ScopeSelectorProps {
    value: SessionScope
    onChange: (scope: SessionScope) => void
    /** `false` si no hay proyecto seleccionado con repo vinculado. */
    projectEnabled: boolean
}

/**
 * Renderiza las cuatro opciones de alcance como botones en rejilla.
 */
export function ScopeSelector({ value, onChange, projectEnabled }: ScopeSelectorProps): React.JSX.Element {
    return (
        <div className="grid grid-cols-2 gap-2 px-5 pb-3">
            {SCOPE_OPTIONS.map((option) => {
                const disabled = option.id === 'project' && !projectEnabled
                const active = value === option.id
                return (
                    <button
                        key={option.id}
                        type="button"
                        disabled={disabled}
                        aria-pressed={active}
                        onClick={() => onChange(option.id)}
                        className={[
                            'flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                            active
                                ? 'border-primary/50 bg-primary-container/30 text-on-surface'
                                : 'border-outline-variant/20 bg-surface-container-high text-on-surface-variant hover:border-outline-variant/40',
                            disabled ? 'cursor-not-allowed opacity-40' : '',
                        ].join(' ')}
                    >
                        <span className="flex items-center gap-1.5 text-[13px] font-medium">
                            <span className="material-symbols-outlined text-[15px]">{option.icon}</span>
                            {option.label}
                        </span>
                        <span className="text-[11px] text-on-surface-variant/70">{option.hint}</span>
                    </button>
                )
            })}
        </div>
    )
}
