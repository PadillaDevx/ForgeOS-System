/**
 * @file ImportPreviewModal.tsx
 * @description Modal that previews the structure of a parsed JSON import and lets
 * the user choose between appending to existing phases or replacing all of them.
 */

import React, { useState } from 'react'
import { X, FileJson } from 'lucide-react'
import type { ParsedImport } from '../../types/validation.types'
import { useTranslation } from '../../hooks/useTranslation'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ImportPreviewModalProps {
  parsedImport: ParsedImport
  hasExistingPhases: boolean
  onConfirm: (mode: 'append' | 'replace') => void
  onCancel: () => void
  /** True while the parent is processing the import */
  loading?: boolean
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Shows a summary of the parsed JSON import (phases + item counts) and
 * lets the user pick append vs replace before confirming.
 */
export function ImportPreviewModal({
  parsedImport,
  hasExistingPhases,
  onConfirm,
  onCancel,
  loading = false,
}: ImportPreviewModalProps): React.JSX.Element {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'append' | 'replace'>(
    hasExistingPhases ? 'append' : 'replace'
  )

  const totalItems = parsedImport.phases.reduce((acc, p) => acc + p.items.length, 0)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-zinc-700 bg-zinc-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-700 px-4 py-3">
          <div className="flex items-center gap-2">
            <FileJson size={16} className="text-zinc-400" />
            <h2 id="import-modal-title" className="text-sm font-semibold text-zinc-200">
              {t('validation.importPreview')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel import"
            className="rounded p-1 text-zinc-500 hover:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          >
            <X size={14} />
          </button>
        </div>

        {/* Summary */}
        <div className="px-4 pt-4">
          {parsedImport.projectName && (
            <p className="mb-2 text-xs text-zinc-500">
              From:{' '}
              <span className="font-medium text-zinc-300">{parsedImport.projectName}</span>
            </p>
          )}
          <p className="text-sm text-zinc-300">
            <span className="font-semibold text-white">{parsedImport.phases.length}</span>{' '}
            {parsedImport.phases.length === 1 ? 'phase' : 'phases'},{' '}
            <span className="font-semibold text-white">{totalItems}</span>{' '}
            {totalItems === 1 ? 'item' : 'items'} total
          </p>

          {/* Phase list */}
          <ul className="mt-3 max-h-40 overflow-y-auto rounded-md border border-zinc-700 bg-zinc-800 divide-y divide-zinc-700">
            {parsedImport.phases.map((phase, idx) => (
              <li key={idx} className="flex items-center justify-between px-3 py-1.5 text-xs">
                <span className="truncate text-zinc-300">{phase.name}</span>
                <span className="ml-2 shrink-0 text-zinc-500">
                  {phase.items.length} {phase.items.length === 1 ? 'item' : 'items'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Mode selector (only shown when there are existing phases) */}
        {hasExistingPhases && (
          <div className="px-4 pt-4">
            <p className="mb-2 text-xs font-medium text-zinc-400">Import mode</p>
            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:border-zinc-500">
                <input
                  type="radio"
                  name="import-mode"
                  value="append"
                  checked={mode === 'append'}
                  onChange={() => setMode('append')}
                  className="accent-blue-500"
                />
                {t('validation.importAppend')}
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:border-zinc-500">
                <input
                  type="radio"
                  name="import-mode"
                  value="replace"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="accent-blue-500"
                />
                {t('validation.importReplace')}
              </label>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 px-4 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700 focus:outline-none disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(mode)}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 focus:outline-none disabled:opacity-50"
          >
            {loading ? 'Importing…' : t('validation.importConfirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
