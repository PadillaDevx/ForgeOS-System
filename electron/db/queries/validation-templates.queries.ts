/**
 * @file validation-templates.queries.ts
 * @description SQLite query functions for validation_templates, template_phases,
 * and template_items tables.
 * All prepared statements are created inside each function to avoid
 * module-load-time errors when the DB is not yet initialized.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type {
  ValidationTemplate,
  TemplatePhase,
  TemplateItem,
  TemplateWithPhases,
  ValidationCriticality,
} from '../../../src/types/validation.types'

// ─── Templates ───────────────────────────────────────────────────────────────

/**
 * Returns all saved templates (id, name, description, createdAt).
 */
export function listTemplates(): ValidationTemplate[] {
  const db = getDb()
  const rows = db
    .prepare(`SELECT id, name, description, created_at AS createdAt FROM validation_templates ORDER BY created_at DESC`)
    .all() as ValidationTemplate[]
  return rows
}

/**
 * Returns a template with all its phases and items.
 */
export function getTemplateWithPhases(templateId: string): TemplateWithPhases | null {
  const db = getDb()

  const template = db
    .prepare(`SELECT id, name, description, created_at AS createdAt FROM validation_templates WHERE id = ?`)
    .get(templateId) as ValidationTemplate | undefined

  if (!template) return null

  const phases = db
    .prepare(`
      SELECT id, template_id AS templateId, name, description, order_index AS orderIndex
      FROM template_phases
      WHERE template_id = ?
      ORDER BY order_index ASC
    `)
    .all(templateId) as Omit<TemplatePhase, 'items'>[]

  const phaseIds = phases.map((p) => p.id)
  const allItems =
    phaseIds.length > 0
      ? (db
          .prepare(
            `SELECT id, phase_id AS phaseId, text, criticality
             FROM template_items
             WHERE phase_id IN (${phaseIds.map(() => '?').join(',')})
             ORDER BY rowid ASC`
          )
          .all(...phaseIds) as TemplateItem[])
      : []

  const itemsByPhase = new Map<string, TemplateItem[]>()
  for (const item of allItems) {
    const list = itemsByPhase.get(item.phaseId) ?? []
    list.push(item)
    itemsByPhase.set(item.phaseId, list)
  }

  return {
    ...template,
    phases: phases.map((p) => ({
      ...p,
      items: itemsByPhase.get(p.id) ?? [],
    })),
  }
}

/**
 * Creates a new empty template and returns its id.
 */
export function createTemplate(name: string, description?: string): string {
  if (!name || name.trim() === '') throw new Error('Template name cannot be empty')
  const db = getDb()
  const id = randomUUID()
  const created_at = new Date().toISOString()
  db
    .prepare(
      `INSERT INTO validation_templates (id, name, description, created_at) VALUES (?, ?, ?, ?)`
    )
    .run(id, name, description ?? null, created_at)
  return id
}

/**
 * Deletes a template by id. CASCADE removes all template_phases and template_items.
 */
export function deleteTemplate(templateId: string): void {
  const db = getDb()
  db.prepare(`DELETE FROM validation_templates WHERE id = ?`).run(templateId)
}

/**
 * Reads all phases and items of a project's validation and saves them
 * as a new template. Returns the created template id.
 * Uses a transaction to ensure atomicity.
 */
export function saveTemplateFromProject(
  projectId: string,
  templateName: string,
  description?: string
): string {
  const db = getDb()

  const tx = db.transaction((): string => {
    // 1. Create the template record
    const templateId = randomUUID()
    const created_at = new Date().toISOString()
    db
      .prepare(
        `INSERT INTO validation_templates (id, name, description, created_at) VALUES (?, ?, ?, ?)`
      )
      .run(templateId, templateName, description ?? null, created_at)

    // 2. Read existing phases for the project
    const phases = db
      .prepare(
        `SELECT id, name, description, order_index FROM validation_phases WHERE project_id = ? ORDER BY order_index ASC`
      )
      .all(projectId) as { id: string; name: string; description: string | null; order_index: number }[]

    for (const phase of phases) {
      const tPhaseId = randomUUID()
      db
        .prepare(
          `INSERT INTO template_phases (id, template_id, name, description, order_index, created_at) VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(tPhaseId, templateId, phase.name, phase.description, phase.order_index, created_at)

      // 3. Read items for each phase via junction table
      const items = db
        .prepare(
          `SELECT vi.text, vi.criticality
           FROM validation_items vi
           INNER JOIN validation_item_phases vip ON vip.item_id = vi.id
           WHERE vip.phase_id = ?
           ORDER BY vip.order_index ASC`
        )
        .all(phase.id) as { text: string; criticality: ValidationCriticality }[]

      for (const item of items) {
        const tItemId = randomUUID()
        db
          .prepare(
            `INSERT INTO template_items (id, phase_id, text, criticality, created_at) VALUES (?, ?, ?, ?, ?)`
          )
          .run(tItemId, tPhaseId, item.text, item.criticality, created_at)
      }
    }

    return templateId
  })

  return tx()
}

/**
 * Applies a template to a project by creating phases and items from the template.
 * If mode is 'replace', all existing phases for the project are deleted first.
 * Returns counts of created phases and items.
 */
export function applyTemplate(
  projectId: string,
  templateId: string,
  mode: 'append' | 'replace'
): { createdPhases: number; createdItems: number } {
  const db = getDb()

  const tx = db.transaction((): { createdPhases: number; createdItems: number } => {
    if (mode === 'replace') {
      db.prepare(`DELETE FROM validation_items WHERE project_id = ?`).run(projectId)
      db.prepare(`DELETE FROM validation_phases WHERE project_id = ?`).run(projectId)
    }

    const template = getTemplateWithPhases(templateId)
    if (!template) throw new Error(`Template not found: ${templateId}`)

    // Determine starting order_index for new phases
    const maxRow = db
      .prepare(
        `SELECT COALESCE(MAX(order_index), -1) AS max FROM validation_phases WHERE project_id = ?`
      )
      .get(projectId) as { max: number }
    let nextOrderIndex = maxRow.max + 1

    let createdPhases = 0
    let createdItems = 0
    const now = new Date().toISOString()

    for (const tPhase of template.phases) {
      const phaseId = randomUUID()
      db
        .prepare(
          `INSERT INTO validation_phases (id, project_id, name, description, order_index, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(phaseId, projectId, tPhase.name, tPhase.description ?? null, nextOrderIndex, now)
      nextOrderIndex++
      createdPhases++

      let itemOrderIndex = 0
      for (const tItem of tPhase.items) {
        const itemId = randomUUID()
        db
          .prepare(
            `INSERT INTO validation_items (id, project_id, text, status, criticality, created_at)
             VALUES (?, ?, ?, 'pending', ?, ?)`
          )
          .run(itemId, projectId, tItem.text, tItem.criticality, now)

        db
          .prepare(
            `INSERT INTO validation_item_phases (item_id, phase_id, order_index) VALUES (?, ?, ?)`
          )
          .run(itemId, phaseId, itemOrderIndex)
        itemOrderIndex++
        createdItems++
      }
    }

    return { createdPhases, createdItems }
  })

  return tx()
}
