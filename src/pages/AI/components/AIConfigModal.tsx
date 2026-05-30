/**
 * AIConfigModal.tsx
 *
 * Modal de configuración de API key para un proveedor de IA.
 * Permite ingresar una clave, probar la conexión, guardarla cifrada
 * y eliminarla. Usa el servicio ai.service.ts para todas las operaciones IPC.
 */

import React, { useState, useEffect } from 'react'
import * as aiService from '../../../services/ai.service'
import { useAIStore } from '../../../store/ai.store'
import { useTranslation } from '../../../hooks/useTranslation'

interface AIConfigModalProps {
    /** Identificador único del proveedor. */
    providerId: string
    /** Nombre visible del proveedor (para mostrar en el modal). */
    providerName: string
    /** Controla la visibilidad del modal. */
    isOpen: boolean
    /** Callback al cerrar el modal sin guardar. */
    onClose: () => void
    /** Callback ejecutado tras guardar o eliminar la clave exitosamente. */
    onSaved: () => void
    /** Login del usuario GitHub activo (para contexto de perfil). */
    currentLogin: string
    /** Indica si ya existe una API key guardada para este proveedor. */
    isConfigured: boolean
}

/**
 * AIConfigModal — modal de gestión de API key para un proveedor de IA.
 */
export function AIConfigModal({
    providerId,
    providerName,
    isOpen,
    onClose,
    onSaved,
    isConfigured,
}: AIConfigModalProps): React.JSX.Element | null {
    const { t } = useTranslation()
    const { setBulkConfigured } = useAIStore()

    /** Valor del campo de API key. */
    const [apiKeyInput, setApiKeyInput] = useState('')
    /** Controla si la clave se muestra en texto plano. */
    const [showKey, setShowKey] = useState(false)
    /** Indica si la prueba de conexión está en curso. */
    const [isTestLoading, setIsTestLoading] = useState(false)
    /** Resultado de la prueba de conexión. */
    const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)
    /** Indica si el guardado está en curso. */
    const [isSaving, setIsSaving] = useState(false)
    /** Mensaje de error de operación. */
    const [errorMsg, setErrorMsg] = useState<string | null>(null)

    // Limpiar estado al abrir/cerrar
    useEffect(() => {
        if (!isOpen) {
            setApiKeyInput('')
            setShowKey(false)
            setTestResult(null)
            setErrorMsg(null)
        }
    }, [isOpen])

    if (!isOpen) return null

    /** Prueba la clave ingresada sin guardarla. */
    async function handleTest() {
        if (!apiKeyInput.trim()) return
        setIsTestLoading(true)
        setTestResult(null)
        setErrorMsg(null)
        const res = await aiService.testAIConnection(providerId, apiKeyInput.trim())
        if (res.success && res.data === true) {
            setTestResult('success')
        } else {
            setTestResult('error')
            setErrorMsg(res.error ?? 'La clave no es válida o el proveedor rechazó la conexión.')
        }
        setIsTestLoading(false)
    }

    /** Guarda la clave cifrada y actualiza el store. */
    async function handleSave() {
        if (!apiKeyInput.trim()) return
        setIsSaving(true)
        setErrorMsg(null)
        const res = await aiService.saveAIKey(providerId, apiKeyInput.trim())
        if (res.success) {
            const keysRes = await aiService.loadAllAIKeys()
            if (keysRes.success && keysRes.data) setBulkConfigured(keysRes.data)
            onSaved()
        } else {
            setErrorMsg(res.error ?? 'No se pudo guardar la clave.')
        }
        setIsSaving(false)
    }

    /** Elimina la clave guardada del proveedor. */
    async function handleDelete() {
        setIsSaving(true)
        setErrorMsg(null)
        const res = await aiService.deleteAIKey(providerId)
        if (res.success) {
            const keysRes = await aiService.loadAllAIKeys()
            if (keysRes.success && keysRes.data) setBulkConfigured(keysRes.data)
            onSaved()
        } else {
            setErrorMsg(res.error ?? 'No se pudo eliminar la clave.')
        }
        setIsSaving(false)
    }

    return (
        /* Overlay */
        <div
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            aria-label={`Configurar ${providerName}`}
            onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
        >
            {/* Card */}
            <div className="tonal-surface rounded-xl p-6 w-full max-w-md mx-4 space-y-4">

                {/* Encabezado */}
                <div className="flex items-center justify-between">
                    <h2 className="text-title-md font-semibold text-on-surface">
                        {t('ai.configure')} {providerName}
                    </h2>
                    <button
                        type="button"
                        aria-label="Cerrar"
                        onClick={onClose}
                        className="rounded p-1 text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[20px]">close</span>
                    </button>
                </div>

                {/* Descripción */}
                <p className="text-body-sm text-on-surface-variant">
                    {isConfigured
                        ? 'Ya tienes una API key guardada. Puedes reemplazarla o eliminarla.'
                        : 'Introduce tu API key para conectar este proveedor.'}
                </p>

                {/* Campo de API key */}
                <div className="space-y-1">
                    <label
                        htmlFor="ai-api-key"
                        className="text-label-sm font-label-sm text-on-surface-variant"
                    >
                        {t('ai.configModal.apiKey')}
                    </label>
                    <div className="relative">
                        <input
                            id="ai-api-key"
                            type={showKey ? 'text' : 'password'}
                            value={apiKeyInput}
                            onChange={(e) => { setApiKeyInput(e.target.value); setTestResult(null) }}
                            placeholder={t('ai.configModal.apiKeyPlaceholder')}
                            className="w-full rounded-lg bg-surface-container px-3 py-2 pr-10 text-body-sm text-on-surface placeholder:text-on-surface-variant/40 border border-on-surface-variant/20 focus:outline-none focus:border-primary/60"
                        />
                        <button
                            type="button"
                            aria-label={showKey ? 'Ocultar clave' : 'Mostrar clave'}
                            onClick={() => setShowKey((v) => !v)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showKey ? 'visibility_off' : 'visibility'}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Resultado de prueba */}
                {testResult === 'success' && (
                    <p className="text-body-sm text-green-400 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span>
                        {t('ai.configModal.connectionSuccess')}
                    </p>
                )}
                {testResult === 'error' && (
                    <p className="text-body-sm text-error flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">error</span>
                        {errorMsg ?? t('ai.configModal.connectionFailed')}
                    </p>
                )}
                {errorMsg && testResult === null && (
                    <p className="text-body-sm text-error">{errorMsg}</p>
                )}

                {/* Acciones */}
                <div className="flex items-center justify-between gap-2 pt-1">
                    {/* Eliminar clave (solo si está configurado) */}
                    {isConfigured && (
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={handleDelete}
                            className="text-body-sm text-error hover:underline disabled:opacity-50 focus:outline-none"
                        >
                            {t('ai.configModal.delete')}
                        </button>
                    )}
                    {!isConfigured && <span />}

                    <div className="flex items-center gap-2">
                        {/* Probar conexión */}
                        <button
                            type="button"
                            disabled={!apiKeyInput.trim() || isTestLoading || isSaving}
                            onClick={handleTest}
                            className="rounded-lg px-3 py-1.5 text-body-sm border border-on-surface-variant/30 text-on-surface-variant hover:border-on-surface-variant/60 hover:text-on-surface disabled:opacity-50 transition-colors focus:outline-none"
                        >
                            {isTestLoading ? 'Probando…' : t('ai.configModal.testConnection')}
                        </button>

                        {/* Guardar */}
                        <button
                            type="button"
                            disabled={!apiKeyInput.trim() || isSaving}
                            onClick={handleSave}
                            className="rounded-lg bg-primary px-4 py-1.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 transition-opacity focus:outline-none"
                        >
                            {isSaving ? 'Guardando…' : t('ai.configModal.save')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
