/**
 * SessionHeader.tsx
 *
 * Encabezado de la página de sesión: los issues que cubre la sesión y el repo.
 * Sin issues muestra el título de la sesión (sesiones de repo o de notas).
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import type { SessionIssueRef } from '../../types/session.types'

interface SessionHeaderProps {
    /** Issues que cubre la sesión. Vacío para sesiones de repo o de notas. */
    issues: SessionIssueRef[]
    /** Título de la sesión, usado cuando no hay issues. */
    title: string | null
    repoName: string | null
}

/**
 * Renderiza el título contextual de la sesión activa.
 */
export function SessionHeader({
    issues,
    title,
    repoName,
}: SessionHeaderProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <header className="flex items-start justify-between gap-stack-md">
            <div className="min-w-0">
                {issues.length === 1 && (
                    <h1 className="text-headline-lg font-headline-lg text-on-surface truncate">
                        Issue #{issues[0].number}: {issues[0].title}
                    </h1>
                )}
                {issues.length > 1 && (
                    <>
                        <h1 className="text-headline-lg font-headline-lg text-on-surface truncate">
                            {issues.length} issues · {title}
                        </h1>
                        <ul className="mt-1 space-y-0.5 text-code-sm font-code-sm text-on-surface-variant">
                            {issues.map((issue) => (
                                <li key={issue.number}>
                                    #{issue.number} {issue.title}
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                {issues.length === 0 && (
                    <h1 className="text-headline-lg font-headline-lg text-on-surface truncate">
                        {title ?? t('session.title')}
                    </h1>
                )}
                {repoName && (
                    <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                        branch: <span className="text-primary">main</span> · {repoName}
                    </p>
                )}
            </div>
        </header>
    )
}
