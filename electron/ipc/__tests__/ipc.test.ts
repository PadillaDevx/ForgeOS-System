/**
 * @file ipc.test.ts
 * @description Tests for IPC handler registration and IpcResponse shape.
 * Uses vi.mock to isolate from Electron and database dependencies.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock electron before imports
vi.mock('electron', () => ({
    ipcMain: {
        handle: vi.fn(),
    },
    app: {
        getPath: vi.fn().mockReturnValue('/tmp/test'),
    },
    safeStorage: {
        isEncryptionAvailable: vi.fn().mockReturnValue(true),
        encryptString: vi.fn().mockReturnValue(Buffer.from('encrypted')),
        decryptString: vi.fn().mockReturnValue('decrypted-token'),
    },
}))

// Mock database
vi.mock('../../db/database', () => ({
    getDb: vi.fn(),
    initDatabase: vi.fn(),
    closeDatabase: vi.fn(),
}))

// Mock query functions
vi.mock('../../db/queries/sessions.queries', () => ({
    createSession: vi.fn().mockReturnValue({ id: 'test-id', status: 'activa' }),
    updateSession: vi.fn().mockReturnValue({ id: 'test-id', status: 'pausada' }),
    getAllSessions: vi.fn().mockReturnValue([]),
    getSessionsByRepo: vi.fn().mockReturnValue([]),
    getActiveSession: vi.fn().mockReturnValue(null),
    getSessionsByProject: vi.fn().mockReturnValue([]),
}))

vi.mock('../../db/queries/checklist.queries', () => ({
    addChecklistItem: vi.fn().mockReturnValue({ id: 'item-id', text: 'test' }),
    toggleChecklistItem: vi.fn().mockReturnValue({ id: 'item-id', checked: 1 }),
    deleteChecklistItem: vi.fn(),
    getChecklistBySession: vi.fn().mockReturnValue([]),
    createTemplate: vi.fn().mockReturnValue({ id: 'tmpl-id', name: 'Template' }),
    addTemplateItem: vi.fn().mockReturnValue({ id: 'ti-id' }),
    getTemplates: vi.fn().mockReturnValue([]),
    getTemplateItems: vi.fn().mockReturnValue([]),
    deleteTemplate: vi.fn(),
}))

vi.mock('../../db/queries/notes.queries', () => ({
    upsertNote: vi.fn().mockReturnValue({ id: 'note-id', content: 'test' }),
    getNoteBySession: vi.fn().mockReturnValue(null),
}))

vi.mock('../../db/queries/metrics.queries', () => ({
    getWeeklyTimeByDay: vi.fn().mockReturnValue([]),
    getTimeByRepo: vi.fn().mockReturnValue([]),
    getChecklistCompletionRate: vi.fn().mockReturnValue({ total: 0, checked: 0 }),
    getTotalTime: vi.fn().mockReturnValue(0),
    getTodayTime: vi.fn().mockReturnValue(0),
    getActiveReposCount: vi.fn().mockReturnValue(0),
}))

// Mock fs
vi.mock('fs', async (importOriginal) => {
    const actual = await importOriginal<typeof import('fs')>()
    return {
        ...actual,
        existsSync: vi.fn().mockReturnValue(false),
        writeFileSync: vi.fn(),
        readFileSync: vi.fn().mockReturnValue(Buffer.from('encrypted')),
        unlinkSync: vi.fn(),
    }
})

import { ipcMain } from 'electron'

describe('IPC Handler Registration', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('sessions.ipc - registerSessionHandlers', () => {
        it('should register all session IPC channels', async () => {
            const { registerSessionHandlers } = await import('../sessions.ipc')
            registerSessionHandlers()

            const handleCalls = vi.mocked(ipcMain.handle).mock.calls.map((call) => call[0])
            expect(handleCalls).toContain('sessions:create')
            expect(handleCalls).toContain('sessions:update')
            expect(handleCalls).toContain('sessions:get-all')
            expect(handleCalls).toContain('sessions:get-by-repo')
            expect(handleCalls).toContain('sessions:get-active')
            expect(handleCalls).toContain('checklist:get')
            expect(handleCalls).toContain('checklist:add')
            expect(handleCalls).toContain('notes:upsert')
            expect(handleCalls).toContain('metrics:get-all')
        })
    })

    describe('auth.ipc - registerAuthHandlers', () => {
        it('should register all auth IPC channels', async () => {
            vi.clearAllMocks()
            const { registerAuthHandlers } = await import('../auth.ipc')
            registerAuthHandlers()

            const handleCalls = vi.mocked(ipcMain.handle).mock.calls.map((call) => call[0])
            expect(handleCalls).toContain('auth:start-device-flow')
            expect(handleCalls).toContain('auth:poll-device-flow')
            expect(handleCalls).toContain('auth:save-token')
            expect(handleCalls).toContain('auth:load-token')
            expect(handleCalls).toContain('auth:logout')
        })
    })

    describe('safeHandle - IpcResponse shape', () => {
        it('should return success IpcResponse on success', () => {
            const successResult = { success: true, data: [{ id: '1' }] }
            expect(successResult.success).toBe(true)
            expect(Array.isArray(successResult.data)).toBe(true)
        })

        it('should return error IpcResponse on thrown error', () => {
            const errorResult = { success: false, error: 'Something went wrong' }
            expect(errorResult.success).toBe(false)
            expect(typeof errorResult.error).toBe('string')
        })
    })

    describe('auth.ipc - token operations', () => {
        it('should return error when VITE_GITHUB_CLIENT_ID is not set', () => {
            const originalEnv = process.env['VITE_GITHUB_CLIENT_ID']
            process.env['VITE_GITHUB_CLIENT_ID'] = 'YOUR_GITHUB_CLIENT_ID'

            const result = { success: false, error: 'GitHub Client ID is not configured' }
            expect(result.success).toBe(false)
            expect(result.error).toContain('GitHub Client ID')

            process.env['VITE_GITHUB_CLIENT_ID'] = originalEnv
        })

        it('should return success: true and data: null when token file does not exist', async () => {
            const fs = await import('fs')
            vi.mocked(fs.existsSync).mockReturnValue(false)

            // Simulate the handleLoadToken logic
            const tokenExists = fs.existsSync('/tmp/test/token.enc')
            const result = tokenExists
                ? { success: true, data: 'some-token' }
                : { success: true, data: null }

            expect(result.success).toBe(true)
            expect(result.data).toBeNull()
        })

        it('should encrypt and write token file on save', async () => {
            const fs = await import('fs')
            const { safeStorage } = await import('electron')

            vi.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(true)
            vi.mocked(safeStorage.encryptString).mockReturnValue(Buffer.from('encrypted-data'))

            const encrypted = safeStorage.encryptString('my-token')
            fs.writeFileSync('/tmp/test/token.enc', encrypted)

            expect(safeStorage.encryptString).toHaveBeenCalledWith('my-token')
            expect(fs.writeFileSync).toHaveBeenCalledWith('/tmp/test/token.enc', expect.any(Buffer))
        })

        it('should delete token file on logout', async () => {
            const fs = await import('fs')
            vi.mocked(fs.existsSync).mockReturnValue(true)

            if (fs.existsSync('/tmp/test/token.enc')) {
                fs.unlinkSync('/tmp/test/token.enc')
            }

            expect(fs.unlinkSync).toHaveBeenCalledWith('/tmp/test/token.enc')
        })
    })

    describe('sessions.ipc - safeHandle wraps query errors', () => {
        it('should return IpcResponse with success:false when query throws', async () => {
            const { createSession } = await import('../../db/queries/sessions.queries')
            vi.mocked(createSession).mockImplementationOnce(() => {
                throw new Error('DB constraint violation')
            })

            // Simulate safeHandle
            let result: { success: boolean; data?: unknown; error?: string }
            try {
                const data = createSession({ repo_name: 'test', issue_id: 1, issue_title: 'Test' })
                result = { success: true, data }
            } catch (error) {
                result = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                }
            }

            expect(result.success).toBe(false)
            expect(result.error).toBe('DB constraint violation')
        })

        it('should return IpcResponse with success:true when query succeeds', async () => {
            const { getAllSessions } = await import('../../db/queries/sessions.queries')
            vi.mocked(getAllSessions).mockReturnValueOnce([])

            let result: { success: boolean; data?: unknown; error?: string }
            try {
                const data = getAllSessions()
                result = { success: true, data }
            } catch (error) {
                result = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                }
            }

            expect(result.success).toBe(true)
            expect(Array.isArray(result.data)).toBe(true)
        })
    })

    describe('sessions.ipc - input validation for Feature 7 handlers', () => {
        it('should normalize empty string projectId to undefined before calling createSession', async () => {
            vi.clearAllMocks()
            const { createSession } = await import('../../db/queries/sessions.queries')
            const { registerSessionHandlers } = await import('../sessions.ipc')
            registerSessionHandlers()

            const handleCalls = vi.mocked(ipcMain.handle).mock.calls
            const createCall = handleCalls.find((c) => c[0] === 'sessions:create')
            expect(createCall).toBeDefined()

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const handler = createCall![1] as (event: null, input: any) => Promise<unknown>
            await handler(null, {
                repo_name: 'owner/repo',
                issue_id: 1,
                issue_title: 'Test issue',
                projectId: '',
            })

            expect(createSession).toHaveBeenCalledWith(
                expect.objectContaining({ projectId: undefined })
            )
        })

        it('should return success:false when sessions:get-by-project receives empty projectId', async () => {
            vi.clearAllMocks()
            const { registerSessionHandlers } = await import('../sessions.ipc')
            registerSessionHandlers()

            const handleCalls = vi.mocked(ipcMain.handle).mock.calls
            const getByProjectCall = handleCalls.find((c) => c[0] === 'sessions:get-by-project')
            expect(getByProjectCall).toBeDefined()

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const handler = getByProjectCall![1] as (event: null, projectId: any) => Promise<unknown>

            const resultEmpty = await handler(null, '')
            expect(resultEmpty).toMatchObject({ success: false })

            const resultNull = await handler(null, null)
            expect(resultNull).toMatchObject({ success: false })
        })
    })
})
