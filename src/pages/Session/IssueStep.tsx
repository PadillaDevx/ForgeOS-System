/**
 * IssueStep.tsx
 *
 * Paso 2 del modal de nueva sesión: lista de issues del repo seleccionado y
 * opción de introducir un título personalizado en lugar de elegir un issue.
 */

import React from 'react'
import type { GitHubIssue } from '../../types/github.types'

interface IssueStepProps {
    issues: GitHubIssue[]
    loading: boolean
    pendingIssue: GitHubIssue | null
    onSelectIssue: (issue: GitHubIssue) => void
    useCustomTitle: boolean
    onToggleCustomTitle: () => void
    customTitle: string
    onCustomTitleChange: (v: string) => void
    onConfirm: () => void
}

/**
 * Renderiza el paso 2 (selección de issue / título personalizado).
 */
export function IssueStep({
    issues,
    loading,
    pendingIssue,
    onSelectIssue,
    useCustomTitle,
    onToggleCustomTitle,
    customTitle,
    onCustomTitleChange,
    onConfirm,
}: IssueStepProps): React.JSX.Element {
    return (
        <div className="max-h-72 overflow-y-auto px-2 pb-2">
            <div className="pt-1 pb-1">
                <button
                    type="button"
                    onClick={onToggleCustomTitle}
                    className={[
                        'group w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                        useCustomTitle
                            ? 'bg-primary-container/40 text-on-primary-container'
                            : 'hover:bg-surface-container-high text-on-surface-variant',
                    ].join(' ')}
                >
                    <span className="material-symbols-outlined text-[16px] shrink-0">edit_note</span>
                    <span className="text-[13px] font-medium">Título personalizado</span>
                </button>
                {useCustomTitle && (
                    <input
                        type="text"
                        value={customTitle}
                        onChange={(e) => onCustomTitleChange(e.target.value)}
                        placeholder="Título de la sesión…"
                        autoFocus
                        className="mt-1.5 w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[13px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') onConfirm()
                        }}
                    />
                )}
            </div>

            <div className="my-1 h-px bg-outline-variant/10" />

            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                </div>
            ) : issues.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-on-surface-variant">
                    Sin issues abiertos
                </p>
            ) : (
                <ul>
                    {issues.map((issue) => (
                        <li key={issue.id}>
                            <button
                                type="button"
                                onClick={() => onSelectIssue(issue)}
                                className={[
                                    'group w-full flex items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                                    pendingIssue?.id === issue.id
                                        ? 'bg-primary/10 ring-1 ring-primary/30'
                                        : 'hover:bg-surface-container-high',
                                ].join(' ')}
                            >
                                <span className="mt-0.5 shrink-0 text-[11px] font-mono text-on-surface-variant tabular-nums">
                                    #{issue.number}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[13px] text-on-surface leading-snug">
                                        {issue.title}
                                    </p>
                                    {issue.labels.length > 0 && (
                                        <div className="mt-1 flex flex-wrap gap-1">
                                            {issue.labels.map((label) => (
                                                <span
                                                    key={label.name}
                                                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                                    style={{
                                                        backgroundColor: `#${label.color}22`,
                                                        color: `#${label.color}`,
                                                    }}
                                                >
                                                    {label.name}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
