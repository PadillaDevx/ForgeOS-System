/**
 * useTemplates.ts
 *
 * Hook que gestiona el ciclo de vida de las plantillas de validación dentro
 * del modal: listar, aplicar (con modo append/replace) y eliminar.
 */

import { useCallback, useEffect, useState } from 'react'
import type { ValidationTemplate } from '../../types/validation.types'
import * as validationService from '../../services/validation.service'

type ApplyMode = 'append' | 'replace'

/**
 * Encapsula estado y handlers para gestionar plantillas guardadas.
 */
export function useTemplates(
    onApply: (templateId: string, mode: ApplyMode) => Promise<void>
) {
    const [templates, setTemplates] = useState<ValidationTemplate[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [applyingId, setApplyingId] = useState<string | null>(null)
    const [applyModes, setApplyModes] = useState<Record<string, ApplyMode>>({})

    const fetchTemplates = useCallback(async (): Promise<void> => {
        setLoading(true)
        const res = await validationService.templatesList()
        if (res.success && res.data) setTemplates(res.data)
        else setError(res.error ?? 'Failed to load templates.')
        setLoading(false)
    }, [])

    useEffect(() => {
        void fetchTemplates()
    }, [fetchTemplates])

    const handleDelete = useCallback(async (templateId: string): Promise<void> => {
        setDeletingId(templateId)
        const res = await validationService.templatesDelete(templateId)
        setDeletingId(null)
        if (res.success) {
            setTemplates((prev) => prev.filter((tmpl) => tmpl.id !== templateId))
        } else {
            setError(res.error ?? 'Failed to delete template.')
        }
    }, [])

    const handleApply = useCallback(
        async (templateId: string): Promise<void> => {
            const mode = applyModes[templateId] ?? 'append'
            setApplyingId(templateId)
            try {
                await onApply(templateId, mode)
            } catch {
                setError('Failed to apply template.')
            } finally {
                setApplyingId(null)
            }
        },
        [applyModes, onApply]
    )

    const setApplyMode = useCallback((templateId: string, mode: ApplyMode): void => {
        setApplyModes((prev) => ({ ...prev, [templateId]: mode }))
    }, [])

    return {
        templates,
        loading,
        error,
        setError,
        deletingId,
        applyingId,
        applyModes,
        setApplyMode,
        handleDelete,
        handleApply,
        fetchTemplates,
    }
}
