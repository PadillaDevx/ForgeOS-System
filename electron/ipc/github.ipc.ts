/**
 * @file github.ipc.ts
 * @description IPC handlers for GitHub API calls (repositories, issues, authenticated user).
 * Includes local SQLite cache fallback for offline usage via repo_cache and issue_cache tables.
 */

import { ipcMain } from 'electron'
import { Octokit } from '@octokit/rest'
import { graphql } from '@octokit/graphql'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import { getDb } from '../db/database'
import type { IpcResponse } from '../../src/types/ipc.types'
import type { GitHubRepo, GitHubIssue, GitHubUser, GitHubProject, GitHubProjectBoard, GitHubProjectItem, GitHubProjectItemContentType, GitHubProjectItemState } from '../../src/types/github.types'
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
        const cached = getRepoCache()
        if (cached.length > 0) {
            return { success: true, data: cached, cached: true }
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
        const cached = getIssueCache(repoFullName)
        if (cached.length > 0) {
            return { success: true, data: cached, cached: true }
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
 * Registers all GitHub API IPC handlers with the main process.
 */
export function registerGithubHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_REPOS, () => handleGetRepos())
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_ISSUES, (_, owner: string, repo: string) =>
        handleGetIssues(owner, repo)
    )
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_USER, () => handleGetUser())
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_PROJECTS, () => handleGetProjects())
    ipcMain.handle(IPC_CHANNELS.GITHUB_CREATE_PROJECT, (_, title: string, description?: string) =>
        handleCreateProject(title, description)
    )
    ipcMain.handle(IPC_CHANNELS.GITHUB_CLOSE_PROJECT, (_, projectId: string) =>
        handleSetProjectClosed(projectId, true)
    )
    ipcMain.handle(IPC_CHANNELS.GITHUB_REOPEN_PROJECT, (_, projectId: string) =>
        handleSetProjectClosed(projectId, false)
    )
    ipcMain.handle(IPC_CHANNELS.GITHUB_GET_PROJECT_ITEMS, (_, projectId: string) =>
        handleGetProjectItems(projectId)
    )
    ipcMain.handle(
        IPC_CHANNELS.GITHUB_UPDATE_PROJECT_ITEM_STATUS,
        (_, projectId: string, itemId: string, fieldId: string, optionId: string | null) =>
            handleUpdateProjectItemStatus(projectId, itemId, fieldId, optionId)
    )
}

// ─── GitHub Projects v2 (GraphQL) ─────────────────────────────────────────────

interface GqlProjectsResponse {
    viewer: {
        id: string
        projectsV2: {
            nodes: Array<{
                id: string
                number: number
                title: string
                shortDescription: string | null
                url: string
                closed: boolean
                updatedAt: string
                readme: string | null
            }>
        }
    }
}

interface GqlCreateProjectResponse {
    createProjectV2: {
        projectV2: {
            id: string
            number: number
            title: string
            url: string
            closed: boolean
            updatedAt: string
        }
    }
}

interface GqlUpdateProjectResponse {
    updateProjectV2: {
        projectV2: {
            id: string
            closed: boolean
        }
    }
}

async function handleGetProjects(): Promise<IpcResponse<GitHubProject[]>> {
    try {
        const token = getSessionToken()
        if (!token) return { success: false, error: 'Not authenticated' }

        const authedGraphql = graphql.defaults({ headers: { authorization: `token ${token}` } })

        const data = await authedGraphql<GqlProjectsResponse>(`
            query {
                viewer {
                    id
                    projectsV2(first: 50) {
                        nodes {
                            id
                            number
                            title
                            shortDescription
                            url
                            closed
                            updatedAt
                            readme
                        }
                    }
                }
            }
        `)

        const projects: GitHubProject[] = data.viewer.projectsV2.nodes.map((n) => ({
            id: n.id,
            number: n.number,
            title: n.title,
            shortDescription: n.shortDescription,
            url: n.url,
            closed: n.closed,
            updatedAt: n.updatedAt,
            readme: n.readme,
        }))

        return { success: true, data: projects }
    } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
}

