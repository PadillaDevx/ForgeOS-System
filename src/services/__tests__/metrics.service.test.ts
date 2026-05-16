/**
 * metrics.service.test.ts
 *
 * Tests unitarios del servicio de métricas.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock del módulo ipc.bridge antes de importar el servicio
vi.mock('../ipc.bridge', () => ({
    getAllMetrics: vi.fn(),
    getAllSessions: vi.fn(),
    getSessionsByProject: vi.fn(),
}))

import * as ipc from '../ipc.bridge'
import * as metricsService from '../metrics.service'

const ok = <T>(data: T) => ({ success: true as const, data })
const fail = (error: string) => ({ success: false as const, error })

describe('metrics.service', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // ─── getAllMetrics ────────────────────────────────────────────────────────

    it('getAllMetrics delega a ipc.getAllMetrics', async () => {
        const metrics = { totalMs: 3600000, sessionCount: 5, weeklyByDay: [], byRepo: [] }
        vi.mocked(ipc.getAllMetrics).mockResolvedValue(ok(metrics as never))

        const result = await metricsService.getAllMetrics()

        expect(ipc.getAllMetrics).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(metrics))
    })

    it('getAllMetrics propaga el error del IPC', async () => {
        vi.mocked(ipc.getAllMetrics).mockResolvedValue(fail('db_error'))

        const result = await metricsService.getAllMetrics()

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('db_error')
    })

    // ─── getAllSessions ───────────────────────────────────────────────────────

    it('getAllSessions delega a ipc.getAllSessions', async () => {
        const sessions = [{ id: 's1', repo_name: 'mi-repo', status: 'finalizada' }]
        vi.mocked(ipc.getAllSessions).mockResolvedValue(ok(sessions as never))

        const result = await metricsService.getAllSessions()

        expect(ipc.getAllSessions).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(sessions))
    })

    it('getAllSessions propaga el error del IPC', async () => {
        vi.mocked(ipc.getAllSessions).mockResolvedValue(fail('connection_error'))

        const result = await metricsService.getAllSessions()

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('connection_error')
    })

    // ─── getSessionsByProject ─────────────────────────────────────────────────

    it('getSessionsByProject delega a ipc.getSessionsByProject con el projectId correcto', async () => {
        const sessions = [{ id: 's2', repo_name: 'repo-x', status: 'activa' }]
        vi.mocked(ipc.getSessionsByProject).mockResolvedValue(ok(sessions as never))

        const result = await metricsService.getSessionsByProject('proj-abc')

        expect(ipc.getSessionsByProject).toHaveBeenCalledOnce()
        expect(ipc.getSessionsByProject).toHaveBeenCalledWith('proj-abc')
        expect(result).toEqual(ok(sessions))
    })

    it('getSessionsByProject propaga el error del IPC', async () => {
        vi.mocked(ipc.getSessionsByProject).mockResolvedValue(fail('not_found'))

        const result = await metricsService.getSessionsByProject('proj-xyz')

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('not_found')
    })

    it('getSessionsByProject pasa el projectId sin transformaciones', async () => {
        vi.mocked(ipc.getSessionsByProject).mockResolvedValue(ok([]))

        await metricsService.getSessionsByProject('proyecto-especial-123')

        expect(ipc.getSessionsByProject).toHaveBeenCalledWith('proyecto-especial-123')
    })
})
