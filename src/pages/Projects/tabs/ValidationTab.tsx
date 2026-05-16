/**
 * ValidationTab.tsx
 *
 * Pestaña de validación en la vista de detalle del proyecto.
 * Renderiza el encabezado de resumen, la lista ordenable de tarjetas de fase
 * y los controles para añadir fases o importar desde JSON.
 *
 * Delega todas las llamadas IPC a validationService.
 */

import React, { useEffect, useState, useCallback, useRef } from 'react'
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
import { ShieldCheck, Plus, FileJson, LayoutTemplate } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import type { ValidationPhaseWithProgress, ValidationSummary, ParsedImport } from '../../../types/validation.types'
import { ValidationSummaryHeader } from '../../../components/validation/ValidationSummaryHeader'
import { PhaseCard } from '../../../components/validation/PhaseCard'
import { ImportPreviewModal } from '../../../components/validation/ImportPreviewModal'
import { TemplatesModal } from '../../../components/validation/TemplatesModal'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { parseValidationJson, ValidationImportError } from '../../../services/validation-import.service'
import * as validationService from '../../../services/validation.service'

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
    /** Proyecto actual. */
    project: Project
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * ValidationTab — renderiza la interfaz completa del flujo de validación del proyecto,
 * incluyendo encabezado de resumen, tarjetas de fase arrastrables y controles de añadir/importar.
 */
