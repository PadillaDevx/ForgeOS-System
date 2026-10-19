/**
 * @file project-notes.queries.ts
 * @description SQLite CRUD functions for the project_notes table.
 * Notes belong to a project and are shared across all sessions of that project.
 * Each note carries a workflow status and an optional checklist to track
 * progress of multi-step improvements.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type { ProjectNote, NoteStatus, NoteChecklistItem, CreateNoteInput, UpdateNoteInput } from '../../../src/types/project.types'

// ─── Internal helpers ────────────────────────────────────────────────────────

/**
 * Deserializes a raw SQLite row into a typed ProjectNote object.
 * Explicitly maps snake_case column names and JSON-encoded columns to the
 * camelCase interface expected by the renderer.
 */
function deserializeNote(row: Record<string, unknown>): ProjectNote {
    let checklist: NoteChecklistItem[] = []
    try {
        const raw = row.checklist as string | null
        const parsed = raw ? (JSON.parse(raw) as NoteChecklistItem[]) : []
        checklist = Array.isArray(parsed) ? parsed : []
    } catch {
        checklist = []
    }

    return {
        id: row.id as string,
        project_id: row.project_id as string,
        title: (row.title as string | null) ?? '',
        content: (row.content as string | null) ?? '',
        status: (row.status as NoteStatus | null) ?? 'pending',
        checklist,
        created_at: row.created_at as string,
        updated_at: row.updated_at as string,
    }
}

/**
 * Returns all notes for a project, ordered by most recently updated first.
 */
export function getProjectNotes(projectId: string): ProjectNote[] {
    const db = getDb()
    const rows = db
        .prepare(
            `SELECT id, project_id, title, content, status, checklist, created_at, updated_at
             FROM project_notes
             WHERE project_id = ?
             ORDER BY updated_at DESC`
        )
        .all(projectId) as Record<string, unknown>[]
    return rows.map(deserializeNote)
}

/**
 * Creates a new note for a project.
 */
export function createProjectNote(
    projectId: string,
    input: CreateNoteInput
): ProjectNote {
    const db = getDb()
    const id = randomUUID()
    const now = new Date().toISOString()
    const status: NoteStatus = input.status ?? 'pending'
    const checklist = input.checklist ?? []

    db.prepare(
        `INSERT INTO project_notes (id, project_id, title, content, status, checklist, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
        id,
        projectId,
        (input.title ?? '').trim(),
        (input.content ?? '').trim(),
        status,
        JSON.stringify(checklist),
        now,
        now
    )
    return deserializeNote(db.prepare('SELECT * FROM project_notes WHERE id = ?').get(id) as Record<string, unknown>)
}

/**
 * Updates an existing note. Accepts any partial patch (title, content, checklist, status).
 * Returns the updated note, or null if it does not exist.
 */
export function updateProjectNote(
    id: string,
    input: UpdateNoteInput
): ProjectNote | null {
    const db = getDb()

    const existing = db.prepare('SELECT * FROM project_notes WHERE id = ?').get(id) as Record<string, unknown> | undefined
    if (!existing) return null

    const now = new Date().toISOString()
    const nextTitle = input.title !== undefined ? input.title.trim() : (existing.title as string)
    const nextContent = input.content !== undefined ? input.content.trim() : (existing.content as string)
    const nextStatus: NoteStatus = input.status ?? ((existing.status as NoteStatus | null) ?? 'pending')
    const nextChecklist = input.checklist !== undefined ? input.checklist : (JSON.parse((existing.checklist as string | null) ?? '[]') as NoteChecklistItem[])

    db.prepare(
        `UPDATE project_notes
         SET title = ?, content = ?, status = ?, checklist = ?, updated_at = ?
         WHERE id = ?`
    ).run(nextTitle, nextContent, nextStatus, JSON.stringify(nextChecklist), now, id)

    return deserializeNote(db.prepare('SELECT * FROM project_notes WHERE id = ?').get(id) as Record<string, unknown>)
}

/**
 * Permanently deletes a note by ID.
 */
export function deleteProjectNote(id: string): void {
    const db = getDb()
    db.prepare('DELETE FROM project_notes WHERE id = ?').run(id)
}