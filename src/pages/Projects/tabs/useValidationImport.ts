/**
 * useValidationImport.ts
 *
 * Hook que gestiona el flujo de importación de fases de validación desde un
 * archivo JSON: selección del archivo, parseo previo, vista previa y
 * confirmación final contra validationService.
 */

import { useCallback, useRef, useState } from 'react'
import type { ParsedImport } from '../../../types/validation.types'
import {
    parseValidationJson,
    ValidationImportError,
} from '../../../services/validation-import.service'
import * as validationService from '../../../services/validation.service'

// ─── API expuesta por el hook ─────────────────────────────────────────────────

export interface UseValidationImportResult {
    fileInputRef: React.RefObject<HTMLInputElement>
    parsedImport: ParsedImport | null
    importLoading: boolean
    setParsedImport: (p: ParsedImport | null) => void
    handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    handleImportConfirm: (mode: 'append' | 'replace') => Promise<void>
}

/**
 * Encapsula el estado y los handlers del flujo de importación JSON de fases.
 *
 * @param projectId      ID del proyecto destino.
 * @param onError        Callback para reportar errores de parseo o import.
 * @param onImportDone   Callback invocado tras una importación exitosa
 *                       (útil para recargar las fases del padre).
 */
export function useValidationImport(
    projectId: string,
    onError: (msg: string) => void,
    onImportDone: () => void
): UseValidationImportResult {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [parsedImport, setParsedImport] = useState<ParsedImport | null>(null)
    const [importLoading, setImportLoading] = useState(false)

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
                    const msg =
                        err instanceof ValidationImportError ? err.message : 'Invalid JSON file'
                    onError(msg)
                } finally {
                    // Reiniciar input para que el mismo archivo pueda seleccionarse otra vez
                    if (fileInputRef.current) fileInputRef.current.value = ''
                }
            }
            reader.readAsText(file)
        },
        [onError]
    )

    const handleImportConfirm = useCallback(
        async (mode: 'append' | 'replace'): Promise<void> => {
            if (!parsedImport) return
            setImportLoading(true)
            const res = await validationService.importJson({
                projectId,
                phases: parsedImport.phases,
                mode,
            })
            setImportLoading(false)
            setParsedImport(null)
            if (res.success) onImportDone()
            else onError(res.error ?? 'Import failed. Please try again.')
        },
        [parsedImport, projectId, onError, onImportDone]
    )

    return {
        fileInputRef,
        parsedImport,
        importLoading,
        setParsedImport,
        handleFileChange,
        handleImportConfirm,
    }
}
