/**
 * GitHubProjectPage.tsx
 *
 * Tablero Kanban integrado para un GitHub Project v2.
 * Obtiene los ítems agrupados por el campo "Status" y los renderiza como
 * columnas desplazables con soporte drag-and-drop y cambio de estado.
 */

import React, { useEffect, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import type { GitHubProject } from '../../types/github.types'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes.constants'
import * as githubService from '../../services/github.service'
import { ItemCard } from './ProjectBoardItem'
import { KanbanColumn } from './ProjectBoardColumn'
import { GitHubProjectHeader } from './GitHubProjectHeader'
import { useGitHubProjectBoard } from './useGitHubProjectBoard'

/**
 * GitHubProjectPage — tablero Kanban de un GitHub Project v2.
 */
export default function GitHubProjectPage(): React.JSX.Element {
    const { id } = useParams<{ id: string }>()
    const location = useLocation()
    const navigate = useNavigate()

    const [project, setProject] = useState<GitHubProject | null>(
        (location.state as { project?: GitHubProject } | null)?.project ?? null
    )
    const [loadingMeta, setLoadingMeta] = useState(project === null)
    const [error, setError] = useState<string | null>(null)
    const [actionLoading, setActionLoading] = useState(false)

    const {
        board, loadingBoard, boardError,
        draggingItemId, dragOverId,
        fetchBoard, handleDragStart, handleDragEnd, handleDragOver, handleDrop,
    } = useGitHubProjectBoard(id)

    // Carga metadatos del proyecto si no llegaron por navigation state
    useEffect(() => {
        if (project !== null) return
        if (!id) { setError('Project not found'); setLoadingMeta(false); return }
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

    const handleToggleClosed = async (): Promise<void> => {
        if (!project) return
        setActionLoading(true)
        try {
            const result = project.closed
                ? await githubService.reopenGitHubProject(project.id)
                : await githubService.closeGitHubProject(project.id)
            if (result.success) setProject((p) => p ? { ...p, closed: !p.closed } : p)
        } finally {
            setActionLoading(false)
        }
    }

    if (loadingMeta) return <div className="flex flex-1 items-center justify-center py-20"><Spinner size="md" /></div>

    if (error || !project) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
                <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">error</span>
                <p className="text-body-md text-on-surface-variant">{error ?? 'Project not found'}</p>
                <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.PROJECTS)}>Back to projects</Button>
            </div>
        )
    }

    const totalItems = board
        ? board.columns.reduce((s, c) => s + c.items.length, 0) + board.noStatus.length
        : 0

    return (
        <div className="flex flex-col h-full overflow-hidden">
            <GitHubProjectHeader
                project={project}
                totalItems={totalItems}
                loadingBoard={loadingBoard}
                actionLoading={actionLoading}
                onRefresh={() => void fetchBoard()}
                onToggleClosed={() => void handleToggleClosed()}
            />

            {loadingBoard ? (
                <div className="flex flex-1 items-center justify-center"><Spinner size="md" /></div>
            ) : boardError ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center px-8">
                    <span className="material-symbols-outlined text-[40px] text-error/60">error_outline</span>
                    <p className="text-body-md text-on-surface-variant max-w-sm">{boardError}</p>
                    <button type="button" onClick={() => void fetchBoard()} className="text-sm text-primary hover:underline focus:outline-none">Retry</button>
                </div>
            ) : board === null ? null : board.columns.length === 0 ? (
                <div className="flex-1 overflow-y-auto px-margin-desktop py-5">
                    <div className="flex flex-col gap-2 max-w-xl">
                        {board.noStatus.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 py-24 text-center">
                                <span className="material-symbols-outlined text-[48px] text-on-surface-variant/30">table_chart</span>
                                <p className="text-body-md text-on-surface-variant">No items in this project yet</p>
                                <button type="button" onClick={() => void githubService.openExternal(project.url)} className="text-sm text-primary hover:underline focus:outline-none">Add items on GitHub →</button>
                            </div>
                        ) : (
                            board.noStatus.map((item) => <ItemCard key={item.id} item={item} />)
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex-1 overflow-x-auto overflow-y-auto">
                    <div className="flex gap-4 px-margin-desktop py-5 items-start" style={{ width: 'max-content', minWidth: '100%', minHeight: '100%' }}>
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

