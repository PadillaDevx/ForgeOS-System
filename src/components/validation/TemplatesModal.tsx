/**
 * TemplatesModal.tsx
 *
 * Modal para gestionar plantillas de validación: listar, aplicar, eliminar
 * y guardar el proyecto actual como nueva plantilla.
 *
 * Delega todas las operaciones de plantillas a validationService.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react'
import { X, LayoutTemplate, Trash2, ChevronRight } from 'lucide-react'
import type { ValidationTemplate } from '../../types/validation.types'
import * as validationService from '../../services/validation.service'
import { Spinner } from '../ui/Spinner'
import { useTranslation } from '../../hooks/useTranslation'

// ─── Props ────────────────────────────────────────────────────────────────────

interface TemplatesModalProps {
  onApply: (templateId: string, mode: 'append' | 'replace') => Promise<void>
  onSave: (name: string, description?: string) => Promise<void>
  onClose: () => void
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * TemplatesModal — lista las plantillas guardadas y provee acciones de aplicar, eliminar y guardar.
 */
export function TemplatesModal({
  onApply,
  onSave,
  onClose,
}: TemplatesModalProps): React.JSX.Element {
  const { t } = useTranslation()
  const [templates, setTemplates]           = useState<ValidationTemplate[]>([])
  const [loading, setLoading]               = useState(true)
  const [error, setError]                   = useState<string | null>(null)
  const [deletingId, setDeletingId]         = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [applyingId, setApplyingId]         = useState<string | null>(null)
  const [applyModes, setApplyModes]         = useState<Record<string, 'append' | 'replace'>>({})
  const [showApplyModeFor, setShowApplyModeFor] = useState<string | null>(null)

  // Formulario de guardar como plantilla
  const [showSaveForm, setShowSaveForm]     = useState(false)
  const [saveName, setSaveName]             = useState('')
  const [saveDesc, setSaveDesc]             = useState('')
  const [saving, setSaving]                 = useState(false)
  const [saveSuccess, setSaveSuccess]       = useState(false)

  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Limpieza al desmontar ────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current)
    }
  }, [])

  // ── Obtener plantillas ───────────────────────────────────────────────────

  const fetchTemplates = useCallback(async () => {
    setLoading(true)
    const res = await validationService.templatesList()
    if (res.success && res.data) {
      setTemplates(res.data)
    } else {
      setError(res.error ?? 'Failed to load templates.')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void fetchTemplates()
  }, [fetchTemplates])

  // ── Eliminar ──────────────────────────────────────────────────────────────

  const handleDelete = useCallback(async (templateId: string) => {
    setDeletingId(templateId)
    const res = await validationService.templatesDelete(templateId)
    setDeletingId(null)
    setConfirmDeleteId(null)
    if (res.success) {
      setTemplates((prev) => prev.filter((tmpl) => tmpl.id !== templateId))
    } else {
      setError(res.error ?? 'Failed to delete template.')
    }
  }, [])

  // ── Aplicar ───────────────────────────────────────────────────────────────

  const handleApply = useCallback(async (templateId: string) => {
    const mode = applyModes[templateId] ?? 'append'
    setApplyingId(templateId)
    setShowApplyModeFor(null)
    try {
      await onApply(templateId, mode)
    } catch {
      setError('Failed to apply template.')
    } finally {
      setApplyingId(null)
    }
  }, [onApply, applyModes])

  // ── Guardar como plantilla ───────────────────────────────────────────────

  const handleSave = useCallback(async () => {
    if (!saveName.trim()) return
    setSaving(true)
    try {
      await onSave(saveName.trim(), saveDesc.trim() || undefined)
      setSaveSuccess(true)
      setSaveName('')
      setSaveDesc('')
      successTimeoutRef.current = setTimeout(() => {
        setSaveSuccess(false)
        setShowSaveForm(false)
        void fetchTemplates()
      }, 1500)
    } catch {
      setError('Failed to save template.')
    } finally {
      setSaving(false)
    }
  }, [saveName, saveDesc, onSave, fetchTemplates])

  // ── Renderizado ─────────────────────────────────────────────────────────────

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="flex w-full max-w-lg flex-col rounded-lg border border-zinc-700 bg-zinc-900 shadow-2xl">
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-zinc-700 px-4 py-3">
          <div className="flex items-center gap-2">
            <LayoutTemplate size={16} className="text-zinc-400" />
            <h2 id="templates-modal-title" className="text-sm font-semibold text-zinc-200">
              {t('validation.templates')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates modal"
            className="rounded p-1 text-zinc-500 hover:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          >
            <X size={14} />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="flex-1 overflow-y-auto px-4 py-4" style={{ maxHeight: '60vh' }}>
          {/* Banner de error */}
          {error && (
            <div className="mb-3 flex items-center justify-between rounded-md border border-red-800/50 bg-red-900/20 px-3 py-2 text-xs text-red-400">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="ml-2 shrink-0 hover:text-red-300 focus:outline-none"
              >
                <X size={12} />
              </button>
            </div>
          )}

          {/* Cargando */}
          {loading ? (
            <div className="flex h-20 items-center justify-center">
              <Spinner size="sm" />
            </div>
          ) : templates.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <LayoutTemplate size={28} className="text-zinc-600" />
              <p className="text-sm font-medium text-zinc-400">{t('validation.noTemplates')}</p>
              <p className="text-xs text-zinc-600">
                {t('validation.noTemplatesHint')}
              </p>
            </div>
          ) : (
            /* Lista de plantillas */
            <ul className="flex flex-col gap-2">
              {templates.map((template) => {
                const templateApplyMode = applyModes[template.id] ?? 'append'
                return (
                  <li
                    key={template.id}
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-200">{template.name}</p>
                        {template.description && (
                          <p className="mt-0.5 truncate text-xs text-zinc-500">
                            {template.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {/* Eliminar con confirmación inline */}
                        {confirmDeleteId === template.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(template.id)}
                              disabled={deletingId === template.id}
                              className="rounded bg-red-700 px-2 py-0.5 text-xs text-white hover:bg-red-600 focus:outline-none disabled:opacity-50"
                            >
                              {deletingId === template.id ? '…' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded bg-zinc-700 px-2 py-0.5 text-xs text-zinc-300 hover:bg-zinc-600 focus:outline-none"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(template.id)}
                            aria-label={`${t('validation.deleteTemplate')} ${template.name}`}
                            className="rounded p-1 text-zinc-600 opacity-0 hover:text-red-400 focus:opacity-100 focus:outline-none [li:hover_&]:opacity-100"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}

                        {/* Aplicar */}
                        <button
                          type="button"
                          onClick={() =>
                            setShowApplyModeFor(
                              showApplyModeFor === template.id ? null : template.id
                            )
                          }
                          disabled={applyingId === template.id}
                          className="flex items-center gap-1 rounded bg-zinc-700 px-2 py-0.5 text-xs text-zinc-200 hover:bg-zinc-600 focus:outline-none disabled:opacity-50"
                        >
                          {applyingId === template.id ? (
                            'Applying…'
                          ) : (
                            <>
                              {t('validation.applyTemplate')}
                              <ChevronRight size={11} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Selector de modo de aplicación inline */}
                    {showApplyModeFor === template.id && (
                      <div className="mt-2 rounded-md border border-zinc-600 bg-zinc-900 p-2">
                        <p className="mb-1.5 text-xs text-zinc-500">Import mode</p>
                        <div className="flex gap-2">
                          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-300">
                            <input
                              type="radio"
                              name={`apply-mode-${template.id}`}
                              value="append"
                              checked={templateApplyMode === 'append'}
                              onChange={() =>
                                setApplyModes((prev) => ({ ...prev, [template.id]: 'append' }))
                              }
                              className="accent-blue-500"
                            />
                            {t('validation.appendMode')}
                          </label>
                          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-300">
                            <input
                              type="radio"
                              name={`apply-mode-${template.id}`}
                              value="replace"
                              checked={templateApplyMode === 'replace'}
                              onChange={() =>
                                setApplyModes((prev) => ({ ...prev, [template.id]: 'replace' }))
                              }
                              className="accent-blue-500"
                            />
                            {t('validation.replaceMode')}
                          </label>
                          <button
                            type="button"
                            onClick={() => void handleApply(template.id)}
                            className="ml-auto rounded bg-blue-600 px-2 py-0.5 text-xs text-white hover:bg-blue-500 focus:outline-none"
                          >
                            Confirm
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Guardar actual como plantilla */}
        <div className="border-t border-zinc-700 px-4 py-3">
          {showSaveForm ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-zinc-400">{t('validation.saveAsTemplate')}</p>
              <input
                autoFocus
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSave()
                  if (e.key === 'Escape') setShowSaveForm(false)
                }}
                placeholder={t('validation.templateNamePlaceholder')}
                maxLength={100}
                className="rounded bg-zinc-800 px-2 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none ring-1 ring-zinc-600 focus:ring-zinc-400"
              />
              <input
                type="text"
                value={saveDesc}
                onChange={(e) => setSaveDesc(e.target.value)}
                placeholder={t('validation.templateDescriptionPlaceholder')}
                maxLength={200}
                className="rounded bg-zinc-800 px-2 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none ring-1 ring-zinc-600 focus:ring-zinc-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSaveForm(false)}
                  className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-700 focus:outline-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={!saveName.trim() || saving}
                  className="rounded bg-zinc-700 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-600 focus:outline-none disabled:opacity-50"
                >
                  {saving ? 'Saving…' : saveSuccess ? t('validation.templateSaved') : 'Save'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowSaveForm(true)}
              className="flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700 focus:outline-none"
            >
              {t('validation.saveAsTemplate')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
