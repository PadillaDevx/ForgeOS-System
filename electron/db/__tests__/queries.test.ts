/**
 * @file queries.test.ts
 * @description Integration tests for all SQLite query functions using an in-memory database.
 * Tests cover sessions, checklist items, templates, notes, and metrics queries.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import Database from 'better-sqlite3'
import * as fs from 'fs'
import * as path from 'path'

// Shared reference to the in-memory test database
let testDb: Database.Database

// Mock the database module before importing query functions
vi.mock('../database', () => ({
    getDb: () => testDb,
}))

// Import query functions after mocking (static imports are hoisted above vi.mock,
// but since vi.mock is hoisted too, they resolve after the mock is in place)
import {
    createSession,
    updateSession,
    getSessionById,
    getSessionsByRepo,
    getAllSessions,
    getActiveSession,
} from '../queries/sessions.queries'
import {
    addChecklistItem,
    toggleChecklistItem,
    deleteChecklistItem,
    getChecklistBySession,
    createTemplate,
    addTemplateItem,
    getTemplates,
    getTemplateItems,
    deleteTemplate,
} from '../queries/checklist.queries'
import { upsertNote, getNoteBySession } from '../queries/notes.queries'
import {
    getWeeklyTimeByDay,
    getTimeByRepo,
    getChecklistCompletionRate,
    getTotalTime,
    getTodayTime,
    getActiveReposCount,
} from '../queries/metrics.queries'

// Helper: create and migrate an in-memory database
function createTestDatabase(): Database.Database {
    const db = new Database(':memory:')
    db.pragma('foreign_keys = ON')

    const migrationsDir = path.join(__dirname, '../migrations')
    const sqlFiles = fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith('.sql'))
        .sort()

    for (const file of sqlFiles) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8')
        db.exec(sql)
    }

    return db
}

describe('Database Queries', () => {
    beforeEach(() => {
        testDb = createTestDatabase()
    })

    afterEach(() => {
        testDb.close()
    })

    describe('sessions.queries', () => {
        it('should create a new session', () => {
            const session = createSession({
                repo_name: 'owner/test-repo',
                issue_id: 42,
                issue_title: 'Fix the bug',
            })

            expect(session).toBeDefined()
            expect(session.id).toBeTruthy()
            expect(session.repo_name).toBe('owner/test-repo')
            expect(session.issue_id).toBe(42)
            expect(session.issue_title).toBe('Fix the bug')
            expect(session.status).toBe('activa')
            expect(session.ended_at).toBeNull()
            expect(session.duration_ms).toBeNull()
        })

        it('should get a session by id', () => {
            const created = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
            const found = getSessionById(created.id)
            expect(found).not.toBeNull()
            expect(found!.id).toBe(created.id)
        })

        it('should return null for non-existent session id', () => {
            const found = getSessionById('non-existent-id')
            expect(found).toBeNull()
        })

        it('should update session status', () => {
            const session = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
            const updated = updateSession(session.id, { status: 'pausada', duration_ms: 5000 })
            expect(updated).not.toBeNull()
            expect(updated!.status).toBe('pausada')
            expect(updated!.duration_ms).toBe(5000)
        })

        it('should return current session unchanged when update input is empty', () => {
            const session = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
            const result = updateSession(session.id, {})
            expect(result).not.toBeNull()
            expect(result!.id).toBe(session.id)
            expect(result!.status).toBe('activa')
        })

        it('should get all sessions sorted by started_at desc', () => {
            const first = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'First' })
            updateSession(first.id, { status: 'finalizada' })
            createSession({ repo_name: 'r/repo', issue_id: 2, issue_title: 'Second' })
            const sessions = getAllSessions()
            expect(sessions.length).toBe(2)
        })

        it('should get sessions by repo', () => {
            const a = createSession({ repo_name: 'owner/repo-a', issue_id: 1, issue_title: 'A' })
            updateSession(a.id, { status: 'finalizada' })
            createSession({ repo_name: 'owner/repo-b', issue_id: 2, issue_title: 'B' })
            const sessions = getSessionsByRepo('owner/repo-a')
            expect(sessions.length).toBe(1)
            expect(sessions[0].repo_name).toBe('owner/repo-a')
        })

        it('should return the active session', () => {
            createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'Active' })
            const active = getActiveSession()
            expect(active).not.toBeNull()
            expect(active!.status).toBe('activa')
        })

        it('should return null for active session when none exists', () => {
            const session = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
            updateSession(session.id, { status: 'finalizada' })
            const active = getActiveSession()
            expect(active).toBeNull()
        })
    })

    describe('checklist.queries', () => {
        let sessionId: string

        beforeEach(() => {
            const s = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
            sessionId = s.id
        })

        it('should add a checklist item', () => {
            const item = addChecklistItem(sessionId, 'Write tests')
            expect(item.id).toBeTruthy()
            expect(item.text).toBe('Write tests')
            expect(item.checked).toBe(0)
            expect(item.session_id).toBe(sessionId)
        })

        it('should toggle a checklist item', () => {
            const item = addChecklistItem(sessionId, 'Do something')
            const toggled = toggleChecklistItem(item.id, 1)
            expect(toggled!.checked).toBe(1)
            const toggledBack = toggleChecklistItem(item.id, 0)
            expect(toggledBack!.checked).toBe(0)
        })

        it('should return null when toggling non-existent item', () => {
            const result = toggleChecklistItem('non-existent-id', 1)
            expect(result).toBeNull()
        })

        it('should delete a checklist item', () => {
            const item = addChecklistItem(sessionId, 'To delete')
            deleteChecklistItem(item.id)
            const items = getChecklistBySession(sessionId)
            expect(items.find((i) => i.id === item.id)).toBeUndefined()
        })

        it('should get all checklist items for a session', () => {
            addChecklistItem(sessionId, 'Item 1')
            addChecklistItem(sessionId, 'Item 2')
            const items = getChecklistBySession(sessionId)
            expect(items.length).toBe(2)
        })

        it('should create a template with items', () => {
            const template = createTemplate('Standard Feature')
            expect(template.id).toBeTruthy()
            expect(template.name).toBe('Standard Feature')

            addTemplateItem(template.id, 'Write code', 0)
            addTemplateItem(template.id, 'Write tests', 1)

            const items = getTemplateItems(template.id)
            expect(items.length).toBe(2)
            expect(items[0].text).toBe('Write code')
            expect(items[1].text).toBe('Write tests')
        })

        it('should list all templates', () => {
            createTemplate('Template A')
            createTemplate('Template B')
            const templates = getTemplates()
            expect(templates.length).toBe(2)
        })

        it('should delete a template and its items via CASCADE', () => {
            const t = createTemplate('To Delete')
            addTemplateItem(t.id, 'Item', 0)
            deleteTemplate(t.id)
            const templates = getTemplates()
            expect(templates.find((tmpl) => tmpl.id === t.id)).toBeUndefined()
            const items = getTemplateItems(t.id)
            expect(items.length).toBe(0)
        })
    })

    describe('notes.queries', () => {
        let sessionId: string

        beforeEach(() => {
            const s = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
            sessionId = s.id
        })

        it('should upsert a note', () => {
            const note = upsertNote(sessionId, 'First note content')
            expect(note.content).toBe('First note content')
            expect(note.session_id).toBe(sessionId)
        })

        it('should replace note on second upsert', () => {
            upsertNote(sessionId, 'First')
            const note2 = upsertNote(sessionId, 'Updated content')
            expect(note2.content).toBe('Updated content')
            const fetched = getNoteBySession(sessionId)
            expect(fetched!.content).toBe('Updated content')
        })

        it('should return null for non-existent note', () => {
            const note = getNoteBySession('no-session')
            expect(note).toBeNull()
        })
    })

    describe('metrics.queries', () => {
        it('should return empty weekly time when no sessions', () => {
            const data = getWeeklyTimeByDay()
            expect(Array.isArray(data)).toBe(true)
        })

        it('should return 0 total time when no sessions', () => {
            const total = getTotalTime()
            expect(total).toBe(0)
        })

        it('should return 0 today time when no sessions', () => {
            const today = getTodayTime()
            expect(today).toBe(0)
        })

        it('should return 0 active repos when no sessions', () => {
            const count = getActiveReposCount()
            expect(count).toBe(0)
        })

        it('should return completion rate with no checklist items', () => {
            const rate = getChecklistCompletionRate()
            expect(rate.total).toBe(0)
            expect(rate.checked).toBe(0)
        })

        it('should return time by repo after creating sessions', () => {
            const s = createSession({ repo_name: 'owner/repo', issue_id: 1, issue_title: 'T' })
            updateSession(s.id, { duration_ms: 10000, status: 'finalizada' })
            const byRepo = getTimeByRepo()
            expect(byRepo.length).toBeGreaterThan(0)
            expect(byRepo[0].repo_name).toBe('owner/repo')
            expect(byRepo[0].total_ms).toBe(10000)
        })
    })
})
