/**
 * github.ipc.ts
 *
 * Handlers IPC para la API REST de GitHub (repositorios, issues, usuario autenticado).
 * Incluye caché SQLite local como fallback offline mediante las tablas repo_cache e issue_cache.
 * Los handlers de GitHub Projects v2 (GraphQL) se encuentran en github-projects.ipc.ts.
 */

import { ipcMain } from 'electron'
import { Octokit } from '@octokit/rest'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import { getDb } from '../db/database'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { GitHubRepo, GitHubIssue, GitHubUser } from '../../src/types/github.types'
import { getSessionToken, setSessionToken } from './session-token'

/**
 * Creates an authenticated Octokit instance using the stored token.
 */
function createOctokit(token: string): Octokit {
    return new Octokit({ auth: token })
}

/**
 * Upserts a repository into the local cache.
 */
function upsertRepoCache(repo: GitHubRepo): void {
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

/**
 * Retrieves all cached repositories.
 */
function getRepoCache(): GitHubRepo[] {
    const db = getDb()
    const rows = db.prepare('SELECT data FROM repo_cache ORDER BY cached_at DESC').all() as {
        data: string
    }[]
    return rows.map((r) => JSON.parse(r.data) as GitHubRepo)
}

/**
 * Upserts an issue into the local cache.
 */
function upsertIssueCache(issue: GitHubIssue): void {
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

/**
 * Retrieves cached issues for a repository.
 */
function getIssueCache(repoName: string): GitHubIssue[] {
    const db = getDb()
    const rows = db
        .prepare('SELECT data FROM issue_cache WHERE repo_name = ? ORDER BY cached_at DESC')
        .all(repoName) as { data: string }[]
    return rows.map((r) => JSON.parse(r.data) as GitHubIssue)
}

/**
 * Fetches the authenticated user's GitHub repositories with local cache fallback.
 */
async function handleGetRepos(): Promise<IpcResponse<GitHubRepo[]>> {
    try {
        const token = getSessionToken()
        if (!token) {
            return { success: false, error: 'Not authenticated. Please log in first.' }
        }

        const octokit = createOctokit(token)

        // Paginate through all pages to fetch every repository the user has access to.
        const allRepoData = await octokit.paginate(octokit.repos.listForAuthenticatedUser, {
            visibility: 'all',
            affiliation: 'owner,collaborator,organization_member',
            sort: 'updated',
            per_page: 100,
        })

        const repos: GitHubRepo[] = allRepoData.map((repo) => ({
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            description: repo.description ?? null,
            stargazers_count: repo.stargazers_count,
            updated_at: repo.updated_at ?? new Date().toISOString(),
            pushed_at: repo.pushed_at ?? null,
            open_issues_count: repo.open_issues_count,
            language: repo.language ?? null,
            forks_count: repo.forks_count ?? 0,
            private: repo.private ?? false,
            html_url: repo.html_url,
            owner: { login: repo.owner.login },
        }))

        // Clear stale cache so we always reflect the current account/scope state.
        const db = getDb()
        db.prepare('DELETE FROM repo_cache').run()
        for (const repo of repos) {
            upsertRepoCache(repo)
        }

        return { success: true, data: repos }
    } catch (error) {
        console.error('[GitHub] handleGetRepos failed:', error)
        try {
            const cached = getRepoCache()
            if (cached.length > 0) {
                return { success: true, data: cached, cached: true }
            }
        } catch {
            // DB not yet initialized or unavailable — skip cache fallback
        }

        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error fetching repositories',
        }
    }
}

/**
 * Fetches open issues for a specific GitHub repository with local cache fallback.
 */
async function handleGetIssues(
    owner: string,
    repo: string
): Promise<IpcResponse<GitHubIssue[]>> {
    try {
        const token = getSessionToken()
        if (!token) {
            return { success: false, error: 'Not authenticated. Please log in first.' }
        }

        const octokit = createOctokit(token)
        const response = await octokit.issues.listForRepo({
            owner,
            repo,
            state: 'open',
            per_page: 50,
        })

        const repoFullName = `${owner}/${repo}`
        const issues: GitHubIssue[] = response.data
            .filter((issue) => !issue.pull_request)
            .map((issue) => ({
                id: issue.id,
                number: issue.number,
                title: issue.title,
                body: issue.body ?? null,
                state: issue.state as 'open' | 'closed',
                labels: issue.labels.map((label) =>
                    typeof label === 'string'
                        ? { id: 0, name: label, color: '000000', description: null }
                        : {
                            id: label.id ?? 0,
                            name: label.name ?? '',
                            color: label.color ?? '000000',
                            description: label.description ?? null,
                        }
                ),
                created_at: issue.created_at,
                updated_at: issue.updated_at,
                html_url: issue.html_url,
                repository_full_name: repoFullName,
            }))

        for (const issue of issues) {
            upsertIssueCache(issue)
        }

        return { success: true, data: issues }
    } catch (error) {
        const repoFullName = `${owner}/${repo}`
        try {
            const cached = getIssueCache(repoFullName)
            if (cached.length > 0) {
                return { success: true, data: cached, cached: true }
            }
        } catch {
            // DB not yet initialized or unavailable — skip cache fallback
        }

        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error fetching issues',
        }
    }
}

