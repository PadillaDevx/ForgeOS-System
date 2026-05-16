/**
 * useGitHubProjectBoard.ts
 *
 * Hook que gestiona el tablero Kanban de un GitHub Project v2:
 * carga de ítems, estado del tablero y toda la lógica drag-and-drop.
 */

import { useCallback, useEffect, useState } from 'react'
import type { GitHubProjectBoard, GitHubProjectItem } from '../../types/github.types'
import * as githubService from '../../services/github.service'

/**
 * Estado y handlers del tablero Kanban de un proyecto de GitHub.
 */
export function useGitHubProjectBoard(id: string | undefined) {
    const [board, setBoard] = useState<GitHubProjectBoard | null>(null)
    const [loadingBoard, setLoadingBoard] = useState(true)
    const [boardError, setBoardError] = useState<string | null>(null)
    const [draggingItemId, setDraggingItemId] = useState<string | null>(null)
    const [dragOverId, setDragOverId] = useState<string | null>(null)

    /** Obtiene los ítems del proyecto desde la API de GitHub. */
    const fetchBoard = useCallback(async (): Promise<void> => {
        if (!id) return
        setLoadingBoard(true)
        setBoardError(null)
        try {
            const result = await githubService.getGitHubProjectItems(id)
            if (result.success && result.data) setBoard(result.data)
            else setBoardError(result.error ?? 'Could not load project items')
        } catch (err) {
            setBoardError(err instanceof Error ? err.message : 'Unexpected error loading board')
        } finally {
            setLoadingBoard(false)
        }
    }, [id])

    useEffect(() => { void fetchBoard() }, [fetchBoard])

    /** Inicia el arrastre de un ítem. */
    const handleDragStart = useCallback((e: React.DragEvent, itemId: string) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', itemId)
        setDraggingItemId(itemId)
    }, [])

    /** Finaliza el arrastre sin soltar en ningún objetivo. */
    const handleDragEnd = useCallback(() => {
        setDraggingItemId(null)
        setDragOverId(null)
    }, [])

    /** Actualiza la columna resaltada mientras se arrastra. */
    const handleDragOver = useCallback((_e: React.DragEvent, optionId: string | null) => {
        setDragOverId(optionId ?? '__no_status__')
    }, [])

    /**
     * Mueve un ítem a la columna destino.
     * Aplica una actualización optimista y revierte si la API falla.
     */
    const handleDrop = useCallback(async (targetOptionId: string | null): Promise<void> => {
        const itemId = draggingItemId
        setDraggingItemId(null)
        setDragOverId(null)
        if (!itemId || !board || !id) return

        const allItems = [...board.columns.flatMap((c) => c.items), ...board.noStatus]
        const item = allItems.find((i) => i.id === itemId)
        if (!item || item.statusOptionId === targetOptionId) return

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

        try {
            const result = await githubService.updateGitHubProjectItemStatus(id, itemId, board.fieldId, targetOptionId)
            if (!result.success) { setBoard(prevBoard); setBoardError(result.error ?? 'Failed to move item') }
        } catch (err) {
            setBoard(prevBoard)
            setBoardError(err instanceof Error ? err.message : 'Failed to move item')
        }
    }, [draggingItemId, board, id])

    return {
        board, loadingBoard, boardError,
        draggingItemId, dragOverId,
        fetchBoard, handleDragStart, handleDragEnd, handleDragOver, handleDrop,
    }
}
