/**
 * ProjectBoardItem.tsx
 *
 * Tarjeta de ítem del tablero Kanban de GitHub Projects v2.
 * Soporta ítems de tipo Issue, PullRequest y DraftIssue con el ícono de estado correspondiente.
 * Soporta drag-and-drop nativo cuando se indica que el ítem es arrastrable.
 * Utilizada por ProjectBoardColumn y GitHubProjectPage.
 */

import React from 'react'
import type { GitHubProjectItem } from '../../types/github.types'
import * as githubService from '../../services/github.service'

// ─── Paleta de colores GitHub ─────────────────────────────────────────────────

export const GH_COLORS: Record<string, { dot: string; text: string }> = {
    RED: { dot: 'bg-error', text: 'text-error' },
    ORANGE: { dot: 'bg-[#f97316]', text: 'text-[#f97316]' },
    YELLOW: { dot: 'bg-[#eab308]', text: 'text-[#eab308]' },
    GREEN: { dot: 'bg-[#22c55e]', text: 'text-[#22c55e]' },
    BLUE: { dot: 'bg-primary', text: 'text-primary' },
    PURPLE: { dot: 'bg-[#a855f7]', text: 'text-[#a855f7]' },
    PINK: { dot: 'bg-[#ec4899]', text: 'text-[#ec4899]' },
    GRAY: { dot: 'bg-outline-variant', text: 'text-on-surface-variant' },
}

/**
 * Resuelve las clases de color a partir del nombre de color de la API de GitHub.
 */
export function resolveGhColor(color: string): { dot: string; text: string } {
    return GH_COLORS[color.toUpperCase()] ?? GH_COLORS.GRAY
}

// ─── Ícono de estado del ítem ─────────────────────────────────────────────────

/**
 * Ícono que representa el estado de un ítem según su tipo y estado de GitHub.
 */
export function ItemStateIcon({ item }: { item: GitHubProjectItem }): React.JSX.Element {
    if (item.type === 'DraftIssue') {
        return (
            <span className="material-symbols-outlined text-[15px] text-on-surface-variant/50">
                radio_button_unchecked
            </span>
        )
    }
    if (item.type === 'PullRequest') {
        if (item.state === 'merged') {
            return <span className="material-symbols-outlined text-[15px] text-[#a855f7]">merge</span>
        }
        if (item.state === 'closed') {
            return <span className="material-symbols-outlined text-[15px] text-error">remove_circle_outline</span>
        }
        return <span className="material-symbols-outlined text-[15px] text-[#22c55e]">call_merge</span>
    }
    // Issue
    if (item.state === 'closed') {
        return <span className="material-symbols-outlined text-[15px] text-[#a855f7]">task_alt</span>
    }
    return <span className="material-symbols-outlined text-[15px] text-[#22c55e]">radio_button_unchecked</span>
}

// ─── Tarjeta de ítem ──────────────────────────────────────────────────────────

export interface ItemCardProps {
    item: GitHubProjectItem
    draggable?: boolean
    isDragging?: boolean
    onDragStart?: (e: React.DragEvent, itemId: string) => void
    onDragEnd?: () => void
}

/**
 * Tarjeta de ítem del tablero Kanban con soporte para drag-and-drop y apertura en GitHub.
 */
export function ItemCard({
    item,
    draggable: isDraggable = false,
    isDragging = false,
    onDragStart,
    onDragEnd,
}: ItemCardProps): React.JSX.Element {
    const handleClick = (): void => {
        if (item.url) void githubService.openExternal(item.url)
    }

    return (
        <div
            draggable={isDraggable}
            onDragStart={isDraggable && onDragStart ? (e) => onDragStart(e, item.id) : undefined}
            onDragEnd={isDraggable && onDragEnd ? onDragEnd : undefined}
            onDragOver={(e) => e.preventDefault()}
            role={item.url ? 'button' : undefined}
            tabIndex={item.url ? 0 : undefined}
            onClick={item.url ? handleClick : undefined}
            onKeyDown={item.url ? (e) => { if (e.key === 'Enter') handleClick() } : undefined}
            className={`group rounded-lg border border-outline-variant/15 bg-surface p-3 flex flex-col gap-1.5 transition-all ${
                isDragging ? 'opacity-40 scale-95 cursor-grabbing shadow-lg' : ''
            } ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''} ${
                item.url && !isDraggable
                    ? 'cursor-pointer hover:border-primary/30 hover:bg-surface-container focus:outline-none focus:ring-1 focus:ring-primary'
                    : item.url
                        ? 'hover:border-primary/20 hover:bg-surface-container focus:outline-none focus:ring-1 focus:ring-primary'
                        : ''
            }`}
        >
            <div className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0">
                    <ItemStateIcon item={item} />
                </span>
                <p className="text-sm text-on-surface leading-snug line-clamp-3 flex-1">
                    {item.title}
                </p>
                {item.url && (
                    <span className="material-symbols-outlined text-[13px] text-on-surface-variant/20 group-hover:text-on-surface-variant/60 transition-colors shrink-0 mt-0.5">
                        open_in_new
                    </span>
                )}
            </div>
            <div className="flex items-center gap-1.5 pl-[23px] flex-wrap">
                {item.repoName && (
                    <span className="text-xs text-on-surface-variant/50 truncate max-w-[160px]">
                        {item.repoName}
                    </span>
                )}
                {item.number !== null && (
                    <span className="text-xs text-on-surface-variant/35 font-mono">
                        #{item.number}
                    </span>
                )}
                {item.type === 'DraftIssue' && (
                    <span className="text-xs text-on-surface-variant/35 italic">draft</span>
                )}
            </div>
        </div>
    )
}
