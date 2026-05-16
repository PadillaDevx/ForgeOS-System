/**
 * SessionHeader.tsx
 *
 * Encabezado de la página de sesión con el issue actual y el nombre del repo.
 */

import React from 'react'
import { useTranslation } from '../../hooks/useTranslation'

interface SessionHeaderProps {
    issueNumber: number | null
    issueTitle: string | null
    repoName: string | null
}

/**
 * Renderiza el título contextual de la sesión activa.
 */
export function SessionHeader({
    issueNumber,
    issueTitle,
    repoName,
}: SessionHeaderProps): React.JSX.Element {
    const { t } = useTranslation()
    const hasIssue = issueNumber !== null && issueTitle !== null

    return (
        <header className="flex items-start justify-between gap-stack-md">
            <div className="min-w-0">
                {hasIssue ? (
                    <h1 className="text-headline-lg font-headline-lg text-on-surface truncate">
                        Issue #{issueNumber}: {issueTitle}
                    </h1>
                ) : (
                    <h1 className="text-headline-lg font-headline-lg text-on-surface">
                        {t('session.title')}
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
