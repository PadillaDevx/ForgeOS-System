/**
 * @file validation.ipc.ts
 * @description IPC handlers for the validation system: phases, items,
 * phase/item assignments, validation summary, and JSON import.
 */

import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { ValidationCriticality, ValidationStatus, ParsedImport } from '../../src/types/validation.types'
import {
  getPhasesWithProgress,
  getPhaseWithItems,
  createPhase,
  updatePhase,
  deletePhase,
  reorderPhases,
  createItem,
  addItemToPhase,
  updateItemStatus,
  updateItem,
  removeItemFromPhase,
  deleteItem,
  getValidationSummary,
} from '../db/queries/validation.queries'
import { getDb } from '../db/database'

/** Valid status values for runtime validation (mirrors ValidationStatus union). */
const VALID_STATUSES: ValidationStatus[] = ['pending', 'ok', 'broken', 'partial', 'unvalidated']

/** Valid criticality values for runtime validation (mirrors ValidationCriticality union). */
const VALID_CRITICALITIES: ValidationCriticality[] = ['critical', 'high', 'normal', 'low']

/**
 * Wraps an IPC handler function in try/catch, returning IpcResponse<T>.
 */
async function safeHandle<T>(fn: () => T | Promise<T>): Promise<IpcResponse<T>> {
  try {
    return { success: true, data: await fn() }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Registers all validation IPC handlers on the given ipcMain instance.
 */
export function registerValidationIpc(ipcMainInstance: typeof ipcMain): void {
  // ─── Phases ─────────────────────────────────────────────────────────────────

  ipcMainInstance.handle(IPC_CHANNELS.VALIDATION_GET_PHASES, (_, projectId: string) =>
    safeHandle(() => getPhasesWithProgress(projectId))
  )

  ipcMainInstance.handle(IPC_CHANNELS.VALIDATION_GET_PHASE_ITEMS, (_, phaseId: string) =>
    safeHandle(() => getPhaseWithItems(phaseId))
  )

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_CREATE_PHASE,
    (_, projectId: string, name: string, description?: string) =>
      safeHandle(() => {
        if (!name || name.trim() === '') throw new Error('Phase name cannot be empty')
        return createPhase(projectId, name, description)
      })
  )

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_UPDATE_PHASE,
    (_, id: string, patch: { name?: string; description?: string }) =>
      safeHandle(() => updatePhase(id, patch))
  )

  ipcMainInstance.handle(IPC_CHANNELS.VALIDATION_DELETE_PHASE, (_, id: string) =>
    safeHandle(() => deletePhase(id))
  )

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_REORDER_PHASES,
    (_, projectId: string, orderedIds: string[]) =>
      safeHandle(() => reorderPhases(projectId, orderedIds))
  )

  // ─── Items ───────────────────────────────────────────────────────────────────

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_CREATE_ITEM,
    (
      _,
      projectId: string,
      text: string,
      criticality: ValidationCriticality | undefined,
      phaseId: string
    ) =>
      safeHandle(() => {
        if (!text || text.trim() === '') throw new Error('Item text cannot be empty')
        if (criticality !== undefined && !VALID_CRITICALITIES.includes(criticality)) {
          throw new Error(`Invalid criticality: ${criticality}`)
        }
        const db = getDb()
        return db.transaction(() => {
          const item = createItem(projectId, text, criticality)
          addItemToPhase(item.id, phaseId)
          return item
        })()
      })
  )

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_UPDATE_ITEM_STATUS,
    (_, id: string, status: ValidationStatus, notes?: string) =>
      safeHandle(() => {
        if (!VALID_STATUSES.includes(status)) throw new Error(`Invalid status: ${status}`)
        return updateItemStatus(id, status, notes)
      })
  )

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_UPDATE_ITEM,
    (_, id: string, patch: { text?: string; criticality?: ValidationCriticality }) =>
      safeHandle(() => {
        if (patch.criticality !== undefined && !VALID_CRITICALITIES.includes(patch.criticality)) {
          throw new Error(`Invalid criticality: ${patch.criticality}`)
        }
        return updateItem(id, patch)
      })
  )

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_REMOVE_ITEM_FROM_PHASE,
    (_, itemId: string, phaseId: string) =>
      safeHandle(() => removeItemFromPhase(itemId, phaseId))
  )

  ipcMainInstance.handle(IPC_CHANNELS.VALIDATION_DELETE_ITEM, (_, id: string) =>
    safeHandle(() => deleteItem(id))
  )

  // ─── Summary ─────────────────────────────────────────────────────────────────

  ipcMainInstance.handle(IPC_CHANNELS.VALIDATION_GET_SUMMARY, (_, projectId: string) =>
    safeHandle(() => getValidationSummary(projectId))
  )

  // ─── JSON Import ─────────────────────────────────────────────────────────────

  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_IMPORT_JSON,
    (
      _,
      payload: {
        projectId: string
        phases: ParsedImport['phases']
        mode: 'append' | 'replace'
      }
    ) =>
      safeHandle(() => {
        const db = getDb()
        const { projectId, phases, mode } = payload

        const tx = db.transaction(() => {
          if (mode === 'replace') {
            db.prepare('DELETE FROM validation_items WHERE project_id = ?').run(projectId)
            db.prepare('DELETE FROM validation_phases WHERE project_id = ?').run(projectId)
          }

          let createdPhases = 0
          let createdItems = 0

          for (const phaseData of phases) {
            const phase = createPhase(projectId, phaseData.name, phaseData.description)
            createdPhases++

            for (const itemData of phaseData.items) {
              const criticality: ValidationCriticality =
                itemData.criticality ?? 'normal'
              const item = createItem(projectId, itemData.text, criticality)
              addItemToPhase(item.id, phase.id)
              createdItems++
            }
          }

          return { createdPhases, createdItems }
        })

        return tx()
      })
  )
}
