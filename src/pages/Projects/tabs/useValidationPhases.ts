/**
 * useValidationPhases.ts
 *
 * Hook que encapsula el estado y las operaciones del flujo de fases de validación
 * de un proyecto: carga inicial, resumen, CRUD de fases, reordenamiento (DnD y
 * por teclado) y propagación de cambios en ítems.
 *
 * Toda comunicación con el proceso principal se delega a validationService.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import type { DragEndEvent } from '@dnd-kit/core'
import type {
    ValidationPhaseWithProgress,
    ValidationSummary,
} from '../../../types/validation.types'
import * as validationService from '../../../services/validation.service'

// ─── Resumen vacío por defecto ────────────────────────────────────────────────

const EMPTY_SUMMARY: ValidationSummary = {
    total: 0,
    ok: 0,
    broken: 0,
    partial: 0,
    unvalidated: 0,
    criticalPending: 0,
}

/**
 * Encapsula todo el estado y los handlers asociados a las fases de validación
 * de un proyecto. El tipo de retorno se infiere automáticamente.
 */
export function useValidationPhases(projectId: string) {
    const [phases, setPhases] = useState<ValidationPhaseWithProgress[]>([])
    const [summary, setSummary] = useState<ValidationSummary>(EMPTY_SUMMARY)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [addingPhase, setAddingPhase] = useState(false)
    const [newPhaseName, setNewPhaseName] = useState('')

    const isSubmittingPhaseRef = useRef(false)

    // ── Carga ──────────────────────────────────────────────────────────────────

    const fetchAll = useCallback(async (): Promise<void> => {
        setLoading(true)
        try {
            const [phasesRes, summaryRes] = await Promise.all([
                validationService.getPhases(projectId),
                validationService.getSummary(projectId),
            ])
            if (phasesRes.success && phasesRes.data) setPhases(phasesRes.data)
            if (summaryRes.success && summaryRes.data) setSummary(summaryRes.data)
        } finally {
            setLoading(false)
        }
    }, [projectId])

    useEffect(() => {
        void fetchAll()
    }, [fetchAll])

    const refreshSummary = useCallback(async (): Promise<void> => {
        const res = await validationService.getSummary(projectId)
        if (res.success && res.data) setSummary(res.data)
    }, [projectId])

    // ── Reordenamiento ─────────────────────────────────────────────────────────

    const handleDragEnd = useCallback(
        async (event: DragEndEvent): Promise<void> => {
            const { active, over } = event
            if (!over || active.id === over.id) return

            const oldIndex = phases.findIndex((p) => p.id === active.id)
            const newIndex = phases.findIndex((p) => p.id === over.id)
            if (oldIndex === -1 || newIndex === -1) return

            const reordered = arrayMove(phases, oldIndex, newIndex)
            setPhases(reordered)

            const res = await validationService.reorderPhases(
                projectId,
                reordered.map((p) => p.id)
            )
            if (!res.success) setPhases(phases)
        },
        [phases, projectId]
    )

    const moveTo = useCallback(
        async (phaseId: string, delta: -1 | 1): Promise<void> => {
            const idx = phases.findIndex((p) => p.id === phaseId)
            if (idx === -1) return
            const target = idx + delta
            if (target < 0 || target >= phases.length) return
            const previous = phases
            const reordered = arrayMove(phases, idx, target)
            setPhases(reordered)
            const res = await validationService.reorderPhases(
                projectId,
                reordered.map((p) => p.id)
            )
            if (!res.success) {
                setPhases(previous)
                setError('Failed to reorder phases. Please try again.')
            }
        },
        [phases, projectId]
    )

    const handleMoveUp = useCallback((phaseId: string) => moveTo(phaseId, -1), [moveTo])
    const handleMoveDown = useCallback((phaseId: string) => moveTo(phaseId, 1), [moveTo])

    // ── CRUD de fases ─────────────────────────────────────────────────────────

    const handleDeletePhase = useCallback(
        async (phaseId: string): Promise<void> => {
            const res = await validationService.deletePhase(phaseId)
            if (res.success) {
                setPhases((prev) => prev.filter((p) => p.id !== phaseId))
                void refreshSummary()
            } else {
                setError('Failed to delete phase. Please try again.')
            }
        },
        [refreshSummary]
    )

    const handleRenamePhase = useCallback(
        async (phaseId: string, name: string): Promise<void> => {
            const res = await validationService.updatePhase(phaseId, { name })
            if (res.success && res.data) {
                setPhases((prev) =>
                    prev.map((p) => (p.id === phaseId ? { ...p, name: res.data!.name } : p))
                )
            }
        },
        []
    )

    const handleItemsChange = useCallback(
        async (_phaseId: string): Promise<void> => {
            const [phasesRes] = await Promise.all([
                validationService.getPhases(projectId),
                refreshSummary(),
            ])
            if (phasesRes.success && phasesRes.data) setPhases(phasesRes.data)
        },
        [projectId, refreshSummary]
    )

    // ── Crear fase ────────────────────────────────────────────────────────────

    const commitNewPhase = useCallback(async (): Promise<void> => {
        if (isSubmittingPhaseRef.current) return
        const trimmed = newPhaseName.trim()
        if (!trimmed) {
            setAddingPhase(false)
            setNewPhaseName('')
            return
        }
        isSubmittingPhaseRef.current = true
        try {
            const res = await validationService.createPhase(projectId, trimmed)
            if (res.success && res.data) {
                setPhases((prev) => [...prev, { ...res.data!, total: 0, ok: 0 }])
            }
        } finally {
            isSubmittingPhaseRef.current = false
            setNewPhaseName('')
            setAddingPhase(false)
        }
    }, [newPhaseName, projectId])

    return {
        phases,
        summary,
        loading,
        error,
        setError,
        addingPhase,
        setAddingPhase,
        newPhaseName,
        setNewPhaseName,
        fetchAll,
        handleDragEnd,
        handleMoveUp,
        handleMoveDown,
        handleDeletePhase,
        handleRenamePhase,
        handleItemsChange,
        commitNewPhase,
    }
}
