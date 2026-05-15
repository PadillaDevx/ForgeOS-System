/**
 * @file validation.queries.ts
 * @description SQLite query functions for validation_phases, validation_items,
 * and the validation_item_phases junction table.
 * All prepared statements are created inside each function to avoid
 * module-load-time errors when the DB is not yet initialized.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type {
  ValidationPhase,
  ValidationPhaseWithProgress,
  ValidationItem,
  ValidationStatus,
  ValidationCriticality,
  ValidationSummary,
} from '../../../src/types/validation.types'

// ─── Phases ──────────────────────────────────────────────────────────────────

/**
 * Returns all phases for a project, each enriched with total item count and
 * ok-status item count. Results are ordered by order_index ascending.
 */
export function getPhasesWithProgress(projectId: string): ValidationPhaseWithProgress[] {
  const db = getDb()
  const stmt = db.prepare(`
    SELECT
      p.id,
      p.project_id   AS projectId,
      p.name,
      p.description,
      p.order_index  AS orderIndex,
      p.created_at   AS createdAt,
      COUNT(vip.item_id)                                   AS total,
      COALESCE(SUM(CASE WHEN vi.status = 'ok' THEN 1 ELSE 0 END), 0) AS ok
    FROM validation_phases p
    LEFT JOIN validation_item_phases vip ON vip.phase_id = p.id
    LEFT JOIN validation_items vi        ON vi.id = vip.item_id
    WHERE p.project_id = ?
    GROUP BY p.id
    ORDER BY p.order_index ASC
  `)
  return stmt.all(projectId) as ValidationPhaseWithProgress[]
}

/**
 * Returns all validation items assigned to a specific phase, ordered by
 * their junction table order_index.
 */
export function getPhaseWithItems(phaseId: string): ValidationItem[] {
  const db = getDb()
  const stmt = db.prepare(`
    SELECT
      vi.id,
      vi.project_id   AS projectId,
      vi.text,
      vi.status,
      vi.criticality,
      vi.notes,
      vi.validated_at AS validatedAt,
      vi.created_at   AS createdAt
    FROM validation_items vi
    INNER JOIN validation_item_phases vip ON vip.item_id = vi.id
    WHERE vip.phase_id = ?
    ORDER BY vip.order_index ASC
  `)
  return stmt.all(phaseId) as ValidationItem[]
}

/**
 * Creates a new validation phase for the given project.
 * The new phase is appended after the current highest order_index.
 */
export function createPhase(
  projectId: string,
  name: string,
  description?: string
): ValidationPhase {
  if (!name || name.trim() === '') throw new Error('Phase name cannot be empty')
  const db = getDb()
  const id = randomUUID()
  const created_at = new Date().toISOString()

  // Determine next order_index
  const maxRow = db
    .prepare('SELECT COALESCE(MAX(order_index), -1) AS max FROM validation_phases WHERE project_id = ?')
    .get(projectId) as { max: number }
  const order_index = maxRow.max + 1

  db.prepare(`
    INSERT INTO validation_phases (id, project_id, name, description, order_index, created_at)
    VALUES (@id, @project_id, @name, @description, @order_index, @created_at)
  `).run({ id, project_id: projectId, name, description: description ?? null, order_index, created_at })

  return getPhaseById(id) as ValidationPhase
}

/**
 * Updates the name and/or description of an existing phase.
 * Returns the updated phase, or null if not found.
 */
export function updatePhase(
  id: string,
  patch: { name?: string; description?: string }
): ValidationPhase | null {
  const db = getDb()
  const allowed: Array<keyof typeof patch> = ['name', 'description']
  const fields = allowed
    .filter((k) => k in patch && patch[k] !== undefined)
    .map((k) => `${k} = @${k}`)
    .join(', ')

  if (!fields) return getPhaseById(id)

  db.prepare(`UPDATE validation_phases SET ${fields} WHERE id = @id`).run({ id, ...patch })
  return getPhaseById(id)
}

/**
 * Deletes a phase by ID. CASCADE in the schema removes all junction rows
 * and the phase itself.
 */
export function deletePhase(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM validation_phases WHERE id = ?').run(id)
}

/**
 * Updates order_index for each phase ID in orderedIds using a transaction.
 * orderedIds must contain all phase IDs for the given project — no more, no less.
 */
export function reorderPhases(projectId: string, orderedIds: string[]): void {
  const db = getDb()

  // M-2: validate that orderedIds contains exactly all phase IDs for the project
  const existingRows = db
    .prepare('SELECT id FROM validation_phases WHERE project_id = ?')
    .all(projectId) as { id: string }[]

  if (orderedIds.length !== existingRows.length) {
    throw new Error(
      `reorderPhases: expected ${existingRows.length} phase IDs but got ${orderedIds.length}`
    )
  }

  const existingIds = new Set(existingRows.map((r) => r.id))
  for (const id of orderedIds) {
    if (!existingIds.has(id)) {
      throw new Error(`reorderPhases: phase ID "${id}" does not belong to project "${projectId}"`)
    }
  }

  const update = db.prepare(
    'UPDATE validation_phases SET order_index = @order_index WHERE id = @id AND project_id = @project_id'
  )

  const tx = db.transaction((ids: string[]) => {
    ids.forEach((phaseId, index) => {
      update.run({ order_index: index, id: phaseId, project_id: projectId })
    })
  })

  tx(orderedIds)
}

// ─── Items ────────────────────────────────────────────────────────────────────

