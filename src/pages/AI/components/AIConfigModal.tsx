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
    /** Si true, muestra el campo de presupuesto mensual en USD. */
    requiresBudget?: boolean
    /** Presupuesto mensual actualmente configurado (en USD). */
    currentBudgetUsd?: number
    /** Tipo de proveedor — los 'inferred' no requieren API key. */
    providerType?: 'inferred' | 'real'
    /** URL del dashboard oficial del proveedor. */
    officialDashboardUrl?: string
    /**
     * URL donde obtener la clave para este proveedor.
     * Si se proporciona, se muestra un aviso bajo el input indicando dónde encontrarla.
     * Útil para MiniMax (Subscription Key) vs. la página estándar de API Keys.
     */
    keySourceUrl?: string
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
    requiresBudget,
    currentBudgetUsd,
    providerType,
    officialDashboardUrl,
    keySourceUrl,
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
    /** Valor del campo de presupuesto mensual en USD. */
    const [budgetInput, setBudgetInput] = useState<string>('')

    // Limpiar estado al abrir/cerrar
    useEffect(() => {
        if (!isOpen) {
            setApiKeyInput('')
            setShowKey(false)
            setErrorMsg(null)
        }
        setBudgetInput(currentBudgetUsd !== undefined ? String(currentBudgetUsd) : '')
    }, [isOpen, currentBudgetUsd])

    if (!isOpen) return null

    /** Guarda la clave cifrada (y el presupuesto si aplica) y actualiza el store. */
    async function handleSave() {
        if (!apiKeyInput.trim()) return
        setIsSaving(true)
        setErrorMsg(null)

        // Guardar API key
        const ok = await aiService.saveAIKey(providerId, apiKeyInput.trim(), currentLogin)

        // Guardar presupuesto si aplica
        if (ok && requiresBudget) {
            const budget = parseFloat(budgetInput)
            if (!isNaN(budget) && budget > 0) {
                await aiService.saveProviderConfig(providerId, { monthlyBudgetUsd: budget }, currentLogin)
            }
        }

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
                <>
                    {providerType === 'inferred' && (
                        <div className="flex items-start justify-between gap-2 text-body-sm text-primary/80 bg-primary/10 rounded-lg px-3 py-2">
                            <span className="flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-[16px]">tips_and_updates</span>
                                Agrega tu API key para usarla en el Chat PLAN.
                            </span>
                            {officialDashboardUrl && (
                                <a
                                    href={officialDashboardUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="shrink-0 inline-flex items-center gap-1 text-primary hover:underline"
                                >
                                    <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                                    Dashboard
                                </a>
                            )}
                        </div>
                    )}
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
                        {keySourceUrl && (
                            <p className="text-code-sm text-on-surface-variant/70 mt-1 flex items-center gap-1">
                                <span className="material-symbols-outlined text-[14px]">warning</span>
                                {t('ai.configModal.keySourceHint')}{' '}
                                <a
                                    href={keySourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline"
                                >
                                    {keySourceUrl}
                                </a>
                            </p>
                        )}
                    </div>

                    {/* Campo de presupuesto mensual (solo si requiresBudget) */}
                    {requiresBudget && (
                        <div className="space-y-1">
                            <label
                                htmlFor="ai-monthly-budget"
                                className="text-label-sm font-label-sm text-on-surface-variant"
                            >
                                {t('ai.configModal.monthlyBudget')}
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-body-sm">$</span>
                                <input
                                    id="ai-monthly-budget"
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={budgetInput}
                                    onChange={(e) => setBudgetInput(e.target.value)}
                                    placeholder={t('ai.configModal.monthlyBudgetPlaceholder')}
                                    className="w-full rounded-lg bg-surface-container px-3 py-2 pl-6 text-body-sm text-on-surface placeholder:text-on-surface-variant/40 border border-on-surface-variant/20 focus:outline-none focus:border-primary/60"
                                />
                            </div>
                            <p className="text-code-sm text-on-surface-variant/60">{t('ai.configModal.monthlyBudgetHint')}</p>
                        </div>
                    )}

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
                </>
            </div>
        </div>
    )
}