/**
 * Fetches the authenticated GitHub user's profile.
 */
async function handleGetUser(): Promise<IpcResponse<GitHubUser>> {
    try {
        const token = getSessionToken()
        if (!token) {
            return { success: false, error: 'Not authenticated. Please log in first.' }
        }

        const octokit = createOctokit(token)
        const response = await octokit.users.getAuthenticated()

        const user: GitHubUser = {
            login: response.data.login,
            name: response.data.name ?? null,
            avatar_url: response.data.avatar_url,
            html_url: response.data.html_url,
        }

        setSessionToken(token)

        return { success: true, data: user }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error fetching user',
        }
    }
}

/**
 * Fetches unread GitHub notifications for the authenticated user.
 */
async function handleGetNotifications(): Promise<IpcResponse<import('../../src/types/github.types').GitHubNotification[]>> {
    try {
        const token = getSessionToken()
        if (!token) {
            return { success: false, error: 'Not authenticated.' }
        }

        const octokit = createOctokit(token)
        const response = await octokit.activity.listNotificationsForAuthenticatedUser({
            all: false,
            per_page: 30,
        })

        const notifications = response.data.map((n) => ({
            id: n.id,
            subject: {
                title: n.subject.title,
                type: n.subject.type as import('../../src/types/github.types').GitHubNotification['subject']['type'],
                url: n.subject.url ?? null,
                latest_comment_url: n.subject.latest_comment_url ?? null,
            },
            repository: {
                full_name: n.repository.full_name,
                html_url: n.repository.html_url,
            },
            reason: n.reason,
            unread: n.unread,
            updated_at: n.updated_at,
            url: n.url,
        }))

        return { success: true, data: notifications }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error fetching notifications',
        }
    }
}

/**
 * Marks all notifications as read for the authenticated user.
 */
async function handleMarkAllNotificationsRead(): Promise<IpcResponse<void>> {
    try {
        const token = getSessionToken()
        if (!token) {
            return { success: false, error: 'Not authenticated.' }
        }

        const octokit = createOctokit(token)
        await octokit.activity.markNotificationsAsRead()

        return { success: true, data: undefined }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error marking notifications',
        }
    }
}

/**
 * Registra los handlers IPC de la API REST de GitHub en el proceso principal.
 */
export function registerGithubHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_REPOS, () => handleGetRepos())
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_ISSUES, (_, owner: string, repo: string) =>
        handleGetIssues(owner, repo)
    )
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_USER, () => handleGetUser())
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_NOTIFICATIONS, () => handleGetNotifications())
    ipcMain.handle(IPC_CHANNELS.GITHUB_MARK_ALL_NOTIFICATIONS_READ, () =>
        handleMarkAllNotificationsRead()
    )
}

// ─── EOF ──────────────────────────────────────────────────────────────────────

