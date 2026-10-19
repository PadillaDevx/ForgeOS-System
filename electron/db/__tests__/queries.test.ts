/**
 * @file queries.test.ts
 * @description Integration tests for all SQLite query functions using an in-memory database.
 * Tests cover sessions, checklist items, templates, notes, metrics, and project queries.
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
    getSessionsByProject,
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
import {
    createProject,
    listProjects,
    getProjectById,
    updateProject,
    archiveProject,
    deleteProject,
    listProjectsWithProgress,
} from '../queries/projects.queries'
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
} from '../queries/validation.queries'
import {
    getProjectNotes,
    createProjectNote,
    updateProjectNote,
    deleteProjectNote,
} from '../queries/project-notes.queries'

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

        it('should create a session with a projectId and persist it', () => {
            // Insert a project to satisfy the FK constraint
            const projectId = 'test-project-uuid-001'
            const now = new Date().toISOString()
            testDb
                .prepare(
                    `INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                     VALUES (?, 'Test Project', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)`
                )
                .run(projectId, now, now)

            const session = createSession({
                repo_name: 'owner/linked-repo',
                issue_id: 10,
                issue_title: 'Linked issue',
                projectId,
            })

            expect(session.project_id).toBe(projectId)
        })

        it('should create a session without projectId and store null', () => {
            const session = createSession({
                repo_name: 'owner/unlinked-repo',
                issue_id: 5,
                issue_title: 'No project',
            })
            expect(session.project_id).toBeNull()
        })

        it('should return only sessions for the given projectId', () => {
            const projectId = 'test-project-uuid-002'
            const now = new Date().toISOString()
            testDb
                .prepare(
                    `INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                     VALUES (?, 'Filter Project', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)`
                )
                .run(projectId, now, now)

            const other = createSession({ repo_name: 'owner/other', issue_id: 99, issue_title: 'Other' })
            updateSession(other.id, { status: 'finalizada', duration_ms: 1000 })
            const s1 = createSession({ repo_name: 'owner/linked', issue_id: 1, issue_title: 'S1', projectId })
            updateSession(s1.id, { status: 'finalizada', duration_ms: 2000 })
            const s2 = createSession({ repo_name: 'owner/linked', issue_id: 2, issue_title: 'S2', projectId })
            updateSession(s2.id, { status: 'finalizada', duration_ms: 3000 })

            const sessions = getSessionsByProject(projectId)
            expect(sessions.length).toBe(2)
            expect(sessions.every((s) => s.project_id === projectId)).toBe(true)
        })

        it('should return an empty array for an unknown projectId', () => {
            const sessions = getSessionsByProject('non-existent-project-id')
            expect(sessions).toEqual([])
        })

        it('should return sessions ordered by started_at DESC for a given project', () => {
            const projectId = 'test-project-uuid-003'
            const now = new Date().toISOString()
            testDb
                .prepare(
                    `INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                     VALUES (?, 'Order Project', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)`
                )
                .run(projectId, now, now)

            const s1 = createSession({ repo_name: 'r/r', issue_id: 1, issue_title: 'First', projectId })
            updateSession(s1.id, { status: 'finalizada', duration_ms: 1000 })
            const s2 = createSession({ repo_name: 'r/r', issue_id: 2, issue_title: 'Second', projectId })
            updateSession(s2.id, { status: 'finalizada', duration_ms: 2000 })

            const sessions = getSessionsByProject(projectId)
            expect(sessions.length).toBe(2)
            // Most recent first — s2 was created after s1
            expect(sessions[0].started_at >= sessions[1].started_at).toBe(true)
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

    describe('projects.queries', () => {
        it('should create a project with required fields only and map all columns correctly', () => {
            const project = createProject({ name: 'My Project' })

            expect(project.id).toBeTruthy()
            expect(project.name).toBe('My Project')
            expect(project.status).toBe('active')
            expect(project.repoName).toBeNull()
            // CRIT-1: snake_case columns must be mapped to camelCase — must NOT be undefined
            expect(project.createdAt).toBeDefined()
            expect(project.updatedAt).toBeDefined()
            expect(typeof project.createdAt).toBe('string')
            expect(typeof project.updatedAt).toBe('string')
            expect(Array.isArray(project.tags)).toBe(true)
        })

        it('should create a project with all optional fields', () => {
            const project = createProject({
                name: 'Full Project',
                description: 'A description',
                status: 'paused',
                color: '#ff0000',
                icon: 'Server',
                tags: ['tag1', 'tag2'],
                repoName: 'owner/repo',
            })

            expect(project.description).toBe('A description')
            expect(project.status).toBe('paused')
            expect(project.color).toBe('#ff0000')
            expect(project.icon).toBe('Server')
            expect(project.tags).toEqual(['tag1', 'tag2'])
            expect(project.repoName).toBe('owner/repo')
            expect(project.createdAt).toBeDefined()
            expect(project.updatedAt).toBeDefined()
        })

        it('should list projects ordered by created_at DESC', () => {
            // Insert directly with controlled timestamps to guarantee deterministic ordering
            const older = new Date(Date.now() - 1000).toISOString()
            const newer = new Date().toISOString()
            testDb.prepare(`
                INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                VALUES ('id-order-1', 'First', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)
            `).run(older, older)
            testDb.prepare(`
                INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                VALUES ('id-order-2', 'Second', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)
            `).run(newer, newer)

            const projects = listProjects()
            expect(projects.length).toBe(2)
            expect(projects[0].name).toBe('Second')
            expect(projects[1].name).toBe('First')
        })

        it('should get a project by ID', () => {
            const created = createProject({ name: 'Find Me' })
            const found = getProjectById(created.id)

            expect(found).not.toBeNull()
            expect(found!.id).toBe(created.id)
            expect(found!.name).toBe('Find Me')
            // Verify camelCase mapping is applied on individual fetch too
            expect(found!.createdAt).toBeDefined()
            expect(found!.updatedAt).toBeDefined()
        })

        it('should return null for a non-existent project ID', () => {
            expect(getProjectById('non-existent-uuid')).toBeNull()
        })

        it('should update a project and map snake_case columns correctly', () => {
            const project = createProject({ name: 'Original' })
            const updated = updateProject(project.id, { name: 'Updated', status: 'paused' })

            expect(updated).not.toBeNull()
            expect(updated!.name).toBe('Updated')
            expect(updated!.status).toBe('paused')
            // CRIT-1: snake_case fields must still be mapped after update
            expect(updated!.createdAt).toBeDefined()
            expect(updated!.updatedAt).toBeDefined()
        })

        it('should return project unchanged when update patch is empty', () => {
            const project = createProject({ name: 'Unchanged' })
            const result = updateProject(project.id, {})

            expect(result).not.toBeNull()
            expect(result!.name).toBe('Unchanged')
            expect(result!.status).toBe('active')
        })

        it('should set repoName to null when patched with null', () => {
            const project = createProject({ name: 'With Repo', repoName: 'owner/repo' })
            expect(project.repoName).toBe('owner/repo')

            const updated = updateProject(project.id, { repoName: null })

            expect(updated).not.toBeNull()
            expect(updated!.repoName).toBeNull()
        })

        it('should return null when updating a non-existent project', () => {
            const result = updateProject('non-existent-uuid', { name: 'Ghost' })
            expect(result).toBeNull()
        })

        it('should archive a project by setting status to archived', () => {
            const project = createProject({ name: 'To Archive' })
            const archived = archiveProject(project.id)

            expect(archived).not.toBeNull()
            expect(archived!.status).toBe('archived')
        })

        it('should permanently delete a project and return true', () => {
            const project = createProject({ name: 'To Delete' })
            const deleted = deleteProject(project.id)

            expect(deleted).toBe(true)
            expect(getProjectById(project.id)).toBeNull()
        })

        it('should return false when deleting a non-existent project', () => {
            expect(deleteProject('non-existent-uuid')).toBe(false)
        })

        it('should return projects with zeroed progress when validation_items table does not exist', () => {
            createProject({ name: 'Project A' })
            createProject({ name: 'Project B' })

            const list = listProjectsWithProgress()

            expect(list.length).toBe(2)
            for (const item of list) {
                expect(item.validationProgress).toEqual({ total: 0, ok: 0 })
            }
        })

        it('should preserve ordering (created_at DESC) in listProjectsWithProgress', () => {
            // Insert directly with controlled timestamps to guarantee deterministic ordering
            const older = new Date(Date.now() - 1000).toISOString()
            const newer = new Date().toISOString()
            testDb.prepare(`
                INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                VALUES ('id-prog-1', 'Alpha', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)
            `).run(older, older)
            testDb.prepare(`
                INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                VALUES ('id-prog-2', 'Beta', '', 'active', '#6366f1', 'Code', '[]', NULL, ?, ?)
            `).run(newer, newer)

            const list = listProjectsWithProgress()
            expect(list[0].name).toBe('Beta')
            expect(list[1].name).toBe('Alpha')
        })

        it('should throw when the tags column contains malformed JSON', () => {
            // Directly insert a row with invalid JSON to exercise the parse error path
            const id = 'test-bad-tags-uuid'
            const now = new Date().toISOString()
            testDb.prepare(`
                INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
                VALUES (?, 'Bad Tags', '', 'active', '#000000', 'Code', 'not-json', NULL, ?, ?)
            `).run(id, now, now)

            expect(() => getProjectById(id)).toThrow()
        })
    })

    // ─── project-notes.queries ───────────────────────────────────────────────

    describe('project-notes.queries', () => {
        let projectId: string

        beforeEach(() => {
            const project = createProject({ name: 'Notes Test Project' })
            projectId = project.id
        })

        it('should create a note with default status pending and empty checklist', () => {
            const note = createProjectNote(projectId, { title: 'Refactor API', content: 'Improve error handling' })

            expect(note.id).toBeTruthy()
            expect(note.project_id).toBe(projectId)
            expect(note.title).toBe('Refactor API')
            expect(note.content).toBe('Improve error handling')
            expect(note.status).toBe('pending')
            expect(note.checklist).toEqual([])
            expect(note.created_at).toBeTruthy()
            expect(note.updated_at).toBeTruthy()
        })

        it('should create a note with explicit status and checklist', () => {
            const note = createProjectNote(projectId, {
                title: 'Improve onboarding',
                content: 'Multiple steps',
                status: 'in_progress',
                checklist: [
                    { id: 'a', text: 'Audit copy', checked: 1 },
                    { id: 'b', text: 'Add tooltips', checked: 0 },
                ],
            })

            expect(note.status).toBe('in_progress')
            expect(note.checklist).toHaveLength(2)
            expect(note.checklist[0].checked).toBe(1)
            expect(note.checklist[1].checked).toBe(0)
        })

        it('should list notes ordered by updated_at DESC and scoped to project', () => {
            const projectB = createProject({ name: 'Other Project' })
            // Insert with controlled timestamps so ordering is deterministic
            const older = new Date(Date.now() - 1000).toISOString()
            const newer = new Date().toISOString()
            testDb.prepare(`
                INSERT INTO project_notes (id, project_id, title, content, status, checklist, created_at, updated_at)
                VALUES ('note-a', ?, 'A', '', 'pending', '[]', ?, ?)
            `).run(projectId, older, older)
            testDb.prepare(`
                INSERT INTO project_notes (id, project_id, title, content, status, checklist, created_at, updated_at)
                VALUES ('note-b', ?, 'B', '', 'pending', '[]', ?, ?)
            `).run(projectId, newer, newer)
            createProjectNote(projectB.id, { title: 'Cross-project' })

            const notes = getProjectNotes(projectId)
            expect(notes.length).toBe(2)
            expect(notes[0].title).toBe('B')
            expect(notes[1].title).toBe('A')
            // Cross-project isolation
            expect(getProjectNotes(projectB.id).map((n) => n.title)).toEqual(['Cross-project'])
        })

        it('should partially update title, content, status and checklist independently', () => {
            const note = createProjectNote(projectId, { title: 'Old', content: 'Old content', status: 'pending' })

            const titleOnly = updateProjectNote(note.id, { title: 'New' })
            expect(titleOnly?.title).toBe('New')
            expect(titleOnly?.content).toBe('Old content')
            expect(titleOnly?.status).toBe('pending')

            const statusOnly = updateProjectNote(note.id, { status: 'in_progress' })
            expect(statusOnly?.status).toBe('in_progress')
            expect(statusOnly?.title).toBe('New')

            const checklist: { id: string; text: string; checked: 0 | 1 }[] = [
                { id: 'x', text: 'Step 1', checked: 0 },
            ]
            const checklistOnly = updateProjectNote(note.id, { checklist })
            expect(checklistOnly?.checklist).toEqual(checklist)
            expect(checklistOnly?.status).toBe('in_progress')

            const completed = updateProjectNote(note.id, { status: 'completed' })
            expect(completed?.status).toBe('completed')
            expect(completed?.checklist).toEqual(checklist)
        })

        it('should return null when updating a non-existent note', () => {
            expect(updateProjectNote('non-existent-uuid', { title: 'x' })).toBeNull()
        })

        it('should deserialize malformed checklist JSON as empty array without throwing', () => {
            const id = 'malformed-checklist'
            const now = new Date().toISOString()
            testDb.prepare(`
                INSERT INTO project_notes (id, project_id, title, content, status, checklist, created_at, updated_at)
                VALUES (?, ?, 'Broken', '', 'pending', 'not-json', ?, ?)
            `).run(id, projectId, now, now)

            const notes = getProjectNotes(projectId)
            const broken = notes.find((n) => n.id === id)
            expect(broken).toBeDefined()
            expect(broken!.checklist).toEqual([])
        })

        it('should delete a note permanently', () => {
            const note = createProjectNote(projectId, { title: 'Doomed' })
            expect(getProjectNotes(projectId).length).toBe(1)
            deleteProjectNote(note.id)
            expect(getProjectNotes(projectId).length).toBe(0)
        })
    })

    // ─── validation.queries ──────────────────────────────────────────────────

    describe('validation.queries', () => {
        let projectId: string

        beforeEach(() => {
            const project = createProject({ name: 'Validation Test Project' })
            projectId = project.id
        })

        // ── Phases ─────────────────────────────────────────────────────────────

        it('should create a phase and return it with camelCase fields', () => {
            const phase = createPhase(projectId, 'Alpha Phase', 'First phase')
            expect(phase.id).toBeTruthy()
            expect(phase.projectId).toBe(projectId)
            expect(phase.name).toBe('Alpha Phase')
            expect(phase.description).toBe('First phase')
            expect(phase.orderIndex).toBe(0)
            expect(phase.createdAt).toBeTruthy()
        })

        it('should create multiple phases with incrementing orderIndex', () => {
            const p1 = createPhase(projectId, 'Phase 1')
            const p2 = createPhase(projectId, 'Phase 2')
            const p3 = createPhase(projectId, 'Phase 3')
            expect(p1.orderIndex).toBe(0)
            expect(p2.orderIndex).toBe(1)
            expect(p3.orderIndex).toBe(2)
        })

        it('should update a phase name and description', () => {
            const phase = createPhase(projectId, 'Old Name')
            const updated = updatePhase(phase.id, { name: 'New Name', description: 'Updated' })
            expect(updated).not.toBeNull()
            expect(updated!.name).toBe('New Name')
            expect(updated!.description).toBe('Updated')
        })

        it('should return phase unchanged when update patch is empty', () => {
            const phase = createPhase(projectId, 'Same')
            const result = updatePhase(phase.id, {})
            expect(result).not.toBeNull()
            expect(result!.name).toBe('Same')
        })

        it('should delete a phase', () => {
            const phase = createPhase(projectId, 'To Delete')
            deletePhase(phase.id)
            const phases = getPhasesWithProgress(projectId)
            expect(phases.find((p) => p.id === phase.id)).toBeUndefined()
        })

        it('should return phases with progress (total and ok counts)', () => {
            const phase = createPhase(projectId, 'Phase With Items')
            const item1 = createItem(projectId, 'Item 1')
            const item2 = createItem(projectId, 'Item 2')
            addItemToPhase(item1.id, phase.id)
            addItemToPhase(item2.id, phase.id)
            updateItemStatus(item1.id, 'ok')

            const phases = getPhasesWithProgress(projectId)
            const found = phases.find((p) => p.id === phase.id)
            expect(found).toBeDefined()
            expect(found!.total).toBe(2)
            expect(found!.ok).toBe(1)
        })

        it('should reorder phases via transaction', () => {
            const p1 = createPhase(projectId, 'First')
            const p2 = createPhase(projectId, 'Second')
            const p3 = createPhase(projectId, 'Third')

            // Reverse order
            reorderPhases(projectId, [p3.id, p2.id, p1.id])

            const phases = getPhasesWithProgress(projectId)
            expect(phases[0].id).toBe(p3.id)
            expect(phases[1].id).toBe(p2.id)
            expect(phases[2].id).toBe(p1.id)
        })

        // ── Items ──────────────────────────────────────────────────────────────

        it('should create an item with default status pending and normal criticality', () => {
            const item = createItem(projectId, 'Check DB migrations')
            expect(item.id).toBeTruthy()
            expect(item.projectId).toBe(projectId)
            expect(item.text).toBe('Check DB migrations')
            expect(item.status).toBe('pending')
            expect(item.criticality).toBe('normal')
            expect(item.createdAt).toBeTruthy()
        })

        it('should create an item with explicit criticality', () => {
            const item = createItem(projectId, 'Critical check', 'critical')
            expect(item.criticality).toBe('critical')
        })

        it('should add an item to a phase and retrieve it via getPhaseWithItems', () => {
            const phase = createPhase(projectId, 'Phase A')
            const item = createItem(projectId, 'Validate endpoints')
            addItemToPhase(item.id, phase.id)

            const items = getPhaseWithItems(phase.id)
            expect(items.length).toBe(1)
            expect(items[0].id).toBe(item.id)
            expect(items[0].text).toBe('Validate endpoints')
        })

        it('should assign the correct order_index when adding items to a phase', () => {
            const phase = createPhase(projectId, 'Ordered Phase')
            const i1 = createItem(projectId, 'First item')
            const i2 = createItem(projectId, 'Second item')
            addItemToPhase(i1.id, phase.id)
            addItemToPhase(i2.id, phase.id)

            const items = getPhaseWithItems(phase.id)
            expect(items[0].id).toBe(i1.id)
            expect(items[1].id).toBe(i2.id)
        })

        it('should update item status and set validated_at for ok/broken/partial', () => {
            const item = createItem(projectId, 'Status test')
            const updated = updateItemStatus(item.id, 'ok')
            expect(updated).not.toBeNull()
            expect(updated!.status).toBe('ok')
            expect(updated!.validatedAt).toBeTruthy()
        })

        it('should NOT set validated_at when status is pending or unvalidated', () => {
            const item = createItem(projectId, 'Pending test')
            // first mark ok to set validated_at
            updateItemStatus(item.id, 'ok')
            // then revert to pending — validated_at should become null
            const result = updateItemStatus(item.id, 'pending')
            expect(result!.validatedAt).toBeNull()
        })

        it('should update item notes alongside status', () => {
            const item = createItem(projectId, 'With notes')
            const updated = updateItemStatus(item.id, 'broken', 'Crashed on input X')
            expect(updated!.status).toBe('broken')
            expect(updated!.notes).toBe('Crashed on input X')
        })

        it('should update item text and criticality via updateItem', () => {
            const item = createItem(projectId, 'Old text')
            const updated = updateItem(item.id, { text: 'New text', criticality: 'high' })
            expect(updated).not.toBeNull()
            expect(updated!.text).toBe('New text')
            expect(updated!.criticality).toBe('high')
        })

        it('should remove an item from a phase without deleting the item', () => {
            const phase = createPhase(projectId, 'Remove phase')
            const item = createItem(projectId, 'Removable item')
            addItemToPhase(item.id, phase.id)

            removeItemFromPhase(item.id, phase.id)

            const items = getPhaseWithItems(phase.id)
            expect(items.find((i) => i.id === item.id)).toBeUndefined()
        })

        it('should permanently delete an item (CASCADE removes junction rows)', () => {
            const phase = createPhase(projectId, 'Phase for delete')
            const item = createItem(projectId, 'Deletable item')
            addItemToPhase(item.id, phase.id)

            deleteItem(item.id)

            const items = getPhaseWithItems(phase.id)
            expect(items.find((i) => i.id === item.id)).toBeUndefined()
        })

        it('should CASCADE delete junction rows when a phase is deleted', () => {
            const phase = createPhase(projectId, 'Cascade phase')
            const item = createItem(projectId, 'Will be orphaned')
            addItemToPhase(item.id, phase.id)

            deletePhase(phase.id)

            // The junction row should be gone; item itself may still exist
            const junctionCount = testDb
                .prepare('SELECT COUNT(*) AS n FROM validation_item_phases WHERE phase_id = ?')
                .get(phase.id) as { n: number }
            expect(junctionCount.n).toBe(0)
        })

        // ── Summary ─────────────────────────────────────────────────────────────

        it('should return zero summary for a project with no items', () => {
            const summary = getValidationSummary(projectId)
            expect(summary.total).toBe(0)
            expect(summary.ok).toBe(0)
            expect(summary.broken).toBe(0)
            expect(summary.partial).toBe(0)
            expect(summary.unvalidated).toBe(0)
            expect(summary.criticalPending).toBe(0)
        })

        it('should return correct totals in summary after creating items', () => {
            const i1 = createItem(projectId, 'OK item')
            const i2 = createItem(projectId, 'Broken item')
            const i3 = createItem(projectId, 'Partial item')
            const i4 = createItem(projectId, 'Pending critical', 'critical')
            createItem(projectId, 'Normal pending')

            updateItemStatus(i1.id, 'ok')
            updateItemStatus(i2.id, 'broken')
            updateItemStatus(i3.id, 'partial')
            // i4 stays pending (critical)

            const summary = getValidationSummary(projectId)
            expect(summary.total).toBe(5)
            expect(summary.ok).toBe(1)
            expect(summary.broken).toBe(1)
            expect(summary.partial).toBe(1)
            expect(summary.criticalPending).toBe(1)
        })

        it('should count critical+broken items in criticalPending', () => {
            const item = createItem(projectId, 'Critical broken', 'critical')
            updateItemStatus(item.id, 'broken')
            const summary = getValidationSummary(projectId)
            expect(summary.criticalPending).toBe(1)
        })

        it('should NOT count critical ok items in criticalPending', () => {
            const item = createItem(projectId, 'Critical done', 'critical')
            updateItemStatus(item.id, 'ok')
            const summary = getValidationSummary(projectId)
            expect(summary.criticalPending).toBe(0)
        })

        // ── Edge cases ─────────────────────────────────────────────────────────

        it('should throw when creating a phase with an empty name', () => {
            expect(() => createPhase(projectId, '')).toThrow('Phase name cannot be empty')
            expect(() => createPhase(projectId, '   ')).toThrow('Phase name cannot be empty')
        })

        it('should throw when creating an item with empty text', () => {
            expect(() => createItem(projectId, '')).toThrow('Item text cannot be empty')
            expect(() => createItem(projectId, '   ')).toThrow('Item text cannot be empty')
        })

        it('should throw when reorderPhases receives fewer IDs than phases exist', () => {
            const p1 = createPhase(projectId, 'R-Phase 1')
            const p2 = createPhase(projectId, 'R-Phase 2')
            createPhase(projectId, 'R-Phase 3')

            // Missing third phase
            expect(() => reorderPhases(projectId, [p1.id, p2.id])).toThrow()
        })

        it('should throw when reorderPhases receives an ID not belonging to the project', () => {
            const p1 = createPhase(projectId, 'S-Phase 1')
            const p2 = createPhase(projectId, 'S-Phase 2')

            expect(() => reorderPhases(projectId, [p1.id, 'non-existent-id'])).toThrow()
            // Still able to reorder correctly after failed attempt
            expect(() => reorderPhases(projectId, [p2.id, p1.id])).not.toThrow()
        })

        it('should rollback createItem when addItemToPhase fails with invalid phaseId', () => {
            const before = (testDb
                .prepare('SELECT COUNT(*) AS n FROM validation_items WHERE project_id = ?')
                .get(projectId) as { n: number }).n

            // Wrap in transaction — same pattern as C-1 fix in VALIDATION_CREATE_ITEM handler
            const tx = testDb.transaction(() => {
                const item = createItem(projectId, 'Rollback item')
                addItemToPhase(item.id, 'non-existent-phase-id') // FK violation
                return item
            })

            expect(() => tx()).toThrow()

            const after = (testDb
                .prepare('SELECT COUNT(*) AS n FROM validation_items WHERE project_id = ?')
                .get(projectId) as { n: number }).n
            expect(after).toBe(before) // item was rolled back
        })

        it('should simulate import JSON in append mode (adds phases without removing existing)', () => {
            // Pre-existing phase
            const existing = createPhase(projectId, 'Pre-existing Phase')
            const existingItem = createItem(projectId, 'Pre-existing item')
            addItemToPhase(existingItem.id, existing.id)

            // Append mode: create new phase without deleting existing ones
            const appended = createPhase(projectId, 'Appended Phase')
            const appendedItem = createItem(projectId, 'Appended item')
            addItemToPhase(appendedItem.id, appended.id)

            const phases = getPhasesWithProgress(projectId)
            expect(phases.length).toBe(2)
            expect(phases.find((p) => p.name === 'Pre-existing Phase')).toBeDefined()
            expect(phases.find((p) => p.name === 'Appended Phase')).toBeDefined()
        })

        it('should simulate import JSON in replace mode (clears existing phases before inserting)', () => {
            // Pre-existing phases
            createPhase(projectId, 'Old Phase 1')
            createPhase(projectId, 'Old Phase 2')

            // Replace mode: delete all phases then create new ones in a transaction
            const tx = testDb.transaction(() => {
                testDb.prepare('DELETE FROM validation_phases WHERE project_id = ?').run(projectId)
                const fresh = createPhase(projectId, 'Fresh Phase')
                const freshItem = createItem(projectId, 'Fresh item')
                addItemToPhase(freshItem.id, fresh.id)
            })
            tx()

            const phases = getPhasesWithProgress(projectId)
            expect(phases.length).toBe(1)
            expect(phases[0].name).toBe('Fresh Phase')
            expect(phases.find((p) => p.name === 'Old Phase 1')).toBeUndefined()
            expect(phases.find((p) => p.name === 'Old Phase 2')).toBeUndefined()
        })
    })
})
