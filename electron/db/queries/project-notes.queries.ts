/**
 * @file project-notes.queries.ts
 * @description SQLite CRUD functions for the project_notes table.
 * Notes belong to a project and are shared across all sessions of that project.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type { ProjectNote } from '../../../src/types/project.types'

/**
 * Returns all notes for a project, ordered by most recently updated first.
 */
export function getProjectNotes(projectId: string): ProjectNote[] {
    const db = getDb()
    return db
        .prepare(
            `SELECT id, project_id, title, content, created_at, updated_at
             FROM project_notes
             WHERE project_id = ?
             ORDER BY updated_at DESC`
        )
        .all(projectId) as ProjectNote[]
}

/**
 * Creates a new note for a project.
 */
export function createProjectNote(
    projectId: string,
    title: string,
    content: string
): ProjectNote {
    const db = getDb()
    const id = randomUUID()
    const now = new Date().toISOString()
    db.prepare(
        `INSERT INTO project_notes (id, project_id, title, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, projectId, title.trim(), content.trim(), now, now)
    return db.prepare('SELECT * FROM project_notes WHERE id = ?').get(id) as ProjectNote
}

/**
 * Updates the title and/or content of an existing note.
 */
export function updateProjectNote(
    id: string,
    title: string,
    content: string
): ProjectNote {
    const db = getDb()
    const now = new Date().toISOString()
    db.prepare(
        `UPDATE project_notes
         SET title = ?, content = ?, updated_at = ?
         WHERE id = ?`
    ).run(title.trim(), content.trim(), now, id)
    return db.prepare('SELECT * FROM project_notes WHERE id = ?').get(id) as ProjectNote
}

/**
 * Permanently deletes a note by ID.
 */
export function deleteProjectNote(id: string): void {
    const db = getDb()
    db.prepare('DELETE FROM project_notes WHERE id = ?').run(id)
}
