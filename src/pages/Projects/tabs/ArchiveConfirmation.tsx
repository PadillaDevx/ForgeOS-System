/**
 * ArchiveConfirmation.tsx
 *
 * Sección de "zona peligrosa" para archivar un proyecto.
 * Gestiona internamente el estado de confirmación, la llamada al servicio de archivado
 * y la comunicación del resultado al componente padre.
 * Utilizada por GeneralTab.tsx.
 */

import React, { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { useTranslation } from '../../../hooks/useTranslation'
import * as projectsService from '../../../services/projects.service'
import type { Project } from '../../../types/project.types'

export interface ArchiveConfirmationProps {
    /** ID del proyecto a archivar. */
    projectId: string
    /** Invocado con el proyecto actualizado cuando el archivado fue exitoso. */
    onSuccess: (updated: Project) => void
}

/**
 * Sección de archivado inline con confirmación y manejo de errores propio.
 */
export function ArchiveConfirmation({ projectId, onSuccess }: ArchiveConfirmationProps): React.JSX.Element {
    const { t } = useTranslation()
    const [showConfirm, setShowConfirm] = useState(false)
    const [archiving, setArchiving] = useState(false)
    const [archiveError, setArchiveError] = useState<string | null>(null)

    const handleArchive = async (): Promise<void> => {
        setArchiving(true)
        setArchiveError(null)
        try {
            const result = await projectsService.archiveProject(projectId)
            if (result.success && result.data) {
                onSuccess(result.data)
                setShowConfirm(false)
            } else {
                setArchiveError(t('projects.errorUpdate'))
            }
        } catch {
            setArchiveError(t('projects.errorUpdate'))
        } finally {
            setArchiving(false)
        }
    }

    return (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
            <p className="mb-3 font-sans text-xs font-semibold text-red-300">
                {t('projects.archiveSection')}
            </p>
            {archiveError && (
                <p role="alert" className="mb-3 font-sans text-xs text-red-400">
                    {archiveError}
                </p>
            )}
            {showConfirm ? (
                <div className="flex flex-wrap items-center gap-3">
                    <p className="flex-1 text-code-sm font-code-sm text-on-surface-variant">
                        {t('projects.archiveConfirm')}
                    </p>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => { setShowConfirm(false); setArchiveError(null) }}
                        disabled={archiving}
                    >
                        {t('projects.archiveCancel')}
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => void handleArchive()}
                        disabled={archiving}
                        loading={archiving}
                    >
                        {t('projects.archiveDo')}
                    </Button>
                </div>
            ) : (
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowConfirm(true)}
                    className="border-red-500/30 text-red-400 hover:border-red-400/50 hover:text-red-300"
                >
                    {t('projects.archive')}
                </Button>
            )}
        </div>
    )
}
