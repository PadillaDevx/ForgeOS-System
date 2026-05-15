/**
 * @file database.ts
 * @description SQLite database connection singleton using better-sqlite3.
 * Manages database initialization, WAL mode configuration, and migration execution.
 * The database file is stored in the Electron userData directory.
 */

import Database from 'better-sqlite3'
import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

let db: Database.Database | null = null

/**
 * Returns the path to the SQLite database file in the user's app data directory.
 */
function getDatabasePath(): string {
    return path.join(app.getPath('userData'), 'devtrack.db')
}

/**
 * Returns the path to the migrations directory.
 * In development, resolves from the project root source directory.
 * In production, resolves relative to the compiled main process output.
 */
function getMigrationsDir(): string {
    if (app.isPackaged) {
        return path.join(__dirname, 'migrations')
    }
    return path.join(process.cwd(), 'electron', 'db', 'migrations')
}

/**
 * Returns true if the error indicates the schema change was already applied
 * (e.g. column already exists, table already exists). Used to handle legacy
 * databases that were migrated before the _migrations tracking table existed.
 */
function isSchemaAlreadyCurrentError(error: unknown): boolean {
    if (!(error instanceof Error)) return false
    const msg = error.message.toLowerCase()
    return msg.includes('duplicate column name') || msg.includes('already exists')
}

/**
 * Runs all SQL migration files found in the migrations directory, sorted alphabetically.
 * Tracks applied migrations in a _migrations table to avoid re-applying them.
 * Legacy databases (migrated before tracking existed) are handled gracefully via
 * schema-error detection.
 */
function runMigrations(database: Database.Database): void {
    const migrationsDir = getMigrationsDir()

    if (!fs.existsSync(migrationsDir)) {
        console.warn('[DB] Migrations directory not found:', migrationsDir)
        return
    }

    // Bootstrap the migrations tracking table
    database.exec(`
        CREATE TABLE IF NOT EXISTS _migrations (
            name TEXT PRIMARY KEY,
            applied_at TEXT NOT NULL
        )
    `)

    const applied = new Set(
        (database.prepare('SELECT name FROM _migrations').all() as { name: string }[]).map(
            (r) => r.name
        )
    )

    const recordMigration = database.prepare(
        'INSERT OR IGNORE INTO _migrations (name, applied_at) VALUES (?, ?)'
    )

    const migrationFiles = fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith('.sql'))
        .sort()

    for (const file of migrationFiles) {
        if (applied.has(file)) {
            continue
        }

        const filePath = path.join(migrationsDir, file)
        const sql = fs.readFileSync(filePath, 'utf-8')

        try {
            database.exec(sql)
            recordMigration.run(file, new Date().toISOString())
            console.log(`[DB] Migration applied: ${file}`)
        } catch (error) {
            if (isSchemaAlreadyCurrentError(error)) {
                // Schema was already updated by a prior run without tracking — backfill the record
                recordMigration.run(file, new Date().toISOString())
                console.log(`[DB] Migration skipped (schema already current): ${file}`)
            } else {
                console.error(`[DB] Failed to apply migration ${file}:`, error)
                throw error
            }
        }
    }
}

/**
 * Migrates existing projects from the legacy JSON flat-file to the SQLite projects table.
 * Only runs if `userData/projects.json` exists and the projects table is empty.
 * Renames the JSON file to `.bak` after a successful migration.
 */
function migrateProjectsFromJson(database: Database.Database): void {
    const jsonPath = path.join(app.getPath('userData'), 'projects.json')

    if (!fs.existsSync(jsonPath)) {
        return
    }

    const count = (
        database.prepare('SELECT COUNT(*) AS cnt FROM projects').get() as { cnt: number }
    ).cnt

    if (count > 0) {
        // Table already has data — skip to avoid duplicates
        return
    }

    let legacyProjects: Array<Record<string, unknown>>
    try {
        const raw = fs.readFileSync(jsonPath, 'utf-8')
        const parsed = JSON.parse(raw) as { projects?: unknown[] }
        legacyProjects = Array.isArray(parsed.projects) ? (parsed.projects as Array<Record<string, unknown>>) : []
    } catch (error) {
        console.warn('[DB] Failed to read projects.json for migration:', error)
        return
    }

    if (legacyProjects.length === 0) {
        return
    }

    const insert = database.prepare(`
        INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
        VALUES (@id, @name, @description, @status, @color, @icon, @tags, @repo_name, @created_at, @updated_at)
    `)

    const now = new Date().toISOString()

    const migrate = database.transaction(() => {
        for (const p of legacyProjects) {
            insert.run({
                id: (p.id as string | undefined) ?? crypto.randomUUID(),
                name: (p.name as string | undefined) ?? 'Untitled',
                description: (p.description as string | undefined) ?? '',
                status: 'active',
                color: '#6366f1',
                icon: 'Code',
                tags: '[]',
                repo_name: (p.repoFullName as string | undefined) ?? null,
                created_at: (p.createdAt as string | undefined) ?? now,
                updated_at: now,
            })
        }
    })

    try {
        migrate()
        console.log(`[DB] Migrated ${legacyProjects.length} project(s) from projects.json`)
    } catch (error) {
        // Leave the JSON file intact so the user can recover data manually
        console.error('[DB] Failed to migrate projects.json, skipping:', error)
        return
    }

    try {
        fs.renameSync(jsonPath, `${jsonPath}.bak`)
        console.log('[DB] Renamed projects.json to projects.json.bak')
    } catch (error) {
        console.warn('[DB] Could not rename projects.json:', error)
    }
}

/**
 * Initializes the SQLite database: opens connection, enables WAL mode, runs migrations.
 * Must be called once from the Electron main process after app is ready.
 */
export function initDatabase(): void {
    if (db) {
        console.warn('[DB] Database already initialized')
        return
    }

    const dbPath = getDatabasePath()
    console.log('[DB] Opening database at:', dbPath)

    db = new Database(dbPath)

    // Enable Write-Ahead Logging for better concurrent read performance
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    runMigrations(db)
    migrateProjectsFromJson(db)

    console.log('[DB] Database initialized successfully')
}

/**
 * Returns the active database instance.
 * Throws if the database has not been initialized via initDatabase().
 */
export function getDb(): Database.Database {
    if (!db) {
        throw new Error('[DB] Database not initialized. Call initDatabase() first.')
    }
    return db
}

/**
 * Closes the database connection. Should be called on app quit.
 */
export function closeDatabase(): void {
    if (db) {
        db.close()
        db = null
        console.log('[DB] Database connection closed')
    }
}
