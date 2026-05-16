/**
 * DashboardActiveRepoCard.tsx
 *
 * Tarjeta cuadrada de repositorio activo en el panel principal.
 * Al pulsarla navega a los issues del repositorio.
 */

import React from 'react'
import { formatRelativeTime } from '../../utils/time.utils'
import type { GitHubRepo } from '../../types/github.types'

interface DashboardActiveRepoCardProps {
    repo: GitHubRepo
    onClick: () => void
}

/**
 * Tarjeta compacta de repositorio con nombre, lenguaje, tiempo relativo y barra de progreso.
 */
export function DashboardActiveRepoCard({ repo, onClick }: DashboardActiveRepoCardProps): React.JSX.Element {
    return (
        <button
            type="button"
            onClick={onClick}
            className="tonal-surface group rounded-xl p-stack-md text-left transition-all hover:border-primary/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
            <div className="flex items-start justify-between mb-stack-md">
                <div className="w-9 h-9 rounded-lg bg-primary-container/60 flex items-center justify-center text-on-primary-container">
                    <span className="material-symbols-outlined text-[20px]">account_tree</span>
                </div>
                <span className="text-code-sm font-code-sm text-on-surface-variant">
                    {formatRelativeTime(repo.pushed_at ?? repo.updated_at)}
                </span>
            </div>
            <p className="text-body-md font-medium text-on-surface truncate group-hover:text-primary transition-colors">
                {repo.name}
            </p>
            <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant truncate">
                {repo.language ?? 'main'}
            </p>
            <div className="mt-stack-md h-1 w-full rounded-full bg-surface-container-highest overflow-hidden">
                <div
                    className="h-full rounded-full bg-primary/80"
                    style={{ width: `${Math.min(100, Math.round((repo.stargazers_count % 10) * 10 + 30))}%` }}
                />
            </div>
        </button>
    )
}
