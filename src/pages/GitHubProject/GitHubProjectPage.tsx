/**
 * GitHubProjectPage.tsx
 *
 * Tablero Kanban integrado para un GitHub Project v2.
 * Obtiene los ítems agrupados por el campo "Status" y los renderiza como
 * columnas desplazables, con soporte drag-and-drop y cambio de estado.
 */

import React, { useEffect, useState, useCallback } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, ExternalLinkIcon, RefreshCwIcon } from 'lucide-react'
import type {
    GitHubProject,
    GitHubProjectBoard,
    GitHubProjectItem,
} from '../../types/github.types'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes.constants'
import * as githubService from '../../services/github.service'

// ─── Color palette mapping from GitHub's color enum ──────────────────────────

const GH_COLORS: Record<string, { dot: string; text: string }> = {
    RED: { dot: 'bg-error', text: 'text-error' },
    ORANGE: { dot: 'bg-[#f97316]', text: 'text-[#f97316]' },
    YELLOW: { dot: 'bg-[#eab308]', text: 'text-[#eab308]' },
    GREEN: { dot: 'bg-[#22c55e]', text: 'text-[#22c55e]' },
    BLUE: { dot: 'bg-primary', text: 'text-primary' },
    PURPLE: { dot: 'bg-[#a855f7]', text: 'text-[#a855f7]' },
    PINK: { dot: 'bg-[#ec4899]', text: 'text-[#ec4899]' },
    GRAY: { dot: 'bg-outline-variant', text: 'text-on-surface-variant' },
}

function resolveColor(color: string): { dot: string; text: string } {
    return GH_COLORS[color.toUpperCase()] ?? GH_COLORS.GRAY
}

// ─── Item state icon ──────────────────────────────────────────────────────────

