/**
 * IssueStep.tsx
 *
 * Lista de issues abiertos del repo elegido, con selección múltiple. La sesión
 * puede cubrir uno o varios issues.
 */

import React from 'react'
import type { GitHubIssue } from '../../types/github.types'

interface IssueStepProps {
    issues: GitHubIssue[]
    loading: boolean
    /** IDs de los issues marcados. */
    selectedIds: number[]
    onToggleIssue: (issue: GitHubIssue) => void
}

/**
 * Renderiza la lista de issues con casillas de selección múltiple.
 */
export function IssueStep({
    issues,
    loading,
    selectedIds,
    onToggleIssue,
}: IssueStepProps): React.JSX.Element {
    return (
        <div className="max-h-72 overflow-y-auto px-2 pb-2">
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
                    {issues.map((issue) => {
                        const checked = selectedIds.includes(issue.id)
                        return (
                            <li key={issue.id}>
                                <button
                                    type="button"
                                    onClick={() => onToggleIssue(issue)}
                                    aria-pressed={checked}
                                    className={[
                                        'group w-full flex items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50',
                                        checked ? 'bg-primary/10 ring-1 ring-primary/30' : 'hover:bg-surface-container-high',
                                    ].join(' ')}
                                >
                                    <span
                                        className={[
                                            'material-symbols-outlined mt-0.5 shrink-0 text-[16px]',
                                            checked ? 'text-primary' : 'text-on-surface-variant/50',
                                        ].join(' ')}
                                    >
                                        {checked ? 'check_box' : 'check_box_outline_blank'}
                                    </span>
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
                        )
                    })}
                </ul>
            )}
        </div>
    )
}
