/**
 * @file ProjectCard.tsx
 * @description Rich card component for a project with progress, tags, and Lucide icon.
 */

import React from 'react'
import type { ProjectWithProgress } from '../types/project.types'
import { resolveProjectIcon } from '../constants/project.constants'
import { Badge } from './ui/Badge'
import { useTranslation } from '../hooks/useTranslation'

/** Maps ProjectStatus to a Badge variant. */
const STATUS_BADGE_VARIANT: Record<string, 'green' | 'yellow' | 'red' | 'gray'> = {
    active: 'green',
    paused: 'yellow',
    completed: 'gray',
    archived: 'red',
}

interface ProjectCardProps {
    project: ProjectWithProgress
    /** Called when the card body is clicked. */
    onClick: () => void
}

/**
 * Renders a dark-themed project card with:
 * - A colored left border derived from `project.color`
 * - A Lucide icon matching `project.icon`
 * - Name, truncated description, status badge
 * - Validation progress bar (ok / total)
 * - Up to 3 tags
 * - Time placeholder ("0h")
 */
export function ProjectCard({ project, onClick }: ProjectCardProps): React.JSX.Element {
    const { t } = useTranslation()
    const Icon = resolveProjectIcon(project.icon)

    const { total, ok } = project.validationProgress
    const progressPct = total > 0 ? Math.round((ok / total) * 100) : 0

    const visibleTags = project.tags.slice(0, 3)
    const extraTags = project.tags.length - visibleTags.length

    const statusVariant = STATUS_BADGE_VARIANT[project.status] ?? 'gray'
    const statusLabel = t(`projects.status.${project.status}` as Parameters<typeof t>[0])

    return (
        <button
            type="button"
            onClick={onClick}
            className="group relative w-full rounded-xl border border-white/[0.07] bg-zinc-900 text-left transition-all hover:border-white/[0.14] hover:bg-zinc-800/70 hover:shadow-lg hover:shadow-black/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-evergreen-accent-bright/60"
        >
            {/* Colored left accent bar */}
            <span
                className="absolute inset-y-0 left-0 w-1 rounded-l-xl"
                style={{ backgroundColor: project.color }}
                aria-hidden="true"
            />

            <div className="px-4 py-4 pl-5">
                {/* Header row: icon + name + status badge */}
                <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                            style={{ backgroundColor: `${project.color}22` }}
                        >
                            <Icon size={15} style={{ color: project.color }} />
                        </span>
                        <span className="truncate font-sans text-sm font-semibold text-evergreen-text">
                            {project.name}
                        </span>
                    </div>
                    <Badge variant={statusVariant} className="shrink-0">
                        {statusLabel}
                    </Badge>
                </div>

                {/* Description */}
                {project.description && (
                    <p className="mt-2 line-clamp-2 font-sans text-xs leading-relaxed text-evergreen-muted">
                        {project.description}
                    </p>
                )}

                {/* Validation progress bar */}
                {total > 0 && (
                    <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between">
                            <span className="font-sans text-[10px] text-evergreen-muted">
                                {t('projects.validationProgress')}
                            </span>
                            <span className="font-mono text-[10px] text-evergreen-muted">
                                {ok}/{total} · {progressPct}%
                            </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-700/60">
                            <div
                                className="h-full rounded-full transition-all"
                                style={{ width: `${progressPct}%`, backgroundColor: project.color }}
                            />
                        </div>
                    </div>
                )}

                {/* Footer: tags + time */}
                <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                        {visibleTags.map((tag) => (
                            <span
                                key={tag}
                                className="inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] text-evergreen-muted ring-1 ring-white/10"
                            >
                                {tag}
                            </span>
                        ))}
                        {extraTags > 0 && (
                            <span className="inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] text-evergreen-muted ring-1 ring-white/10">
                                +{extraTags}
                            </span>
                        )}
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-evergreen-muted">0h</span>
                </div>
            </div>
        </button>
    )
}
