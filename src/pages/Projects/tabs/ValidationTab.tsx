/**
 * @file ValidationTab.tsx
 * @description Validation tab for the project detail view. Renders a summary header,
 * a sortable list of phase cards, and controls to add phases or import JSON.
 */

import React, { useEffect, useState, useCallback } from 'react'
import {
    DndContext,
    closestCenter,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    verticalListSortingStrategy,
    arrayMove,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { ShieldCheck, Plus } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import type { ValidationPhaseWithProgress, ValidationSummary } from '../../../types/validation.types'
import { ValidationSummaryHeader } from '../../../components/validation/ValidationSummaryHeader'
import { PhaseCard } from '../../../components/validation/PhaseCard'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import * as ipc from '../../../services/ipc.bridge'

// ─── Default summary ──────────────────────────────────────────────────────────

const EMPTY_SUMMARY: ValidationSummary = {
    total: 0,
    ok: 0,
    broken: 0,
    partial: 0,
    unvalidated: 0,
    criticalPending: 0,
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ValidationTabProps {
    /** Current project. */
    project: Project
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * ValidationTab — renders the full validation workflow UI for a project,
 * including a summary header, draggable phase cards, and add/import controls.
 */
export function ValidationTab({ project }: ValidationTabProps): React.JSX.Element {
    const [phases, setPhases]     = useState<ValidationPhaseWithProgress[]>([])
    const [summary, setSummary]   = useState<ValidationSummary>(EMPTY_SUMMARY)
    const [loading, setLoading]   = useState(true)
    const [addingPhase, setAddingPhase] = useState(false)
    const [newPhaseName, setNewPhaseName] = useState('')
    const [error, setError]       = useState<string | null>(null)

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    // ── Data fetching ─────────────────────────────────────────────────────────

    const fetchAll = useCallback(async (): Promise<void> => {
        setLoading(true)
        try {
            const [phasesRes, summaryRes] = await Promise.all([
                ipc.validationGetPhases(project.id),
                ipc.validationGetSummary(project.id),
            ])
            if (phasesRes.success && phasesRes.data) setPhases(phasesRes.data)
            if (summaryRes.success && summaryRes.data) setSummary(summaryRes.data)
        } finally {
            setLoading(false)
        }
    }, [project.id])

    useEffect(() => {
        void fetchAll()
    }, [fetchAll])

    // ── Refresh summary after item changes ────────────────────────────────────

    const refreshSummary = useCallback(async (): Promise<void> => {
        const res = await ipc.validationGetSummary(project.id)
        if (res.success && res.data) setSummary(res.data)
    }, [project.id])

    // ── Drag & drop ───────────────────────────────────────────────────────────

    const handleDragEnd = useCallback(
        async (event: DragEndEvent): Promise<void> => {
            const { active, over } = event
            if (!over || active.id === over.id) return

            const oldIndex = phases.findIndex((p) => p.id === active.id)
            const newIndex = phases.findIndex((p) => p.id === over.id)
            if (oldIndex === -1 || newIndex === -1) return

            const reordered = arrayMove(phases, oldIndex, newIndex)
            setPhases(reordered) // optimistic update

            const res = await ipc.validationReorderPhases(
                project.id,
                reordered.map((p) => p.id)
            )
            if (!res.success) {
                // Revert on failure
                setPhases(phases)
            }
        },
        [phases, project.id]
    )

    // ── Move up / down (keyboard-friendly alternative) ────────────────────────

    const handleMoveUp = useCallback(
        async (phaseId: string): Promise<void> => {
            const idx = phases.findIndex((p) => p.id === phaseId)
            if (idx <= 0) return
            const previous = phases
            const reordered = arrayMove(phases, idx, idx - 1)
            setPhases(reordered)
            const res = await ipc.validationReorderPhases(project.id, reordered.map((p) => p.id))
            if (!res.success) {
                setPhases(previous)
                setError('Failed to reorder phases. Please try again.')
            }
        },
        [phases, project.id]
    )

    const handleMoveDown = useCallback(
        async (phaseId: string): Promise<void> => {
            const idx = phases.findIndex((p) => p.id === phaseId)
            if (idx === -1 || idx >= phases.length - 1) return
            const previous = phases
            const reordered = arrayMove(phases, idx, idx + 1)
            setPhases(reordered)
            const res = await ipc.validationReorderPhases(project.id, reordered.map((p) => p.id))
            if (!res.success) {
                setPhases(previous)
                setError('Failed to reorder phases. Please try again.')
            }
        },
        [phases, project.id]
    )

    // ── Phase CRUD ────────────────────────────────────────────────────────────

    const handleDeletePhase = useCallback(
        async (phaseId: string): Promise<void> => {
            const res = await ipc.validationDeletePhase(phaseId)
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
            const res = await ipc.validationUpdatePhase(phaseId, { name })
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
            // Refresh phases to get updated ok/total counts + refresh summary
            const [phasesRes] = await Promise.all([
                ipc.validationGetPhases(project.id),
                refreshSummary(),
            ])
            if (phasesRes.success && phasesRes.data) setPhases(phasesRes.data)
        },
        [project.id, refreshSummary]
    )

    // ── Add phase ─────────────────────────────────────────────────────────────

    const commitNewPhase = async (): Promise<void> => {
        const trimmed = newPhaseName.trim()
        if (!trimmed) {
            setAddingPhase(false)
            setNewPhaseName('')
            return
        }
        const res = await ipc.validationCreatePhase(project.id, trimmed)
        if (res.success && res.data) {
            setPhases((prev) => [
                ...prev,
                { ...res.data!, total: 0, ok: 0 },
            ])
        }
        setNewPhaseName('')
        setAddingPhase(false)
    }

    const handleNewPhaseKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') void commitNewPhase()
        if (e.key === 'Escape') {
            setNewPhaseName('')
            setAddingPhase(false)
        }
    }

    // ── Loading ───────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex h-40 items-center justify-center p-6">
                <Spinner size="md" />
            </div>
        )
    }

    // ── Render ────────────────────────────────────────────────────────────────

    const phaseIds = phases.map((p) => p.id)

    return (
        <div className="flex flex-col gap-4 p-6">
            {/* Error banner */}
            {error && (
                <div className="flex items-center justify-between rounded-md border border-red-800/50 bg-red-900/20 px-3 py-2 text-sm text-red-400">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        aria-label="Dismiss error"
                        className="ml-2 shrink-0 hover:text-red-300 focus:outline-none"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Summary header */}
            <ValidationSummaryHeader summary={summary} />

            {/* Toolbar */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => setAddingPhase(true)}
                    className="flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 focus:outline-none"
                >
                    <Plus size={13} />
                    Add Phase
                </button>
                <button
                    type="button"
                    disabled
                    title="Coming in Feature 6"
                    className="flex cursor-not-allowed items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-600 opacity-50"
                >
                    Import JSON
                </button>
                <button
                    type="button"
                    disabled
                    title="Coming soon"
                    className="flex cursor-not-allowed items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-600 opacity-50"
                >
                    Load Template
                </button>
            </div>

            {/* Empty state */}
            {phases.length === 0 && !addingPhase && (
                <EmptyState
                    icon={<ShieldCheck size={20} />}
                    title="No validation phases yet"
                    subtitle="Add a phase to start tracking validation checkpoints for this project."
                    action={
                        <button
                            type="button"
                            onClick={() => setAddingPhase(true)}
                            className="mt-2 flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700 focus:outline-none"
                        >
                            <Plus size={13} />
                            Add first phase
                        </button>
                    }
                />
            )}

            {/* Phase list with DnD */}
            {phases.length > 0 && (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e) => void handleDragEnd(e)}
                >
                    <SortableContext items={phaseIds} strategy={verticalListSortingStrategy}>
                        {phases.map((phase, idx) => (
                            <PhaseCard
                                key={phase.id}
                                phase={phase}
                                projectId={project.id}
                                isFirst={idx === 0}
                                isLast={idx === phases.length - 1}
                                onDelete={(id) => void handleDeletePhase(id)}
                                onMoveUp={(id) => void handleMoveUp(id)}
                                onMoveDown={(id) => void handleMoveDown(id)}
                                onRename={(id, name) => void handleRenamePhase(id, name)}
                                onItemsChange={(id) => void handleItemsChange(id)}
                            />
                        ))}
                    </SortableContext>
                </DndContext>
            )}

            {/* Inline add phase input */}
            {addingPhase && (
                <div className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2">
                    <input
                        autoFocus
                        type="text"
                        value={newPhaseName}
                        onChange={(e) => setNewPhaseName(e.target.value)}
                        onBlur={() => void commitNewPhase()}
                        onKeyDown={handleNewPhaseKeyDown}
                        placeholder="Phase name…"
                        className="w-full rounded bg-zinc-800 px-2 py-1.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:ring-1 focus:ring-zinc-500"
                    />
                </div>
            )}
        </div>
    )
}