async function handleCreateProject(title: string, description?: string): Promise<IpcResponse<GitHubProject>> {
    try {
        const token = getSessionToken()
        if (!token) return { success: false, error: 'Not authenticated' }

        const authedGraphql = graphql.defaults({ headers: { authorization: `token ${token}` } })

        // Primero se obtiene el node ID del viewer requerido por createProjectV2
        const viewerData = await authedGraphql<{ viewer: { id: string } }>(`query { viewer { id } }`)
        const ownerId = viewerData.viewer.id

        const data = await authedGraphql<GqlCreateProjectResponse>(`
            mutation CreateProject($ownerId: ID!, $title: String!) {
                createProjectV2(input: { ownerId: $ownerId, title: $title }) {
                    projectV2 {
                        id
                        number
                        title
                        url
                        closed
                        updatedAt
                    }
                }
            }
        `, { ownerId, title })

        const p = data.createProjectV2.projectV2
        const project: GitHubProject = {
            id: p.id,
            number: p.number,
            title: p.title,
            shortDescription: description ?? null,
            url: p.url,
            closed: p.closed,
            updatedAt: p.updatedAt,
            readme: null,
        }

        // Si se proporcionó descripción, se actualiza mediante una segunda mutación
        if (description) {
            try {
                await authedGraphql<GqlUpdateProjectResponse>(`
                    mutation UpdateProjectDesc($projectId: ID!, $shortDescription: String!) {
                        updateProjectV2(input: { projectId: $projectId, shortDescription: $shortDescription }) {
                            projectV2 { id closed }
                        }
                    }
                `, { projectId: p.id, shortDescription: description })
            } catch {
                // la actualización de descripción es best-effort, el proyecto ya fue creado
            }
        }

        return { success: true, data: project }
    } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
}

// ─── Raw GQL types for project items ──────────────────────────────────────────

interface GqlProjectItemsRawField {
    id?: string
    name?: string
    options?: Array<{ id: string; name: string; color: string }>
}

interface GqlProjectItemsRawFieldValue {
    name?: string
    optionId?: string
    field?: { name?: string }
}

interface GqlProjectItemsRawContent {
    __typename?: string
    title?: string
    number?: number
    state?: string
    url?: string
    merged?: boolean
    body?: string
    repository?: { nameWithOwner: string }
}

interface GqlProjectItemsResponse {
    node: {
        fields: { nodes: GqlProjectItemsRawField[] }
        items: {
            nodes: Array<{
                id: string
                fieldValues: { nodes: GqlProjectItemsRawFieldValue[] }
                content: GqlProjectItemsRawContent
            }>
        }
    }
}

/**
 * Fetches all items for a GitHub Project v2 and groups them by Status column.
 */
