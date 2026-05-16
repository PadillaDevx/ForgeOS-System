/**
 * ValidationTab.tsx
 *
 * Pestaña de validación en la vista de detalle del proyecto. Orquesta los
 * hooks de fases e importación, y compone los subcomponentes visuales (barra
 * de herramientas, lista DnD, input inline para añadir fase y modales).
 *
 * Toda comunicación IPC se delega a los servicios.
 */

import React, { useCallback, useState } from 'react'
import { ShieldCheck, Plus } from 'lucide-react'
import type { Project } from '../../../types/project.types'
import { ValidationSummaryHeader } from '../../../components/validation/ValidationSummaryHeader'
import { ImportPreviewModal } from '../../../components/validation/ImportPreviewModal'
import { TemplatesModal } from '../../../components/validation/TemplatesModal'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import * as validationService from '../../../services/validation.service'
import { useValidationPhases } from './useValidationPhases'
import { useValidationImport } from './useValidationImport'
import { ValidationToolbar } from './ValidationToolbar'
import { ValidationPhaseList } from './ValidationPhaseList'
import { AddPhaseInline } from './AddPhaseInline'
import { ValidationErrorBanner } from './ValidationErrorBanner'

interface ValidationTabProps {
    /** Proyecto actual. */
    project: Project
}

/**
 * Renderiza la interfaz completa del flujo de validación del proyecto.
 */
export function ValidationTab({ project }: ValidationTabProps): React.JSX.Element {
    const {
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
    } = useValidationPhases(project.id)

    const {
        fileInputRef,
        parsedImport,
        importLoading,
        setParsedImport,
        handleFileChange,
        handleImportConfirm,
    } = useValidationImport(
        project.id,
        useCallback((msg: string) => setError(msg), [setError]),
        useCallback(() => {
            void fetchAll()
        }, [fetchAll])
    )

    // ── Plantillas ────────────────────────────────────────────────────────────

    const [showTemplatesModal, setShowTemplatesModal] = useState(false)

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
        [project.id, fetchAll, setError]
    )

    const handleTemplateSave = useCallback(
        async (name: string, description?: string): Promise<void> => {
            const res = await validationService.templatesSaveFromProject(
                project.id,
                name,
                description
            )
            if (!res.success) setError(res.error ?? 'Failed to save template.')
        },
        [project.id, setError]
    )

    // ── Cargando ──────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex h-40 items-center justify-center p-6">
                <Spinner size="md" />
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-stack-md p-6">
            <ValidationErrorBanner error={error} onDismiss={() => setError(null)} />

            <ValidationSummaryHeader summary={summary} />

            <ValidationToolbar
                fileInputRef={fileInputRef}
                onAddPhase={() => setAddingPhase(true)}
                onFileChange={handleFileChange}
                onOpenTemplates={() => setShowTemplatesModal(true)}
            />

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

            {phases.length > 0 && (
                <ValidationPhaseList
                    phases={phases}
                    projectId={project.id}
                    onDragEnd={(e) => void handleDragEnd(e)}
                    onDelete={(id) => void handleDeletePhase(id)}
                    onMoveUp={(id) => void handleMoveUp(id)}
                    onMoveDown={(id) => void handleMoveDown(id)}
                    onRename={(id, name) => void handleRenamePhase(id, name)}
                    onItemsChange={(id) => void handleItemsChange(id)}
                />
            )}

            {addingPhase && (
                <AddPhaseInline
                    value={newPhaseName}
                    onChange={setNewPhaseName}
                    onCommit={() => void commitNewPhase()}
                    onCancel={() => {
                        setNewPhaseName('')
                        setAddingPhase(false)
                    }}
                />
            )}

            {parsedImport && (
                <ImportPreviewModal
                    parsedImport={parsedImport}
                    hasExistingPhases={phases.length > 0}
                    onConfirm={(mode) => void handleImportConfirm(mode)}
                    onCancel={() => setParsedImport(null)}
                    loading={importLoading}
                />
            )}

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
