/**
 * github-projects.ipc.test.ts
 *
 * Pruebas unitarias para los handlers IPC de GitHub Projects v2 (GraphQL).
 * Verifica el comportamiento de registro, autenticación y manejo de errores
 * de los handlers de consulta, creación y actualización de proyectos.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock electron antes de cualquier import de módulos
vi.mock('electron', () => ({
    ipcMain: {
        handle: vi.fn(),
    },
}))

// Mock de la función graphql de @octokit/graphql
const mockGraphqlFn = vi.fn()
const mockGraphqlDefaults = vi.fn(() => mockGraphqlFn)

vi.mock('@octokit/graphql', () => ({
    graphql: {
        defaults: mockGraphqlDefaults,
    },
}))

// Mock de sesión — token válido por defecto
const mockGetSessionToken = vi.fn().mockReturnValue('ghp_fake_token')

vi.mock('../session-token', () => ({
    getSessionToken: mockGetSessionToken,
    setSessionToken: vi.fn(),
}))

import { ipcMain } from 'electron'

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getHandlerFor(channel: string): Promise<((...args: unknown[]) => Promise<unknown>) | undefined> {
    const { registerGitHubProjectsHandlers } = await import('../github-projects.ipc')
    registerGitHubProjectsHandlers()
    const calls = vi.mocked(ipcMain.handle).mock.calls
    const entry = calls.find(([ch]) => ch === channel)
    return entry ? (entry[1] as (...args: unknown[]) => Promise<unknown>) : undefined
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('github-projects.ipc — registerGitHubProjectsHandlers', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.resetModules()
        mockGetSessionToken.mockReturnValue('ghp_fake_token')
        mockGraphqlFn.mockReset()
        mockGraphqlDefaults.mockReturnValue(mockGraphqlFn)
    })

    it('registra los 6 canales IPC de GitHub Projects', async () => {
        const { registerGitHubProjectsHandlers } = await import('../github-projects.ipc')
        registerGitHubProjectsHandlers()

        const registeredChannels = vi.mocked(ipcMain.handle).mock.calls.map(([ch]) => ch)

        expect(registeredChannels).toContain('github:get-projects')
        expect(registeredChannels).toContain('github:create-project')
        expect(registeredChannels).toContain('github:close-project')
        expect(registeredChannels).toContain('github:reopen-project')
        expect(registeredChannels).toContain('github:get-project-items')
        expect(registeredChannels).toContain('github:update-project-item-status')
        expect(registeredChannels).toHaveLength(6)
    })
})

describe('github-projects.ipc — handleGetProjects', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.resetModules()
        mockGetSessionToken.mockReturnValue('ghp_fake_token')
        mockGraphqlDefaults.mockReturnValue(mockGraphqlFn)
    })

    it('retorna success:false si no hay token', async () => {
        mockGetSessionToken.mockReturnValueOnce(null)
        const handler = await getHandlerFor('github:get-projects')
        const result = await handler!()
        expect(result).toMatchObject({ success: false, error: 'Not authenticated' })
    })

    it('retorna lista de proyectos cuando GraphQL responde correctamente', async () => {
        mockGraphqlFn.mockResolvedValueOnce({
            viewer: {
                id: 'viewer_id',
                projectsV2: {
                    nodes: [
                        {
                            id: 'proj_1',
                            number: 1,
                            title: 'Mi Proyecto',
                            shortDescription: 'Desc',
                            url: 'https://github.com/users/test/projects/1',
                            closed: false,
                            updatedAt: '2024-01-01T00:00:00Z',
                            readme: null,
                        },
                    ],
                },
            },
        })

        const handler = await getHandlerFor('github:get-projects')
        const result = await handler!() as { success: boolean; data: unknown[] }

        expect(result.success).toBe(true)
        expect(result.data).toHaveLength(1)
        expect(result.data[0]).toMatchObject({ id: 'proj_1', title: 'Mi Proyecto', closed: false })
    })

    it('retorna success:false si GraphQL lanza un error', async () => {
        mockGraphqlFn.mockRejectedValueOnce(new Error('GraphQL error'))
        const handler = await getHandlerFor('github:get-projects')
        const result = await handler!() as { success: boolean; error: string }
        expect(result.success).toBe(false)
        expect(result.error).toBe('GraphQL error')
    })
})

describe('github-projects.ipc — handleCreateProject', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.resetModules()
        mockGetSessionToken.mockReturnValue('ghp_fake_token')
        mockGraphqlDefaults.mockReturnValue(mockGraphqlFn)
    })

    it('retorna success:false si no hay token', async () => {
        mockGetSessionToken.mockReturnValueOnce(null)
        const handler = await getHandlerFor('github:create-project')
        const result = await handler!(null, 'Nuevo proyecto')
        expect(result).toMatchObject({ success: false, error: 'Not authenticated' })
    })

    it('crea proyecto sin descripción correctamente', async () => {
        // Primera llamada: obtener viewer id
        mockGraphqlFn.mockResolvedValueOnce({ viewer: { id: 'viewer_123' } })
        // Segunda llamada: crear proyecto
        mockGraphqlFn.mockResolvedValueOnce({
            createProjectV2: {
                projectV2: {
                    id: 'proj_new',
                    number: 2,
                    title: 'Nuevo Proyecto',
                    url: 'https://github.com/users/test/projects/2',
                    closed: false,
                    updatedAt: '2024-06-01T00:00:00Z',
                },
            },
        })

        const handler = await getHandlerFor('github:create-project')
        const result = await handler!(null, 'Nuevo Proyecto') as { success: boolean; data: { id: string } }

        expect(result.success).toBe(true)
        expect(result.data.id).toBe('proj_new')
    })

    it('retorna success:false si GraphQL lanza error en la creación', async () => {
        mockGraphqlFn.mockResolvedValueOnce({ viewer: { id: 'viewer_123' } })
        mockGraphqlFn.mockRejectedValueOnce(new Error('Mutation failed'))

        const handler = await getHandlerFor('github:create-project')
        const result = await handler!(null, 'Proyecto Roto') as { success: boolean; error: string }

        expect(result.success).toBe(false)
        expect(result.error).toBe('Mutation failed')
    })
})

describe('github-projects.ipc — handleSetProjectClosed (close/reopen)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.resetModules()
        mockGetSessionToken.mockReturnValue('ghp_fake_token')
        mockGraphqlDefaults.mockReturnValue(mockGraphqlFn)
    })

    it('cierra un proyecto (github:close-project) correctamente', async () => {
        mockGraphqlFn.mockResolvedValueOnce({
            updateProjectV2: { projectV2: { id: 'proj_1', closed: true } },
        })

        const handler = await getHandlerFor('github:close-project')
        const result = await handler!(null, 'proj_1')
        expect(result).toMatchObject({ success: true })
    })

    it('reabre un proyecto (github:reopen-project) correctamente', async () => {
        mockGraphqlFn.mockResolvedValueOnce({
            updateProjectV2: { projectV2: { id: 'proj_1', closed: false } },
        })

        const handler = await getHandlerFor('github:reopen-project')
        const result = await handler!(null, 'proj_1')
        expect(result).toMatchObject({ success: true })
    })

    it('retorna success:false si no hay token al cerrar', async () => {
        mockGetSessionToken.mockReturnValueOnce(null)
        const handler = await getHandlerFor('github:close-project')
        const result = await handler!(null, 'proj_1')
        expect(result).toMatchObject({ success: false, error: 'Not authenticated' })
    })
})

describe('github-projects.ipc — handleUpdateProjectItemStatus', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.resetModules()
        mockGetSessionToken.mockReturnValue('ghp_fake_token')
        mockGraphqlDefaults.mockReturnValue(mockGraphqlFn)
    })

    it('actualiza el estado de un ítem correctamente', async () => {
        mockGraphqlFn.mockResolvedValueOnce({
            updateProjectV2ItemFieldValue: { projectV2Item: { id: 'item_1' } },
        })

        const handler = await getHandlerFor('github:update-project-item-status')
        const result = await handler!(null, 'proj_1', 'item_1', 'field_1', 'option_1')
        expect(result).toMatchObject({ success: true })
    })

    it('limpia el estado de un ítem cuando optionId es null', async () => {
        mockGraphqlFn.mockResolvedValueOnce({
            clearProjectV2ItemFieldValue: { projectV2Item: { id: 'item_1' } },
        })

        const handler = await getHandlerFor('github:update-project-item-status')
        const result = await handler!(null, 'proj_1', 'item_1', 'field_1', null)
        expect(result).toMatchObject({ success: true })
    })

    it('retorna success:false si no hay token', async () => {
        mockGetSessionToken.mockReturnValueOnce(null)
        const handler = await getHandlerFor('github:update-project-item-status')
        const result = await handler!(null, 'proj_1', 'item_1', 'field_1', 'opt_1')
        expect(result).toMatchObject({ success: false, error: 'Not authenticated' })
    })
})
