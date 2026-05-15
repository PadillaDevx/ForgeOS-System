/**
 * @file projects.queries.ts
 * @description SQLite query functions for the projects table.
 * All queries use parameterized statements to prevent SQL injection.
 */

import { randomUUID } from 'crypto'
import { getDb } from '../database'
import type { Project, ProjectStatus, ProjectWithProgress, CreateProjectInput } from '../../../src/types/project.types'

// ─── Internal helpers ────────────────────────────────────────────────────────

/**
 * Deserializes a raw SQLite row into a typed Project object.
 * Explicitly maps snake_case column names to camelCase interface properties
 * to prevent silent undefined fields at runtime.
 */
function deserializeProject(row: Record<string, unknown>): Project {
    return {
        id:          row.id          as string,
        name:        row.name        as string,
        description: row.description as string,
        status:      row.status      as ProjectStatus,
        color:       row.color       as string,
        icon:        row.icon        as string,
        tags:        JSON.parse((row.tags as string | null) ?? '[]') as string[],
        repoName:    (row.repo_name  as string | null) ?? null,
        createdAt:   row.created_at  as string,
        updatedAt:   row.updated_at  as string,
    }
}

// ─── Allowed update columns whitelist ────────────────────────────────────────

const ALLOWED_UPDATE_COLUMNS: ReadonlyArray<keyof Omit<Project, 'id' | 'createdAt'>> = [
    'name',
    'description',
    'status',
    'color',
    'icon',
    'tags',
    'repoName',
    'updatedAt',
]

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Returns all projects ordered by creation date descending.
 */
export function listProjects(): Project[] {
    const db = getDb()
    const rows = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all() as Record<string, unknown>[]
    return rows.map(deserializeProject)
}

/**
 * Returns a single project by its UUID, or null if not found.
 */
export function getProjectById(id: string): Project | null {
    const db = getDb()
    const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Record<string, unknown> | undefined
    return row ? deserializeProject(row) : null
}

/**
 * Creates a new project row with the provided input.
 * Returns the newly created project.
 */
export function createProject(input: CreateProjectInput): Project {
    const db = getDb()
    const id = randomUUID()
    const now = new Date().toISOString()

    db.prepare(`
        INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
        VALUES (@id, @name, @description, @status, @color, @icon, @tags, @repo_name, @created_at, @updated_at)
    `).run({
        id,
        name: input.name,
        description: input.description ?? '',
        status: input.status ?? 'active',
        color: input.color ?? '#6366f1',
        icon: input.icon ?? 'Code',
        tags: JSON.stringify(input.tags ?? []),
        repo_name: input.repoName ?? null,
        created_at: now,
        updated_at: now,
    })

    return getProjectById(id) as Project
}

/**
 * Updates an existing project with the provided patch fields.
 * Only columns in ALLOWED_UPDATE_COLUMNS are accepted.
 * Returns the updated project, or null if the project does not exist.
 */
export function updateProject(id: string, patch: Partial<Omit<Project, 'id' | 'createdAt'>>): Project | null {
    const db = getDb()

    // Map camelCase patch keys to DB column names
    const columnMap: Record<string, string> = {
        name: 'name',
        description: 'description',
        status: 'status',
        color: 'color',
        icon: 'icon',
        tags: 'tags',
        repoName: 'repo_name',
        updatedAt: 'updated_at',
    }

    const patchWithTimestamp = { ...patch, updatedAt: new Date().toISOString() }

    const setClauses = ALLOWED_UPDATE_COLUMNS
        .filter((key) => key in patchWithTimestamp && patchWithTimestamp[key] !== undefined)
        .map((key) => `${columnMap[key]} = @${key}`)
        .join(', ')

    if (!setClauses) return getProjectById(id)

    // Serialize tags array if present
    const params: Record<string, unknown> = { id }
    for (const key of ALLOWED_UPDATE_COLUMNS) {
        if (key in patchWithTimestamp && patchWithTimestamp[key] !== undefined) {
            params[key] = key === 'tags'
                ? JSON.stringify(patchWithTimestamp[key] as string[])
                : patchWithTimestamp[key]
        }
    }

    db.prepare(`UPDATE projects SET ${setClauses} WHERE id = @id`).run(params)

    return getProjectById(id)
}

/**
 * Sets the project status to 'archived'.
 * Returns the archived project, or null if not found.
 */
export function archiveProject(id: string): Project | null {
    return updateProject(id, { status: 'archived' as ProjectStatus })
}

/**
 * Permanently deletes a project by ID.
 * Returns true if a row was deleted, false if the project did not exist.
 */
export function deleteProject(id: string): boolean {
    const db = getDb()
    const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id)
    return result.changes > 0
}

/**
 * Returns a project enriched with its validation progress (total items, ok items).
 * When the validation_items table does not yet exist (Feature 1, no validation tables),
 * the progress counts default to 0.
 */
export function getProjectWithValidationProgress(id: string): ProjectWithProgress | null {
    const db = getDb()

    const project = getProjectById(id)
    if (!project) return null

    // Check if the validation_items table exists yet (created in a later feature)
    const tableExists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='validation_items'`)
        .get()

    if (!tableExists) {
        return { ...project, validationProgress: { total: 0, ok: 0 } }
    }

    const progress = db.prepare(`
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'ok' THEN 1 ELSE 0 END) AS ok
        FROM validation_items
        WHERE project_id = ?
    `).get(id) as { total: number; ok: number } | undefined

    return {
        ...project,
        validationProgress: {
            total: progress?.total ?? 0,
            ok: progress?.ok ?? 0,
        },
    }
}

/**
 * Returns all projects enriched with validation progress, ordered by created_at desc.
 * Uses a single JOIN query when the validation_items table exists to avoid N+1 queries.
 * Falls back to a simple list with zeroed progress counters when the table is absent
 * (created in a later feature).
 */
export function listProjectsWithProgress(): ProjectWithProgress[] {
    const db = getDb()

    // Check once whether the validation_items table exists (created in a later feature)
    const tableExists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='validation_items'`)
        .get()

    if (!tableExists) {
        return listProjects().map((p) => ({ ...p, validationProgress: { total: 0, ok: 0 } }))
    }

    // Single JOIN query: fetch all projects + aggregated progress in one round-trip
    const rows = db.prepare(`
        SELECT
            p.*,
            COUNT(vi.id)                                        AS vi_total,
            SUM(CASE WHEN vi.status = 'ok' THEN 1 ELSE 0 END)  AS vi_ok
        FROM projects p
        LEFT JOIN validation_items vi ON vi.project_id = p.id
        GROUP BY p.id
        ORDER BY p.created_at DESC
    `).all() as Record<string, unknown>[]

    return rows.map((row) => ({
        ...deserializeProject(row),
        validationProgress: {
            total: Number(row.vi_total) || 0,
            ok:    Number(row.vi_ok)    || 0,
        },
    }))
}
