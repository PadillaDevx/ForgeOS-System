/**
 * github-projects.ipc.ts
 *
 * Handlers IPC para GitHub Projects v2 (API GraphQL).
 * Gestiona consulta, creación, cierre/reapertura e ítems de proyectos de GitHub.
 * Complementa a github.ipc.ts que maneja la API REST (repos, issues, usuario).
 */

import { ipcMain } from 'electron'
import { graphql } from '@octokit/graphql'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import type {
    GitHubProject,
    GitHubProjectBoard,
    GitHubProjectItem,
    GitHubProjectItemContentType,
    GitHubProjectItemState,
} from '../../src/types/github.types'
import { getSessionToken } from './session-token'

// ─── Tipos internos de respuesta GraphQL ──────────────────────────────────────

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

// ─── Handlers ─────────────────────────────────────────────────────────────────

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

// ─── Registro ─────────────────────────────────────────────────────────────────

/**
 * Registra todos los handlers IPC de GitHub Projects v2 (GraphQL) en el proceso principal.
 */
export function registerGitHubProjectsHandlers(): void {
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
