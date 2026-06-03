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
    /** Called when the delete button is clicked. */
    onDelete?: () => void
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
export function ProjectCard({ project, onClick, onDelete }: ProjectCardProps): React.JSX.Element {
    const { t } = useTranslation()
    const Icon = resolveProjectIcon(project.icon)

    const { total, ok } = project.validationProgress
    const progressPct = total > 0 ? Math.round((ok / total) * 100) : 0

    const visibleTags = project.tags.slice(0, 3)
    const extraTags = project.tags.length - visibleTags.length

    const statusVariant = STATUS_BADGE_VARIANT[project.status] ?? 'gray'
    const statusLabel = t(`projects.status.${project.status}` as Parameters<typeof t>[0])

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={onClick}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onClick()
                }
            }}
            className="tonal-surface group/card relative w-full cursor-pointer rounded-xl text-left transition-all hover:border-primary/30 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
            {/* Colored left accent bar */}
            <span
                className="absolute inset-y-0 left-0 w-1 rounded-l-xl"
                style={{ backgroundColor: project.color }}
                aria-hidden="true"
            />

            <div className="px-4 py-4 pl-5">
                {/* Header row: icon + name + status badge + delete */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                            style={{ backgroundColor: `${project.color}22` }}
                        >
                            <Icon size={15} style={{ color: project.color }} />
                        </span>
                        <span className="truncate text-body-md font-semibold text-on-surface">
                            {project.name}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant={statusVariant}>{statusLabel}</Badge>
                        {onDelete && (
                            <button
                                type="button"
                                aria-label="Eliminar proyecto"
                                onClick={(e) => { e.stopPropagation(); onDelete() }}
                                className="rounded p-1 text-on-surface-variant opacity-0 transition-opacity hover:text-error group-hover/card:opacity-100 focus:opacity-100 focus:outline-none"
                            >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Description */}
                {project.description && (
                    <p className="mt-2 line-clamp-2 text-code-sm font-code-sm leading-relaxed text-on-surface-variant">
                        {project.description}
                    </p>
                )}

                {/* Validation progress bar */}
                {total > 0 && (
                    <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between">
                            <span className="text-code-sm font-code-sm text-on-surface-variant">
                                {t('projects.validationProgress')}
                            </span>
                            <span className="text-code-sm font-code-sm text-on-surface-variant">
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
                                className="inline-flex items-center rounded-md px-1.5 py-0.5 text-code-sm font-code-sm text-on-surface-variant ring-1 ring-outline-variant/30"
                            >
                                {tag}
                            </span>
                        ))}
                        {extraTags > 0 && (
                            <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-code-sm font-code-sm text-on-surface-variant ring-1 ring-outline-variant/30">
                                +{extraTags}
                            </span>
                        )}
                    </div>
                    <span className="shrink-0 text-code-sm font-code-sm text-on-surface-variant">0h</span>
                </div>
            </div>
        </div>
    )
}
