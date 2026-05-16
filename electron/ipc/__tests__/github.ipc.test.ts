/**
 * @file github.ipc.test.ts
 * @description Verifica que los handlers de github.ipc no emiten console.log
 * durante operaciones normales de obtención de repositorios, después de la
 * eliminación de código muerto en la Fase 1.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock electron before any module imports
vi.mock('electron', () => ({
    ipcMain: {
        handle: vi.fn(),
    },
}))

// Mock Octokit to return a controlled set of fake repos without hitting the network.
// Must use a regular function (not arrow) so it is constructable with `new`.
vi.mock('@octokit/rest', () => {
    const fakeRepos = [
        {
            id: 1,
            name: 'test-repo',
            full_name: 'user/test-repo',
            description: null,
            stargazers_count: 5,
            updated_at: '2024-01-01T00:00:00Z',
            pushed_at: '2024-01-01T00:00:00Z',
            open_issues_count: 2,
            language: 'TypeScript',
            forks_count: 1,
            private: false,
            html_url: 'https://github.com/user/test-repo',
            owner: { login: 'user' },
        },
        {
            id: 2,
            name: 'private-repo',
            full_name: 'user/private-repo',
            description: 'A private repo',
            stargazers_count: 0,
            updated_at: '2024-01-02T00:00:00Z',
            pushed_at: null,
            open_issues_count: 0,
            language: null,
            forks_count: 0,
            private: true,
            html_url: 'https://github.com/user/private-repo',
            owner: { login: 'user' },
        },
    ]

    function MockOctokit() {
        this.paginate = () => Promise.resolve(fakeRepos)
        this.repos = { listForAuthenticatedUser: {} }
    }

    return { Octokit: MockOctokit }
})

// Mock GraphQL (used by other handlers in the same file)
vi.mock('@octokit/graphql', () => ({
    graphql: vi.fn(),
}))

// Mock database
vi.mock('../../db/database', () => ({
    getDb: vi.fn().mockReturnValue({
        prepare: vi.fn().mockReturnValue({
            run: vi.fn(),
            all: vi.fn().mockReturnValue([]),
            get: vi.fn().mockReturnValue(null),
        }),
    }),
    initDatabase: vi.fn(),
    closeDatabase: vi.fn(),
}))

// Mock session token — provide a valid token so the handler proceeds past auth check
vi.mock('../session-token', () => ({
    getSessionToken: vi.fn().mockReturnValue('ghp_fake_token_for_testing'),
    setSessionToken: vi.fn(),
}))

import { ipcMain } from 'electron'

describe('github.ipc — no console.log during repo fetch', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('does not call console.log during a successful repo fetch', async () => {
        const consoleSpy = vi.spyOn(console, 'log')

        const { registerGithubHandlers } = await import('../github.ipc')
        registerGithubHandlers()

        // Locate the handler registered for 'github:get-repos'
        const handleCalls = vi.mocked(ipcMain.handle).mock.calls
        const entry = handleCalls.find(([channel]) => channel === 'github:get-repos')
        expect(entry).toBeDefined()

        // Invoke the handler callback directly
        const handlerFn = entry![1] as () => Promise<unknown>
        const result = await handlerFn()

        // Handler should succeed with repo data
        expect(result).toMatchObject({ success: true })

        // No console.log should have been emitted
        expect(consoleSpy).not.toHaveBeenCalled()

        consoleSpy.mockRestore()
    })

    it('does not call console.log when token is missing', async () => {
        const consoleSpy = vi.spyOn(console, 'log')

        // Override getSessionToken to simulate unauthenticated state
        const sessionTokenMod = await import('../session-token')
        vi.mocked(sessionTokenMod.getSessionToken).mockReturnValueOnce(null)

        const { registerGithubHandlers } = await import('../github.ipc')
        registerGithubHandlers()

        const handleCalls = vi.mocked(ipcMain.handle).mock.calls
        const entry = handleCalls.find(([channel]) => channel === 'github:get-repos')
        expect(entry).toBeDefined()

        const handlerFn = entry![1] as () => Promise<unknown>
        const result = await handlerFn()

        // Handler should fail gracefully without throwing
        expect(result).toMatchObject({ success: false })

        // Still no console.log
        expect(consoleSpy).not.toHaveBeenCalled()

        consoleSpy.mockRestore()
    })
})
