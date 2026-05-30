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
    currentLogin,
    isConfigured,
}: AIConfigModalProps): React.JSX.Element | null {
    const { t } = useTranslation()
    const { setBulkConfigured } = useAIStore()

    /** Valor del campo de API key. */
    const [apiKeyInput, setApiKeyInput] = useState('')
    /** Controla si la clave se muestra en texto plano. */
    const [showKey, setShowKey] = useState(false)
    /** Indica si el guardado está en curso. */
    const [isSaving, setIsSaving] = useState(false)
    /** Mensaje de error de operación. */
    const [errorMsg, setErrorMsg] = useState<string | null>(null)

    // Limpiar estado al abrir/cerrar
    useEffect(() => {
        if (!isOpen) {
            setApiKeyInput('')
            setShowKey(false)
            setErrorMsg(null)
        }
    }, [isOpen])

    if (!isOpen) return null

    /** Guarda la clave cifrada y actualiza el store. */
    async function handleSave() {
        if (!apiKeyInput.trim()) return
        setIsSaving(true)
        setErrorMsg(null)
        const ok = await aiService.saveAIKey(providerId, apiKeyInput.trim(), currentLogin)
        if (ok) {
            const keysMap = await aiService.loadAllAIKeys(currentLogin)
            setBulkConfigured(keysMap)
            onSaved()
        } else {
            setErrorMsg('No se pudo guardar la clave.')
        }
        setIsSaving(false)
    }

    /** Elimina la clave guardada del proveedor. */
    async function handleDelete() {
        setIsSaving(true)
        setErrorMsg(null)
        const ok = await aiService.deleteAIKey(providerId, currentLogin)
        if (ok) {
            const keysMap = await aiService.loadAllAIKeys(currentLogin)
            setBulkConfigured(keysMap)
            onSaved()
        } else {
            setErrorMsg('No se pudo eliminar la clave.')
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
                            onChange={(e) => { setApiKeyInput(e.target.value) }}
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
                {errorMsg && (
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
