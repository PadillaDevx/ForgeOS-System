/**
 * @file sessions.queries.ts
 * @description SQLite query functions for the work_sessions table.
 * All queries use parameterized statements to prevent SQL injection.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type { WorkSession, SessionStatus } from '../../../src/types/session.types'

interface CreateSessionInput {
    repo_name: string
    issue_id: number
    issue_title: string
    github_login?: string
    projectId?: string
    issues?: { number: number; title: string }[]
}

interface UpdateSessionInput {
    ended_at?: string
    duration_ms?: number
    status?: SessionStatus
    result_note?: string
}

/**
 * Creates a new work session in the database.
 * Returns the created session with a generated UUID.
 */
export function createSession(input: CreateSessionInput): WorkSession {
    const db = getDb()
    const id = randomUUID()
    const started_at = new Date().toISOString()
    const github_login = input.github_login ?? ''
    const project_id = input.projectId ?? null

    const stmt = db.prepare(`
    INSERT INTO work_sessions (id, repo_name, issue_id, issue_title, started_at, status, github_login, project_id, issues_json)
    VALUES (@id, @repo_name, @issue_id, @issue_title, @started_at, 'activa', @github_login, @project_id, @issues_json)
  `)

    const issues_json = input.issues && input.issues.length > 0 ? JSON.stringify(input.issues) : null

    stmt.run({
        id,
        repo_name: input.repo_name,
        issue_id: input.issue_id,
        issue_title: input.issue_title,
        started_at,
        github_login,
        project_id,
        issues_json,
    })

    return getSessionById(id) as WorkSession
}

const ALLOWED_UPDATE_COLUMNS: ReadonlyArray<keyof UpdateSessionInput> = [
    'ended_at',
    'duration_ms',
    'status',
    'result_note',
]

/**
 * Updates an existing work session by ID with the provided fields.
 * Only columns in ALLOWED_UPDATE_COLUMNS are accepted to prevent SQL injection.
 */
export function updateSession(id: string, input: UpdateSessionInput): WorkSession | null {
    const db = getDb()

    const fields = ALLOWED_UPDATE_COLUMNS
        .filter((key) => key in input && input[key] !== undefined)
        .map((key) => `${key} = @${key}`)
        .join(', ')

    if (!fields) return getSessionById(id)

    const stmt = db.prepare(`UPDATE work_sessions SET ${fields} WHERE id = @id`)
    stmt.run({ id, ...input })

    return getSessionById(id)
}

/**
 * Retrieves a single work session by its ID.
 */
export function getSessionById(id: string): WorkSession | null {
    const db = getDb()
    const stmt = db.prepare('SELECT * FROM work_sessions WHERE id = ?')
    return (stmt.get(id) as WorkSession | undefined) ?? null
}

/**
 * Retrieves all work sessions for a specific repository, sorted by start time descending.
 */
export function getSessionsByRepo(repoName: string): WorkSession[] {
    const db = getDb()
    const stmt = db.prepare(
        'SELECT * FROM work_sessions WHERE repo_name = ? ORDER BY started_at DESC'
    )
    return stmt.all(repoName) as WorkSession[]
}

/**
 * Retrieves all work sessions, optionally filtered by GitHub login, sorted by start time descending.
 */
export function getAllSessions(githubLogin?: string): WorkSession[] {
    const db = getDb()
    if (githubLogin) {
        const stmt = db.prepare(
            'SELECT * FROM work_sessions WHERE github_login = ? ORDER BY started_at DESC'
        )
        return stmt.all(githubLogin) as WorkSession[]
    }
    const stmt = db.prepare('SELECT * FROM work_sessions ORDER BY started_at DESC')
    return stmt.all() as WorkSession[]
}

/**
 * Returns the currently active session (status = 'activa'), optionally filtered by GitHub login.
 */
export function getActiveSession(githubLogin?: string): WorkSession | null {
    const db = getDb()
    if (githubLogin) {
        const stmt = db.prepare(
            "SELECT * FROM work_sessions WHERE status = 'activa' AND github_login = ? LIMIT 1"
        )
        return (stmt.get(githubLogin) as WorkSession | undefined) ?? null
    }
    const stmt = db.prepare("SELECT * FROM work_sessions WHERE status = 'activa' LIMIT 1")
    return (stmt.get() as WorkSession | undefined) ?? null
}

/**
 * Retrieves all work sessions associated with a specific project, sorted by start time descending.
 */
export function getSessionsByProject(projectId: string): WorkSession[] {
    const db = getDb()
    const stmt = db.prepare(
        'SELECT * FROM work_sessions WHERE project_id = ? ORDER BY started_at DESC'
    )
    return stmt.all(projectId) as WorkSession[]
}

/**
 * Elimina una sesión de trabajo específica por su ID.
 * No permite eliminar sesiones activas.
 */
export function deleteSession(id: string): boolean {
    const db = getDb()
    const result = db.prepare(
        "DELETE FROM work_sessions WHERE id = ? AND status != 'activa'"
    ).run(id)
    return result.changes > 0
}

/**
 * Elimina todas las sesiones de trabajo que no están activas,
 * opcionalmente filtradas por usuario de GitHub.
 * Retorna el número de sesiones eliminadas.
 */
export function clearAllSessions(githubLogin?: string): number {
    const db = getDb()
    if (githubLogin) {
        const result = db.prepare(
            "DELETE FROM work_sessions WHERE github_login = ? AND status != 'activa'"
        ).run(githubLogin)
        return result.changes
    }
    const result = db.prepare("DELETE FROM work_sessions WHERE status != 'activa'").run()
    return result.changes
}