function ItemStateIcon({ item }: { item: GitHubProjectItem }): React.JSX.Element {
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

// ─── Item card ────────────────────────────────────────────────────────────────

interface ItemCardProps {
    item: GitHubProjectItem
    draggable?: boolean
    isDragging?: boolean
    onDragStart?: (e: React.DragEvent, itemId: string) => void
    onDragEnd?: () => void
}

function ItemCard({ item, draggable: isDraggable = false, isDragging = false, onDragStart, onDragEnd }: ItemCardProps): React.JSX.Element {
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
            className={`group rounded-lg border border-outline-variant/15 bg-surface p-3 flex flex-col gap-1.5 transition-all ${isDragging ? 'opacity-40 scale-95 cursor-grabbing shadow-lg' : ''
                } ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''} ${item.url && !isDraggable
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

// ─── Kanban column ────────────────────────────────────────────────────────────

const COLLAPSED_LIMIT = 5

interface KanbanColumnProps {
    name: string
    color: string
    optionId: string | null
    items: GitHubProjectItem[]
    draggingItemId: string | null
    dragOverId: string | null
    canDrag: boolean
    onDragStart: (e: React.DragEvent, itemId: string) => void
    onDragEnd: () => void
    onDragOver: (e: React.DragEvent, optionId: string | null) => void
    onDrop: (optionId: string | null) => void
}

function KanbanColumn({
    name, color, optionId, items,
    draggingItemId, dragOverId, canDrag,
    onDragStart, onDragEnd, onDragOver, onDrop,
}: KanbanColumnProps): React.JSX.Element {
    const [expanded, setExpanded] = useState(false)
    const c = resolveColor(color)
    const isOver = dragOverId === (optionId ?? '__no_status__')

    // While dragging always show all items (all columns are valid drop targets)
    const showAll = draggingItemId !== null || expanded || items.length <= COLLAPSED_LIMIT
    const visibleItems = showAll ? items : items.slice(0, COLLAPSED_LIMIT)
    const hiddenCount = items.length - COLLAPSED_LIMIT

    return (
        <div
            className="flex flex-col gap-2.5 w-[272px] min-w-[272px]"
            onDragOver={(e) => { e.preventDefault(); onDragOver(e, optionId) }}
            onDrop={(e) => { e.preventDefault(); onDrop(optionId) }}
        >
            {/* Column header */}
            <div className="flex items-center gap-2 px-1 py-0.5">
                <span className={`w-3 h-3 rounded-full shrink-0 ${c.dot}`} />
                <span className="text-sm font-medium text-on-surface">{name}</span>
                <span className="ml-auto text-xs text-on-surface-variant/50 bg-outline-variant/15 rounded-full px-2 py-0.5 font-mono tabular-nums">
                    {items.length}
                </span>
            </div>

            {/* Item list drop zone */}
            <div
                className={`flex flex-col gap-2 rounded-xl p-1.5 transition-all ${isOver
                        ? 'bg-primary/8 ring-2 ring-primary/30 ring-dashed'
                        : draggingItemId
                            ? 'bg-outline-variant/5 ring-1 ring-dashed ring-outline-variant/20'
                            : ''
                    }`}
            >
                {visibleItems.map((item) => (
                    <ItemCard
                        key={item.id}
                        item={item}
                        draggable={canDrag}
                        isDragging={draggingItemId === item.id}
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                    />
                ))}

                {/* Drop indicator — always shown at the bottom when hovering, or as placeholder when empty */}
                {isOver ? (
                    <div className="rounded-md border-2 border-dashed border-primary/40 py-3 flex items-center justify-center">
                        <p className="text-xs text-primary/60">Soltar aquí</p>
                    </div>
                ) : items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-outline-variant/20 py-10 flex items-center justify-center">
                        <p className="text-xs text-on-surface-variant/30">
                            {draggingItemId ? 'Soltar aquí' : 'Sin items'}
                        </p>
                    </div>
                ) : null}
            </div>

            {/* Collapse / expand — hidden while dragging so all cards stay visible as targets */}
            {items.length > COLLAPSED_LIMIT && draggingItemId === null && (
                <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="text-xs text-on-surface-variant/50 hover:text-primary transition-colors text-center py-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
                >
                    {expanded ? 'Ver menos' : `Ver ${hiddenCount} más`}
                </button>
            )}
        </div>
    )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GitHubProjectPage(): React.JSX.Element {
    const { id } = useParams<{ id: string }>()
    const location = useLocation()
    const navigate = useNavigate()

    // Prefer project data from navigation state (avoids extra fetch on normal flow)
    const [project, setProject] = useState<GitHubProject | null>(
        (location.state as { project?: GitHubProject } | null)?.project ?? null
    )
    const [board, setBoard] = useState<GitHubProjectBoard | null>(null)
    const [loadingMeta, setLoadingMeta] = useState(project === null)
    const [loadingBoard, setLoadingBoard] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [boardError, setBoardError] = useState<string | null>(null)
    const [actionLoading, setActionLoading] = useState(false)
    // Drag-and-drop state
    const [draggingItemId, setDraggingItemId] = useState<string | null>(null)
    const [dragOverId, setDragOverId] = useState<string | null>(null)

    // Fetch project metadata when not available from navigation state
    useEffect(() => {
        if (project !== null) return
        if (!id) {
            setError('Project not found')
            setLoadingMeta(false)
            return
        }
        const fetchMeta = async (): Promise<void> => {
            const result = await githubService.getGitHubProjects()
            if (result.success && result.data) {
                const found = result.data.find((p) => p.id === id)
                if (found) setProject(found)
                else setError('Project not found')
            } else {
                setError(result.error ?? 'Could not load project')
            }
            setLoadingMeta(false)
        }
        void fetchMeta()
    }, [id, project])

    // Fetch board items
    const fetchBoard = useCallback(async (): Promise<void> => {
        if (!id) return
        setLoadingBoard(true)
        setBoardError(null)
        try {
            const result = await githubService.getGitHubProjectItems(id)
            if (result.success && result.data) {
                setBoard(result.data)
            } else {
                setBoardError(result.error ?? 'Could not load project items')
            }
        } catch (err) {
            setBoardError(err instanceof Error ? err.message : 'Unexpected error loading board')
        } finally {
            setLoadingBoard(false)
        }
    }, [id])

    useEffect(() => { void fetchBoard() }, [fetchBoard])

    // ── Drag-and-drop handlers ─────────────────────────────────────────────────

    const handleDragStart = useCallback((e: React.DragEvent, itemId: string) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', itemId)
        setDraggingItemId(itemId)
    }, [])

    const handleDragEnd = useCallback(() => {
        setDraggingItemId(null)
        setDragOverId(null)
    }, [])

    const handleDragOver = useCallback((_e: React.DragEvent, optionId: string | null) => {
        setDragOverId(optionId ?? '__no_status__')
    }, [])

    const handleDrop = useCallback(async (targetOptionId: string | null): Promise<void> => {
        const itemId = draggingItemId
        setDraggingItemId(null)
        setDragOverId(null)

        if (!itemId || !board || !id) return

        // Find item in current board
        const allItems = [...board.columns.flatMap((c) => c.items), ...board.noStatus]
        const item = allItems.find((i) => i.id === itemId)
        if (!item || item.statusOptionId === targetOptionId) return

        // Optimistic update
        const prevBoard = board
        const targetOption = targetOptionId
            ? board.columns.find((c) => c.option.id === targetOptionId)?.option ?? null
            : null
        const updatedItem: GitHubProjectItem = {
            ...item,
            statusOptionId: targetOptionId,
            statusName: targetOption?.name ?? null,
        }

        setBoard({
            ...board,
            columns: board.columns.map((col) => ({
                ...col,
                items: [
                    ...col.items.filter((i) => i.id !== itemId),
                    ...(col.option.id === targetOptionId ? [updatedItem] : []),
                ],
            })),
            noStatus: targetOptionId === null
                ? [...board.noStatus.filter((i) => i.id !== itemId), updatedItem]
                : board.noStatus.filter((i) => i.id !== itemId),
        })

        // Call API
        try {
            const result = await githubService.updateGitHubProjectItemStatus(id, itemId, board.fieldId, targetOptionId)
            if (!result.success) {
                setBoard(prevBoard)
                setBoardError(result.error ?? 'Failed to move item')
            }
        } catch (err) {
            setBoard(prevBoard)
            setBoardError(err instanceof Error ? err.message : 'Failed to move item')
        }
    }, [draggingItemId, board, id])

    const handleToggleClosed = async (): Promise<void> => {
        if (!project) return
        setActionLoading(true)
        try {
            const result = project.closed
                ? await githubService.reopenGitHubProject(project.id)
                : await githubService.closeGitHubProject(project.id)
            if (result.success) {
                setProject((p) => p ? { ...p, closed: !p.closed } : p)
            }
        } finally {
            setActionLoading(false)
        }
    }

    const formatDate = (iso: string): string => {
        try {
            return new Intl.DateTimeFormat(undefined, {
                month: 'short', day: 'numeric', year: 'numeric',
            }).format(new Date(iso))
        } catch {
            return iso
        }
    }

    if (loadingMeta) {
        return (
            <div className="flex flex-1 items-center justify-center py-20">
                <Spinner size="md" />
            </div>
        )
    }

    if (error || !project) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
                <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">error</span>
                <p className="text-body-md text-on-surface-variant">{error ?? 'Project not found'}</p>
                <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.PROJECTS)}>
                    Back to projects
                </Button>
            </div>
        )
    }

    const totalItems = board
        ? board.columns.reduce((s, c) => s + c.items.length, 0) + board.noStatus.length
        : 0

    return (
        <div className="flex flex-col h-full overflow-hidden">

            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className="flex items-center gap-3 px-margin-desktop py-3.5 border-b border-outline-variant/10 shrink-0 flex-wrap gap-y-2">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/40 transition-colors focus:outline-none focus:ring-1 focus:ring-primary shrink-0"
                    aria-label="Go back"
                >
                    <ArrowLeftIcon size={18} />
                </button>

                <span className="material-symbols-outlined text-[20px] text-primary/70 shrink-0">
                    table_chart
                </span>

                <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                    <h1 className="text-headline-sm font-headline-sm text-on-surface">{project.title}</h1>
                    <span className="text-code-sm font-code-sm text-on-surface-variant">#{project.number}</span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${project.closed ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'
                        }`}>
                        <span className="material-symbols-outlined text-[12px]">
                            {project.closed ? 'archive' : 'check_circle'}
                        </span>
                        {project.closed ? 'Closed' : 'Open'}
                    </span>
                    {project.shortDescription && (
                        <span className="hidden md:inline text-code-sm font-code-sm text-on-surface-variant/60">
                            {project.shortDescription}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    {!loadingBoard && board && (
                        <span className="hidden md:inline text-xs text-on-surface-variant/50 mr-1">
                            {totalItems} items · {formatDate(project.updatedAt)}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => void fetchBoard()}
                        disabled={loadingBoard}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary transition-colors focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-40"
                        title="Refresh board"
                    >
                        <RefreshCwIcon size={15} className={loadingBoard ? 'animate-spin' : ''} />
                    </button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void githubService.openExternal(project.url)}
                        className="gap-1.5"
                    >
                        <ExternalLinkIcon size={14} />
                        GitHub
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleToggleClosed()}
                        disabled={actionLoading}
                        className="gap-1.5"
                    >
                        <span className="material-symbols-outlined text-[15px]">
                            {project.closed ? 'restart_alt' : 'archive'}
                        </span>
                        {project.closed ? 'Reopen' : 'Close'}
                    </Button>
                </div>
            </div>

            {/* ── Board ────────────────────────────────────────────────────── */}
            {loadingBoard ? (
                <div className="flex flex-1 items-center justify-center">
                    <Spinner size="md" />
                </div>
            ) : boardError ? (
                /* Board fetch error — show inline so the header stays */
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center px-8">
                    <span className="material-symbols-outlined text-[40px] text-error/60">error_outline</span>
                    <p className="text-body-md text-on-surface-variant max-w-sm">{boardError}</p>
                    <button
                        type="button"
                        onClick={() => void fetchBoard()}
                        className="text-sm text-primary hover:underline focus:outline-none"
                    >
                        Retry
                    </button>
                </div>
            ) : board === null ? null : board.columns.length === 0 ? (
                /* No Status field — show flat list (no DnD since there are no status columns) */
                <div className="flex-1 overflow-y-auto px-margin-desktop py-5">
                    <div className="flex flex-col gap-2 max-w-xl">
                        {board.noStatus.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 py-24 text-center">
                                <span className="material-symbols-outlined text-[48px] text-on-surface-variant/30">
                                    table_chart
                                </span>
                                <p className="text-body-md text-on-surface-variant">No items in this project yet</p>
                                <button
                                    type="button"
                                    onClick={() => void githubService.openExternal(project.url)}
                                    className="text-sm text-primary hover:underline focus:outline-none"
                                >
                                    Add items on GitHub →
                                </button>
                            </div>
                        ) : (
                            board.noStatus.map((item) => <ItemCard key={item.id} item={item} />)
                        )}
                    </div>
                </div>
            ) : (
                /* Kanban board with drag-and-drop */
                <div className="flex-1 overflow-x-auto overflow-y-auto">
                    <div
                        className="flex gap-4 px-margin-desktop py-5 items-start"
                        style={{ width: 'max-content', minWidth: '100%', minHeight: '100%' }}
                    >
                        {board.columns.map((col) => (
                            <KanbanColumn
                                key={col.option.id}
                                name={col.option.name}
                                color={col.option.color}
                                optionId={col.option.id}
                                items={col.items}
                                draggingItemId={draggingItemId}
                                dragOverId={dragOverId}
                                canDrag={board.fieldId !== ''}
                                onDragStart={handleDragStart}
                                onDragEnd={handleDragEnd}
                                onDragOver={handleDragOver}
                                onDrop={(targetId) => void handleDrop(targetId)}
                            />
                        ))}
                        {(board.noStatus.length > 0 || draggingItemId !== null) && (
                            <KanbanColumn
                                name="No status"
                                color="GRAY"
                                optionId={null}
                                items={board.noStatus}
                                draggingItemId={draggingItemId}
                                dragOverId={dragOverId}
                                canDrag={board.fieldId !== ''}
                                onDragStart={handleDragStart}
                                onDragEnd={handleDragEnd}
                                onDragOver={handleDragOver}
                                onDrop={(targetId) => void handleDrop(targetId)}
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