async function handleGetProjectItems(projectId: string): Promise<IpcResponse<GitHubProjectBoard>> {
    try {
        const token = getSessionToken()
        if (!token) return { success: false, error: 'Not authenticated' }

        const authedGraphql = graphql.defaults({ headers: { authorization: `token ${token}` } })

        const data = await authedGraphql<GqlProjectItemsResponse>(`
            query GetProjectItems($id: ID!) {
                node(id: $id) {
                    ... on ProjectV2 {
                        fields(first: 20) {
                            nodes {
                                ... on ProjectV2SingleSelectField {
                                    id
                                    name
                                    options {
                                        id
                                        name
                                        color
                                    }
                                }
                            }
                        }
                        items(first: 100) {
                            nodes {
                                id
                                fieldValues(first: 10) {
                                    nodes {
                                        ... on ProjectV2ItemFieldSingleSelectValue {
                                            name
                                            optionId
                                            field {
                                                ... on ProjectV2SingleSelectField {
                                                    name
                                                }
                                            }
                                        }
                                    }
                                }
                                content {
                                    __typename
                                    ... on Issue {
                                        title
                                        number
                                        state
                                        url
                                        repository { nameWithOwner }
                                    }
                                    ... on PullRequest {
                                        title
                                        number
                                        state
                                        merged
                                        url
                                        repository { nameWithOwner }
                                    }
                                    ... on DraftIssue {
                                        title
                                        body
                                    }
                                }
                            }
                        }
                    }
                }
            }
        `, { id: projectId })

        // Buscar el campo de selección única "Status"
        const statusField = data.node.fields.nodes.find(
            (f) => f.name?.toLowerCase() === 'status' && Array.isArray(f.options)
        )
        const statusOptions = statusField?.options ?? []

        // Mapear los items crudos al tipo GitHubProjectItem
        const allItems: GitHubProjectItem[] = data.node.items.nodes.map((raw) => {
            const content = raw.content
            const type = (content.__typename ?? 'DraftIssue') as GitHubProjectItemContentType

            const statusValue = raw.fieldValues.nodes.find(
                (fv) => fv.field?.name?.toLowerCase() === 'status'
            )

            let state: GitHubProjectItemState | null = null
            if (type === 'Issue') {
                state = content.state === 'CLOSED' ? 'closed' : 'open'
            } else if (type === 'PullRequest') {
                state = content.merged ? 'merged' : content.state === 'CLOSED' ? 'closed' : 'open'
            }

            return {
                id: raw.id,
                type,
                title: content.title ?? '(untitled)',
                number: content.number ?? null,
                state,
                url: content.url ?? null,
                repoName: content.repository?.nameWithOwner ?? null,
                statusName: statusValue?.name ?? null,
                statusOptionId: statusValue?.optionId ?? null,
            }
        })

        const board: GitHubProjectBoard = {
            fieldId: statusField?.id ?? '',
            columns: statusOptions.map((opt) => ({
                option: opt,
                items: allItems.filter((item) => item.statusOptionId === opt.id),
            })),
            noStatus: allItems.filter((item) => item.statusOptionId === null),
        }

        return { success: true, data: board }
    } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
}

/**
 * Moves a project item to a new Status column. Pass null as optionId to clear the field (No Status).
 */
async function handleUpdateProjectItemStatus(
    projectId: string,
    itemId: string,
    fieldId: string,
    optionId: string | null
): Promise<IpcResponse<void>> {
    try {
        const token = getSessionToken()
        if (!token) return { success: false, error: 'Not authenticated' }

        const authedGraphql = graphql.defaults({ headers: { authorization: `token ${token}` } })

        if (optionId === null) {
            await authedGraphql(`
                mutation ClearItemStatus($projectId: ID!, $itemId: ID!, $fieldId: ID!) {
                    clearProjectV2ItemFieldValue(input: {
                        projectId: $projectId
                        itemId: $itemId
                        fieldId: $fieldId
                    }) {
                        projectV2Item { id }
                    }
                }
            `, { projectId, itemId, fieldId })
        } else {
            await authedGraphql(`
                mutation UpdateItemStatus($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
                    updateProjectV2ItemFieldValue(input: {
                        projectId: $projectId
                        itemId: $itemId
                        fieldId: $fieldId
                        value: { singleSelectOptionId: $optionId }
                    }) {
                        projectV2Item { id }
                    }
                }
            `, { projectId, itemId, fieldId, optionId })
        }

        return { success: true }
    } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
}

async function handleSetProjectClosed(projectId: string, closed: boolean): Promise<IpcResponse<void>> {
    try {
        const token = getSessionToken()
        if (!token) return { success: false, error: 'Not authenticated' }

        const authedGraphql = graphql.defaults({ headers: { authorization: `token ${token}` } })

        await authedGraphql<GqlUpdateProjectResponse>(`
            mutation SetProjectClosed($projectId: ID!, $closed: Boolean!) {
                updateProjectV2(input: { projectId: $projectId, closed: $closed }) {
                    projectV2 { id closed }
                }
            }
        `, { projectId, closed })

        return { success: true }
    } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
}
