/**
 * @file checklist.queries.ts
 * @description SQLite query functions for checklist_items, checklist_templates,
 * and checklist_template_items tables.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type {
    ChecklistItem,
    ChecklistTemplate,
    ChecklistTemplateItem,
} from '../../../src/types/session.types'

/**
 * Adds a new checklist item to a work session.
 */
export function addChecklistItem(sessionId: string, text: string): ChecklistItem {
    const db = getDb()
    const id = randomUUID()
    const created_at = new Date().toISOString()

    const stmt = db.prepare(`
    INSERT INTO checklist_items (id, session_id, text, checked, created_at)
    VALUES (@id, @session_id, @text, 0, @created_at)
  `)
    stmt.run({ id, session_id: sessionId, text, created_at })

    return db.prepare('SELECT * FROM checklist_items WHERE id = ?').get(id) as ChecklistItem
}

/**
 * Toggles the checked state of a checklist item.
 */
export function toggleChecklistItem(id: string, checked: 0 | 1): ChecklistItem | null {
    const db = getDb()
    db.prepare('UPDATE checklist_items SET checked = ? WHERE id = ?').run(checked, id)
    return (db.prepare('SELECT * FROM checklist_items WHERE id = ?').get(id) as ChecklistItem | undefined) ?? null
}

/**
 * Deletes a checklist item by ID.
 */
export function deleteChecklistItem(id: string): void {
    const db = getDb()
    db.prepare('DELETE FROM checklist_items WHERE id = ?').run(id)
}

/**
 * Retrieves all checklist items for a given session, sorted by creation time.
 */
export function getChecklistBySession(sessionId: string): ChecklistItem[] {
    const db = getDb()
    const stmt = db.prepare(
        'SELECT * FROM checklist_items WHERE session_id = ? ORDER BY created_at ASC'
    )
    return stmt.all(sessionId) as ChecklistItem[]
}

/**
 * Creates a new reusable checklist template.
 */
export function createTemplate(name: string): ChecklistTemplate {
    const db = getDb()
    const id = randomUUID()
    const created_at = new Date().toISOString()

    db.prepare(
        'INSERT INTO checklist_templates (id, name, created_at) VALUES (@id, @name, @created_at)'
    ).run({ id, name, created_at })

    return db.prepare('SELECT * FROM checklist_templates WHERE id = ?').get(id) as ChecklistTemplate
}

/**
 * Adds an item to a checklist template at the given position.
 */
export function addTemplateItem(
    templateId: string,
    text: string,
    position: number
): ChecklistTemplateItem {
    const db = getDb()
    const id = randomUUID()
    const created_at = new Date().toISOString()

    db.prepare(`
    INSERT INTO checklist_template_items (id, template_id, text, position, created_at)
    VALUES (@id, @template_id, @text, @position, @created_at)
  `).run({ id, template_id: templateId, text, position, created_at })

    return db
        .prepare('SELECT * FROM checklist_template_items WHERE id = ?')
        .get(id) as ChecklistTemplateItem
}

/**
 * Retrieves all checklist templates, sorted by creation time.
 */
export function getTemplates(): ChecklistTemplate[] {
    const db = getDb()
    return db
        .prepare('SELECT * FROM checklist_templates ORDER BY created_at DESC')
        .all() as ChecklistTemplate[]
}

/**
 * Retrieves all items for a given template, sorted by position.
 */
export function getTemplateItems(templateId: string): ChecklistTemplateItem[] {
    const db = getDb()
    return db
        .prepare(
            'SELECT * FROM checklist_template_items WHERE template_id = ? ORDER BY position ASC'
        )
        .all(templateId) as ChecklistTemplateItem[]
}

/**
 * Deletes a checklist template and all its items (CASCADE).
 */
export function deleteTemplate(id: string): void {
    const db = getDb()
    db.prepare('DELETE FROM checklist_templates WHERE id = ?').run(id)
}
