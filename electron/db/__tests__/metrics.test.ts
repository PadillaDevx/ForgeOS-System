/**
 * @file metrics.test.ts
 * @description Integration tests for project-metrics.queries.ts using an in-memory database.
 * Tests cover getProjectTimeInvested, getValidationProgressByDay, and getUnstableModules.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import Database from 'better-sqlite3'
import * as fs from 'fs'
import * as path from 'path'

let testDb: Database.Database

vi.mock('../database', () => ({
    getDb: () => testDb,
}))

import {
    getProjectTimeInvested,
    getValidationProgressByDay,
    getUnstableModules,
} from '../queries/project-metrics.queries'

// ─── Test helpers ─────────────────────────────────────────────────────────────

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

function insertProject(db: Database.Database, id: string): void {
    const now = new Date().toISOString()
    db.prepare(
        `INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
         VALUES (?, 'Test Project', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)`
    ).run(id, now, now)
}

function insertSession(
    db: Database.Database,
    id: string,
    projectId: string,
    durationMs: number | null
): void {
    const now = new Date().toISOString()
    db.prepare(
        `INSERT INTO work_sessions (id, repo_name, issue_id, issue_title, started_at, status, github_login, project_id, duration_ms)
         VALUES (?, 'owner/repo', 1, 'Test', ?, 'finalizada', '', ?, ?)`
    ).run(id, now, projectId, durationMs)
}

function insertPhase(
    db: Database.Database,
    id: string,
    projectId: string,
    name: string,
    orderIndex = 0
): void {
    const now = new Date().toISOString()
    db.prepare(
        `INSERT INTO validation_phases (id, project_id, name, description, order_index, created_at)
         VALUES (?, ?, ?, '', ?, ?)`
    ).run(id, projectId, name, orderIndex, now)
}

function insertItem(
    db: Database.Database,
    id: string,
    projectId: string,
    status: string,
    validatedAt: string | null = null
): void {
    const now = new Date().toISOString()
    db.prepare(
        `INSERT INTO validation_items (id, project_id, text, status, criticality, notes, validated_at, created_at)
         VALUES (?, ?, 'Item text', ?, 'normal', NULL, ?, ?)`
    ).run(id, projectId, status, validatedAt, now)
}

function linkItemToPhase(
    db: Database.Database,
    itemId: string,
    phaseId: string,
    orderIndex = 0
): void {
    db.prepare(
        `INSERT INTO validation_item_phases (item_id, phase_id, order_index) VALUES (?, ?, ?)`
    ).run(itemId, phaseId, orderIndex)
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('project-metrics.queries', () => {
    beforeEach(() => {
        testDb = createTestDatabase()
    })

    afterEach(() => {
        testDb.close()
    })

    // ── getProjectTimeInvested ────────────────────────────────────────────────

    describe('getProjectTimeInvested', () => {
        it('returns zeros when no sessions exist for the project', () => {
            insertProject(testDb, 'proj-1')
            const result = getProjectTimeInvested('proj-1')
            expect(result.totalMs).toBe(0)
            expect(result.sessionCount).toBe(0)
        })

        it('returns zeros when sessions have null duration_ms', () => {
            insertProject(testDb, 'proj-1')
            insertSession(testDb, 'sess-1', 'proj-1', null)
            insertSession(testDb, 'sess-2', 'proj-1', null)
            const result = getProjectTimeInvested('proj-1')
            expect(result.totalMs).toBe(0)
            expect(result.sessionCount).toBe(0)
        })

        it('sums duration_ms correctly across multiple sessions', () => {
            insertProject(testDb, 'proj-1')
            insertSession(testDb, 'sess-1', 'proj-1', 3600000)
            insertSession(testDb, 'sess-2', 'proj-1', 1800000)
            insertSession(testDb, 'sess-3', 'proj-1', null) // excluded
            const result = getProjectTimeInvested('proj-1')
            expect(result.totalMs).toBe(5400000)
            expect(result.sessionCount).toBe(2)
        })

        it('does not include sessions from other projects', () => {
            insertProject(testDb, 'proj-1')
            insertProject(testDb, 'proj-2')
            insertSession(testDb, 'sess-1', 'proj-1', 1000)
            insertSession(testDb, 'sess-2', 'proj-2', 9999)
            const result = getProjectTimeInvested('proj-1')
            expect(result.totalMs).toBe(1000)
            expect(result.sessionCount).toBe(1)
        })
    })

    // ── getValidationProgressByDay ────────────────────────────────────────────

    describe('getValidationProgressByDay', () => {
        it('returns empty array when no validated items exist', () => {
            insertProject(testDb, 'proj-1')
            const result = getValidationProgressByDay('proj-1')
            expect(result).toEqual([])
        })

        it('returns empty array when validated_at is null', () => {
            insertProject(testDb, 'proj-1')
            insertItem(testDb, 'item-1', 'proj-1', 'ok', null)
            const result = getValidationProgressByDay('proj-1')
            expect(result).toEqual([])
        })

        it('groups items correctly by day', () => {
            insertProject(testDb, 'proj-1')
            insertItem(testDb, 'item-1', 'proj-1', 'ok', '2026-05-10T10:00:00.000Z')
            insertItem(testDb, 'item-2', 'proj-1', 'ok', '2026-05-10T14:00:00.000Z')
            // broken item should NOT be counted — only ok items contribute to daily progress
            insertItem(testDb, 'item-3', 'proj-1', 'broken', '2026-05-11T09:00:00.000Z')
            insertItem(testDb, 'item-4', 'proj-1', 'ok', '2026-05-11T10:00:00.000Z')
            const result = getValidationProgressByDay('proj-1')
            // Should be ascending order (reversed from query)
            expect(result.length).toBe(2)
            const day10 = result.find((r) => r.day === '2026-05-10')
            const day11 = result.find((r) => r.day === '2026-05-11')
            expect(day10?.count).toBe(2)
            // Only the ok item on day11 is counted, not the broken one
            expect(day11?.count).toBe(1)
            // Ascending order: day10 should come before day11
            expect(result.indexOf(day10!)).toBeLessThan(result.indexOf(day11!))
        })

        it('does not include items from other projects', () => {
            insertProject(testDb, 'proj-1')
            insertProject(testDb, 'proj-2')
            insertItem(testDb, 'item-1', 'proj-1', 'ok', '2026-05-10T10:00:00.000Z')
            insertItem(testDb, 'item-2', 'proj-2', 'ok', '2026-05-10T10:00:00.000Z')
            const result = getValidationProgressByDay('proj-1')
            expect(result.length).toBe(1)
            expect(result[0].count).toBe(1)
        })
    })

    // ── getUnstableModules ────────────────────────────────────────────────────

    describe('getUnstableModules', () => {
        it('returns empty array when no phases exist', () => {
            insertProject(testDb, 'proj-1')
            const result = getUnstableModules('proj-1')
            expect(result).toEqual([])
        })

        it('returns empty array when no broken or partial items exist', () => {
            insertProject(testDb, 'proj-1')
            insertPhase(testDb, 'phase-1', 'proj-1', 'Auth')
            insertItem(testDb, 'item-1', 'proj-1', 'ok')
            insertItem(testDb, 'item-2', 'proj-1', 'pending')
            linkItemToPhase(testDb, 'item-1', 'phase-1')
            linkItemToPhase(testDb, 'item-2', 'phase-1')
            const result = getUnstableModules('proj-1')
            expect(result).toEqual([])
        })

        it('returns phases sorted by unstable count descending', () => {
            insertProject(testDb, 'proj-1')
            insertPhase(testDb, 'phase-1', 'proj-1', 'Auth', 0)
            insertPhase(testDb, 'phase-2', 'proj-1', 'Payments', 1)
            insertPhase(testDb, 'phase-3', 'proj-1', 'Notifications', 2)

            // Auth: 1 broken
            insertItem(testDb, 'item-1', 'proj-1', 'broken')
            linkItemToPhase(testDb, 'item-1', 'phase-1')

            // Payments: 3 broken + partial
            insertItem(testDb, 'item-2', 'proj-1', 'broken')
            insertItem(testDb, 'item-3', 'proj-1', 'broken')
            insertItem(testDb, 'item-4', 'proj-1', 'partial')
            linkItemToPhase(testDb, 'item-2', 'phase-2')
            linkItemToPhase(testDb, 'item-3', 'phase-2')
            linkItemToPhase(testDb, 'item-4', 'phase-2')

            // Notifications: 2 broken
            insertItem(testDb, 'item-5', 'proj-1', 'broken')
            insertItem(testDb, 'item-6', 'proj-1', 'partial')
            linkItemToPhase(testDb, 'item-5', 'phase-3')
            linkItemToPhase(testDb, 'item-6', 'phase-3')

            const result = getUnstableModules('proj-1')
            expect(result.length).toBe(3)
            expect(result[0].phaseName).toBe('Payments')
            expect(result[0].unstableCount).toBe(3)
            expect(result[1].phaseName).toBe('Notifications')
            expect(result[1].unstableCount).toBe(2)
            expect(result[2].phaseName).toBe('Auth')
            expect(result[2].unstableCount).toBe(1)
        })

        it('limits results to 5 phases', () => {
            insertProject(testDb, 'proj-1')
            for (let i = 1; i <= 7; i++) {
                insertPhase(testDb, `phase-${i}`, 'proj-1', `Phase ${i}`, i - 1)
                insertItem(testDb, `item-${i}`, 'proj-1', 'broken')
                linkItemToPhase(testDb, `item-${i}`, `phase-${i}`)
            }
            const result = getUnstableModules('proj-1')
            expect(result.length).toBe(5)
        })

        it('counts only broken and partial statuses, not ok or pending', () => {
            insertProject(testDb, 'proj-1')
            insertPhase(testDb, 'phase-1', 'proj-1', 'Auth')
            insertItem(testDb, 'item-ok', 'proj-1', 'ok')
            insertItem(testDb, 'item-pending', 'proj-1', 'pending')
            insertItem(testDb, 'item-broken', 'proj-1', 'broken')
            insertItem(testDb, 'item-partial', 'proj-1', 'partial')
            linkItemToPhase(testDb, 'item-ok', 'phase-1')
            linkItemToPhase(testDb, 'item-pending', 'phase-1')
            linkItemToPhase(testDb, 'item-broken', 'phase-1')
            linkItemToPhase(testDb, 'item-partial', 'phase-1')
            const result = getUnstableModules('proj-1')
            expect(result.length).toBe(1)
            expect(result[0].phaseName).toBe('Auth')
            expect(result[0].unstableCount).toBe(2)
        })
    })
})
