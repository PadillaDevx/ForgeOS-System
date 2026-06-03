/**
 * github-cache.ts
 *
 * Caché SQLite local para repositorios e issues de GitHub.
 * Provee fallback offline cuando la API REST está inaccesible.
 */

import { getDb } from '../db/database'
import type { GitHubRepo, GitHubIssue } from '../../src/types/github.types'

/** Inserta o actualiza un repositorio en la caché local. */
export function upsertRepoCache(repo: GitHubRepo): void {
    const db = getDb()
    db.prepare(`
        INSERT OR REPLACE INTO repo_cache (full_name, data, cached_at)
        VALUES (@full_name, @data, @cached_at)
    `).run({
        full_name: repo.full_name,
        data: JSON.stringify(repo),
        cached_at: new Date().toISOString(),
    })
}

/** Devuelve todos los repositorios cacheados, más recientes primero. */
export function getRepoCache(): GitHubRepo[] {
    const db = getDb()
    const rows = db.prepare('SELECT data FROM repo_cache ORDER BY cached_at DESC').all() as {
        data: string
    }[]
    return rows.map((r) => JSON.parse(r.data) as GitHubRepo)
}

/** Borra toda la caché de repositorios. */
export function clearRepoCache(): void {
    getDb().prepare('DELETE FROM repo_cache').run()
}

/** Inserta o actualiza un issue en la caché local. */
export function upsertIssueCache(issue: GitHubIssue): void {
    const db = getDb()
    db.prepare(`
        INSERT OR REPLACE INTO issue_cache (id, repo_name, data, cached_at)
        VALUES (@id, @repo_name, @data, @cached_at)
    `).run({
        id: String(issue.id),
        repo_name: issue.repository_full_name,
        data: JSON.stringify(issue),
        cached_at: new Date().toISOString(),
    })
}

/** Devuelve los issues cacheados de un repositorio. */
export function getIssueCache(repoName: string): GitHubIssue[] {
    const db = getDb()
    const rows = db
        .prepare('SELECT data FROM issue_cache WHERE repo_name = ? ORDER BY cached_at DESC')
        .all(repoName) as { data: string }[]
    return rows.map((r) => JSON.parse(r.data) as GitHubIssue)
}