/**
 * Creates a new validation item for the given project.
 */
export function createItem(
  projectId: string,
  text: string,
  criticality: ValidationCriticality = 'normal'
): ValidationItem {
  if (!text || text.trim() === '') throw new Error('Item text cannot be empty')
  const db = getDb()
  const id = randomUUID()
  const created_at = new Date().toISOString()

  db.prepare(`
    INSERT INTO validation_items (id, project_id, text, status, criticality, created_at)
    VALUES (@id, @project_id, @text, 'pending', @criticality, @created_at)
  `).run({ id, project_id: projectId, text, criticality, created_at })

  return getItemById(id) as ValidationItem
}

/**
 * Inserts a row in the junction table to assign an item to a phase.
 * orderIndex defaults to the next available index within the phase.
 */
export function addItemToPhase(itemId: string, phaseId: string, orderIndex?: number): void {
  const db = getDb()

  let idx = orderIndex
  if (idx === undefined) {
    const maxRow = db
      .prepare(
        'SELECT COALESCE(MAX(order_index), -1) AS max FROM validation_item_phases WHERE phase_id = ?'
      )
      .get(phaseId) as { max: number }
    idx = maxRow.max + 1
  }

  db.prepare(`
    INSERT INTO validation_item_phases (item_id, phase_id, order_index)
    VALUES (@item_id, @phase_id, @order_index)
  `).run({ item_id: itemId, phase_id: phaseId, order_index: idx })
}

/**
 * Updates the status (and optionally notes) of a validation item.
 * Sets validated_at when transitioning to 'ok', 'broken', or 'partial'.
 * Returns the updated item, or null if not found.
 */
export function updateItemStatus(
  id: string,
  status: ValidationStatus,
  notes?: string
): ValidationItem | null {
  const db = getDb()
  const resolvedStatuses: ValidationStatus[] = ['ok', 'broken', 'partial']
  const validated_at = resolvedStatuses.includes(status) ? new Date().toISOString() : null

  const notesClause = notes !== undefined ? ', notes = @notes' : ''
  db.prepare(
    `UPDATE validation_items SET status = @status, validated_at = @validated_at${notesClause} WHERE id = @id`
  ).run({ id, status, validated_at, ...(notes !== undefined ? { notes } : {}) })

  return getItemById(id)
}

/**
 * Updates the text and/or criticality of a validation item.
 * Returns the updated item, or null if not found.
 */
export function updateItem(
  id: string,
  patch: { text?: string; criticality?: ValidationCriticality }
): ValidationItem | null {
  const db = getDb()
  const allowed: Array<keyof typeof patch> = ['text', 'criticality']
  const fields = allowed
    .filter((k) => k in patch && patch[k] !== undefined)
    .map((k) => `${k} = @${k}`)
    .join(', ')

  if (!fields) return getItemById(id)

  db.prepare(`UPDATE validation_items SET ${fields} WHERE id = @id`).run({ id, ...patch })
  return getItemById(id)
}

/**
 * Removes an item from a phase by deleting the junction row.
 * The item itself is NOT deleted (use deleteItem for that).
 */
export function removeItemFromPhase(itemId: string, phaseId: string): void {
  const db = getDb()
  db.prepare(
    'DELETE FROM validation_item_phases WHERE item_id = ? AND phase_id = ?'
  ).run(itemId, phaseId)
}

/**
 * Permanently deletes a validation item. CASCADE removes all junction rows.
 */
export function deleteItem(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM validation_items WHERE id = ?').run(id)
}

// ─── Summary ──────────────────────────────────────────────────────────────────

/**
 * Returns aggregated validation counts for a project.
 * criticalPending: critical items with status 'pending' or 'broken'.
 */
export function getValidationSummary(projectId: string): ValidationSummary {
  const db = getDb()
  const row = db.prepare(`
    SELECT
      COUNT(*)                                                              AS total,
      COALESCE(SUM(CASE WHEN status = 'ok'          THEN 1 ELSE 0 END), 0) AS ok,
      COALESCE(SUM(CASE WHEN status = 'broken'      THEN 1 ELSE 0 END), 0) AS broken,
      COALESCE(SUM(CASE WHEN status = 'partial'     THEN 1 ELSE 0 END), 0) AS partial,
      COALESCE(SUM(CASE WHEN status = 'unvalidated' THEN 1 ELSE 0 END), 0) AS unvalidated,
      COALESCE(SUM(CASE WHEN criticality = 'critical' AND status IN ('pending','broken') THEN 1 ELSE 0 END), 0) AS criticalPending
    FROM validation_items
    WHERE project_id = ?
  `).get(projectId) as ValidationSummary

  return row
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function getPhaseById(id: string): ValidationPhase | null {
  const db = getDb()
  const row = db.prepare(`
    SELECT
      id,
      project_id  AS projectId,
      name,
      description,
      order_index AS orderIndex,
      created_at  AS createdAt
    FROM validation_phases WHERE id = ?
  `).get(id) as ValidationPhase | undefined
  return row ?? null
}

function getItemById(id: string): ValidationItem | null {
  const db = getDb()
  const row = db.prepare(`
    SELECT
      id,
      project_id   AS projectId,
      text,
      status,
      criticality,
      notes,
      validated_at AS validatedAt,
      created_at   AS createdAt
    FROM validation_items WHERE id = ?
  `).get(id) as ValidationItem | undefined
  return row ?? null
}
