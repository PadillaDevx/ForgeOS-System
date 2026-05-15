/**
 * @file notes.queries.ts
 * @description SQLite query functions for the session_notes table.
 * Each session has at most one note, managed via INSERT OR REPLACE.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type { SessionNote } from '../../../src/types/session.types'

/**
 * Creates or updates the note for a work session.
 * Uses INSERT OR REPLACE to ensure exactly one note per session.
 */
export function upsertNote(sessionId: string, content: string): SessionNote {
    const db = getDb()
    const existing = getNoteBySession(sessionId)
    const id = existing?.id ?? randomUUID()
    const created_at = existing?.created_at ?? new Date().toISOString()

    db.prepare(`
    INSERT OR REPLACE INTO session_notes (id, session_id, content, created_at)
    VALUES (@id, @session_id, @content, @created_at)
  `).run({ id, session_id: sessionId, content, created_at })

    return db.prepare('SELECT * FROM session_notes WHERE id = ?').get(id) as SessionNote
}

/**
 * Retrieves the note for a given session, or null if no note exists.
 */
export function getNoteBySession(sessionId: string): SessionNote | null {
    const db = getDb()
    const stmt = db.prepare('SELECT * FROM session_notes WHERE session_id = ? LIMIT 1')
    return (stmt.get(sessionId) as SessionNote | undefined) ?? null
}
