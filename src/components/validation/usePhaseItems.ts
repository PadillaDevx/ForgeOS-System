/**
 * usePhaseItems.ts
 *
 * Hook que encapsula los ítems de validación de una fase concreta: carga
 * diferida al expandir, todos los handlers de mutación (estado, notas, texto,
 * criticidad, eliminación, remoción de la fase y creación) y el banner de
 * error asociado.
 */

import { useCallback, useEffect, useState } from 'react'
import type {
    ValidationItem,
    ValidationStatus,
    ValidationCriticality,
} from '../../types/validation.types'
import * as validationService from '../../services/validation.service'

/**
 * Gestiona los ítems de una fase. Vuelve a cargar al cambiar `expanded` a
 * `true`. Notifica al padre vía `onItemsChange` cuando hay cambios que pueden
 * afectar al resumen global.
 */
export function usePhaseItems(
    projectId: string,
    phaseId: string,
    expanded: boolean,
    onItemsChange: (phaseId: string) => void
) {
    const [items, setItems] = useState<ValidationItem[]>([])
    const [loadingItems, setLoadingItems] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Carga al expandir
    useEffect(() => {
        if (!expanded) return
        let cancelled = false
        const load = async (): Promise<void> => {
            setLoadingItems(true)
            try {
                const res = await validationService.getPhaseItems(phaseId)
                if (!cancelled && res.success && res.data) setItems(res.data)
            } finally {
                if (!cancelled) setLoadingItems(false)
            }
        }
        void load()
        return () => {
            cancelled = true
        }
    }, [phaseId, expanded])

    const handleStatusChange = useCallback(
        async (itemId: string, status: ValidationStatus): Promise<void> => {
            const res = await validationService.updateItemStatus(itemId, status)
            if (res.success && res.data) {
                setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
                onItemsChange(phaseId)
            } else if (!res.success) {
                setError('Failed to update status. Please try again.')
            }
        },
        [phaseId, onItemsChange]
    )

    const handleUpdateNotes = useCallback(
        async (itemId: string, notes: string): Promise<void> => {
            const current = items.find((it) => it.id === itemId)
            if (!current) return
            const res = await validationService.updateItemStatus(itemId, current.status, notes)
            if (res.success && res.data) {
                setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
            } else if (!res.success) {
                setError('Failed to save notes. Please try again.')
            }
        },
        [items]
    )

    const handleUpdateText = useCallback(
        async (itemId: string, text: string): Promise<void> => {
            const res = await validationService.updateItem(itemId, { text })
            if (res.success && res.data) {
                setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
            } else if (!res.success) {
                setError('Failed to update item text. Please try again.')
            }
        },
        []
    )

    const handleUpdateCriticality = useCallback(
        async (itemId: string, criticality: ValidationCriticality): Promise<void> => {
            const res = await validationService.updateItem(itemId, { criticality })
            if (res.success && res.data) {
                setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
            } else if (!res.success) {
                setError('Failed to update criticality. Please try again.')
            }
        },
        []
    )

    const handleRemoveFromPhase = useCallback(
        async (itemId: string, pid: string): Promise<void> => {
            const res = await validationService.removeItemFromPhase(itemId, pid)
            if (res.success) {
                setItems((prev) => prev.filter((it) => it.id !== itemId))
                onItemsChange(phaseId)
            } else {
                setError('Failed to remove item from phase. Please try again.')
            }
        },
        [phaseId, onItemsChange]
    )

    const handleDeleteItem = useCallback(
        async (itemId: string): Promise<void> => {
            const res = await validationService.deleteItem(itemId)
            if (res.success) {
                setItems((prev) => prev.filter((it) => it.id !== itemId))
                onItemsChange(phaseId)
            } else {
                setError('Failed to delete item. Please try again.')
            }
        },
        [phaseId, onItemsChange]
    )

    const createItem = useCallback(
        async (text: string): Promise<void> => {
            const res = await validationService.createItem(projectId, text, 'normal', phaseId)
            if (res.success && res.data) {
                setItems((prev) => [...prev, res.data!])
                onItemsChange(phaseId)
            } else if (!res.success) {
                setError('Failed to create item. Please try again.')
            }
        },
        [projectId, phaseId, onItemsChange]
    )

    return {
        items,
        loadingItems,
        error,
        setError,
        handleStatusChange,
        handleUpdateNotes,
        handleUpdateText,
        handleUpdateCriticality,
        handleRemoveFromPhase,
        handleDeleteItem,
        createItem,
    }
}
