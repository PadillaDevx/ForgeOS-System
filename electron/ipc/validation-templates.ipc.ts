/**
 * @file validation-templates.ipc.ts
 * @description IPC handlers for validation template management: list, get, create,
 * delete, save from project, and apply to project.
 */

import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import {
  listTemplates,
  getTemplateWithPhases,
  createTemplate,
  deleteTemplate,
  saveTemplateFromProject,
  applyTemplate,
} from '../db/queries/validation-templates.queries'
import { safeHandle } from './ipc.utils'

/**
 * Registers all validation template IPC handlers.
 */
export function registerValidationTemplatesIpc(ipcMainInstance: typeof ipcMain): void {
  // List all templates
  ipcMainInstance.handle(IPC_CHANNELS.VALIDATION_TEMPLATES_LIST, () =>
    safeHandle(() => listTemplates())
  )

  // Get a single template with phases and items
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_GET,
    (_, templateId: string) =>
      safeHandle(() => getTemplateWithPhases(templateId))
  )

  // Create a new (empty) template
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_CREATE,
    (_, name: string, description?: string) =>
      safeHandle(() => {
        if (!name || name.trim() === '') throw new Error('Template name cannot be empty')
        return createTemplate(name, description)
      })
  )

  // Delete a template (CASCADE removes phases and items)
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_DELETE,
    (_, templateId: string) =>
      safeHandle(() => deleteTemplate(templateId))
  )

  // Save current project phases as a new template
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_SAVE_FROM_PROJECT,
    (_, projectId: string, name: string, description?: string) =>
      safeHandle(() => {
        if (!name || name.trim() === '') throw new Error('Template name cannot be empty')
        return saveTemplateFromProject(projectId, name, description)
      })
  )

  // Apply a template to a project (creates phases + items)
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_APPLY,
    (_, projectId: string, templateId: string, mode: 'append' | 'replace') =>
      safeHandle(() => {
        if (mode !== 'append' && mode !== 'replace') {
          throw new Error(`Invalid mode: ${mode}. Must be 'append' or 'replace'.`)
        }
        return applyTemplate(projectId, templateId, mode)
      })
  )
}