export function ValidationTab({ project }: ValidationTabProps): React.JSX.Element {
    const [phases, setPhases] = useState<ValidationPhaseWithProgress[]>([])
    const [summary, setSummary] = useState<ValidationSummary>(EMPTY_SUMMARY)
    const [loading, setLoading] = useState(true)
    const [addingPhase, setAddingPhase] = useState(false)
    const [newPhaseName, setNewPhaseName] = useState('')
    const [error, setError] = useState<string | null>(null)

    // Import JSON state
    const fileInputRef = useRef<HTMLInputElement>(null)
    const isSubmittingPhaseRef = useRef(false)
    const [parsedImport, setParsedImport] = useState<ParsedImport | null>(null)
    const [importLoading, setImportLoading] = useState(false)

    // Templates modal state
    const [showTemplatesModal, setShowTemplatesModal] = useState(false)

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    // ── Carga de datos ──────────────────────────────────────────────────────────

    const fetchAll = useCallback(async (): Promise<void> => {
        setLoading(true)
        try {
            const [phasesRes, summaryRes] = await Promise.all([
                validationService.getPhases(project.id),
                validationService.getSummary(project.id),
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

    // ── Refrescar resumen tras cambios de ítems ──────────────────────────────────

    const refreshSummary = useCallback(async (): Promise<void> => {
        const res = await validationService.getSummary(project.id)
        if (res.success && res.data) setSummary(res.data)
    }, [project.id])

    // ── Arrastrar y soltar ────────────────────────────────────────────────────────

    const handleDragEnd = useCallback(
        async (event: DragEndEvent): Promise<void> => {
            const { active, over } = event
            if (!over || active.id === over.id) return

            const oldIndex = phases.findIndex((p) => p.id === active.id)
            const newIndex = phases.findIndex((p) => p.id === over.id)
            if (oldIndex === -1 || newIndex === -1) return

            const reordered = arrayMove(phases, oldIndex, newIndex)
            setPhases(reordered) // optimistic update

            const res = await validationService.reorderPhases(
                project.id,
                reordered.map((p) => p.id)
            )
            if (!res.success) {
                // Revertir al fallar
                setPhases(phases)
            }
        },
        [phases, project.id]
    )

    // ── Mover arriba / abajo (alternativa con teclado) ─────────────────────────────

    const handleMoveUp = useCallback(
        async (phaseId: string): Promise<void> => {
            const idx = phases.findIndex((p) => p.id === phaseId)
            if (idx <= 0) return
            const previous = phases
            const reordered = arrayMove(phases, idx, idx - 1)
            setPhases(reordered)
            const res = await validationService.reorderPhases(project.id, reordered.map((p) => p.id))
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
            const res = await validationService.reorderPhases(project.id, reordered.map((p) => p.id))
            if (!res.success) {
                setPhases(previous)
                setError('Failed to reorder phases. Please try again.')
            }
        },
        [phases, project.id]
    )

    // ── CRUD de fases ─────────────────────────────────────────────────────────────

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
            // Refrescar fases para obtener conteos ok/total actualizados + refrescar resumen
            const [phasesRes] = await Promise.all([
                validationService.getPhases(project.id),
                refreshSummary(),
            ])
            if (phasesRes.success && phasesRes.data) setPhases(phasesRes.data)
        },
        [project.id, refreshSummary]
    )

    // ── Importar JSON ────────────────────────────────────────────────────────────

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>): void => {
            const file = e.target.files?.[0]
            if (!file) return
            const reader = new FileReader()
            reader.onload = (event) => {
                const text = event.target?.result
                if (typeof text !== 'string') return
                try {
                    const parsed = parseValidationJson(text)
                    setParsedImport(parsed)
                } catch (err) {
                    const msg = err instanceof ValidationImportError ? err.message : 'Invalid JSON file'
                    setError(msg)
                } finally {
                    // Reiniciar input para que el mismo archivo pueda seleccionarse de nuevo
                    if (fileInputRef.current) fileInputRef.current.value = ''
                }
            }
            reader.readAsText(file)
        },
        []
    )

    const handleImportConfirm = useCallback(
        async (mode: 'append' | 'replace'): Promise<void> => {
            if (!parsedImport) return
            setImportLoading(true)
            const res = await validationService.importJson({
                projectId: project.id,
                phases: parsedImport.phases,
                mode,
            })
            setImportLoading(false)
            setParsedImport(null)
            if (res.success) {
                void fetchAll()
            } else {
                setError(res.error ?? 'Import failed. Please try again.')
            }
        },
        [parsedImport, project.id, fetchAll]
    )

    // ── Plantillas ─────────────────────────────────────────────────────────────────

    const handleTemplateApply = useCallback(
        async (templateId: string, mode: 'append' | 'replace'): Promise<void> => {
            const res = await validationService.templatesApply(project.id, templateId, mode)
            if (res.success) {
                setShowTemplatesModal(false)
                void fetchAll()
            } else {
                setError(res.error ?? 'Failed to apply template.')
            }
        },
        [project.id, fetchAll]
    )

    const handleTemplateSave = useCallback(
        async (name: string, description?: string): Promise<void> => {
            const res = await validationService.templatesSaveFromProject(project.id, name, description)
            if (!res.success) {
                setError(res.error ?? 'Failed to save template.')
            }
        },
        [project.id]
    )

    // ── Añadir fase ─────────────────────────────────────────────────────────────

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
            const res = await validationService.createPhase(project.id, trimmed)
            if (res.success && res.data) {
                setPhases((prev) => [
                    ...prev,
                    { ...res.data!, total: 0, ok: 0 },
                ])
            }
        } finally {
            isSubmittingPhaseRef.current = false
            setNewPhaseName('')
            setAddingPhase(false)
        }
    }, [newPhaseName, project.id])

    const handleNewPhaseKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') void commitNewPhase()
        if (e.key === 'Escape') {
            setNewPhaseName('')
            setAddingPhase(false)
        }
    }

    // ── Cargando ──────────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex h-40 items-center justify-center p-6">
                <Spinner size="md" />
            </div>
        )
    }

    // ── Renderizado ──────────────────────────────────────────────────────────────

    const phaseIds = phases.map((p) => p.id)

    return (
        <div className="flex flex-col gap-stack-md p-6">
            {/* Banner de error */}
            {error && (
                <div className="flex items-center justify-between rounded-xl border border-error/30 bg-error/10 px-4 py-3">
                    <span className="text-body-md text-error flex-1">{error}</span>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        aria-label="Dismiss error"
                        className="material-symbols-outlined text-error hover:text-on-surface transition-colors ml-2 shrink-0 focus:outline-none"
                    >
                        close
                    </button>
                </div>
            )}

            {/* Encabezado de resumen */}
            <ValidationSummaryHeader summary={summary} />

            {/* Barra de herramientas */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => setAddingPhase(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-secondary-container px-3 py-1.5 text-label-caps font-label-caps text-on-secondary-container transition-colors hover:bg-secondary-container/80 focus:outline-none"
                >
                    <Plus size={13} />
                    Add Phase
                </button>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileChange}
                    className="sr-only"
                    aria-hidden="true"
                    tabIndex={-1}
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-lg border border-outline-variant/20 px-3 py-1.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:text-primary hover:border-primary focus:outline-none"
                >
                    <FileJson size={13} />
                    Import JSON
                </button>

                <button
                    type="button"
                    onClick={() => setShowTemplatesModal(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-outline-variant/20 px-3 py-1.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:text-primary hover:border-primary focus:outline-none"
                >
                    <LayoutTemplate size={13} />
                    Load Template
                </button>
            </div>

            {/* Estado vacío */}
            {phases.length === 0 && !addingPhase && (
                <EmptyState
                    icon={<ShieldCheck size={20} />}
                    title="No validation phases yet"
                    subtitle="Add a phase to start tracking validation checkpoints for this project."
                    action={
                        <button
                            type="button"
                            onClick={() => setAddingPhase(true)}
                            className="mt-2 flex items-center gap-1.5 rounded-lg bg-secondary-container px-3 py-1.5 text-label-caps font-label-caps text-on-secondary-container hover:bg-secondary-container/80 focus:outline-none"
                        >
                            <Plus size={13} />
                            Add first phase
                        </button>
                    }
                />
            )}

            {/* Lista de fases con DnD */}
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

            {/* Input inline para añadir fase */}
            {addingPhase && (
                <div className="tonal-surface rounded-xl px-4 py-3">
                    <input
                        autoFocus
                        type="text"
                        value={newPhaseName}
                        onChange={(e) => setNewPhaseName(e.target.value)}
                        onBlur={() => void commitNewPhase()}
                        onKeyDown={handleNewPhaseKeyDown}
                        placeholder="Phase name…"
                        className="w-full rounded-lg bg-surface-container-high border-none px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant outline-none focus:ring-1 focus:ring-primary"
                    />
                </div>
            )}

            {/* Modal de vista previa de importación */}
            {parsedImport && (
                <ImportPreviewModal
                    parsedImport={parsedImport}
                    hasExistingPhases={phases.length > 0}
                    onConfirm={(mode) => void handleImportConfirm(mode)}
                    onCancel={() => setParsedImport(null)}
                    loading={importLoading}
                />
            )}

            {/* Modal de plantillas */}
            {showTemplatesModal && (
                <TemplatesModal
                    onApply={(templateId, mode) => handleTemplateApply(templateId, mode)}
                    onSave={(name, desc) => handleTemplateSave(name, desc)}
                    onClose={() => setShowTemplatesModal(false)}
                />
            )}
        </div>
    )
}
