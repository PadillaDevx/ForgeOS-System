/**
 * projects.service.test.ts
 *
 * Tests unitarios del servicio de proyectos.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock del módulo ipc.bridge antes de importar el servicio
vi.mock('../ipc.bridge', () => ({
    listProjects: vi.fn(),
    getProjectById: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    archiveProject: vi.fn(),
    deleteProject: vi.fn(),
    getProjectMetrics: vi.fn(),
}))

import * as ipc from '../ipc.bridge'
import * as projectsService from '../projects.service'

const ok = <T>(data: T) => ({ success: true as const, data })
const fail = (error: string) => ({ success: false as const, error })

describe('projects.service', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // ─── listProjects ─────────────────────────────────────────────────────────

    it('listProjects delega a ipc.listProjects', async () => {
        const projects = [{ id: 'p1', name: 'Proyecto A', validationProgress: { total: 5, ok: 3 } }]
        vi.mocked(ipc.listProjects).mockResolvedValue(ok(projects as never))

        const result = await projectsService.listProjects()

        expect(ipc.listProjects).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(projects))
    })

    it('listProjects propaga el error del IPC', async () => {
        vi.mocked(ipc.listProjects).mockResolvedValue(fail('db_error'))

        const result = await projectsService.listProjects()

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('db_error')
    })

    // ─── getProjectById ───────────────────────────────────────────────────────

    it('getProjectById delega a ipc.getProjectById con el id correcto', async () => {
        const project = { id: 'proj-123', name: 'Mi Proyecto' }
        vi.mocked(ipc.getProjectById).mockResolvedValue(ok(project as never))

        const result = await projectsService.getProjectById('proj-123')

        expect(ipc.getProjectById).toHaveBeenCalledWith('proj-123')
        expect(result).toEqual(ok(project))
    })

    it('getProjectById devuelve null cuando el proyecto no existe', async () => {
        vi.mocked(ipc.getProjectById).mockResolvedValue(ok(null))

        const result = await projectsService.getProjectById('no-existe')

        expect(result).toEqual(ok(null))
    })

    it('getProjectById propaga el error del IPC', async () => {
        vi.mocked(ipc.getProjectById).mockResolvedValue(fail('not_found'))

        const result = await projectsService.getProjectById('x')

        expect(result.success).toBe(false)
    })

    // ─── createProject ────────────────────────────────────────────────────────

    it('createProject delega a ipc.createProject con los datos correctos', async () => {
        const input = { name: 'Nuevo Proyecto', color: '#ff0000', icon: 'folder' }
        const created = { id: 'new-1', ...input }
        vi.mocked(ipc.createProject).mockResolvedValue(ok(created as never))

        const result = await projectsService.createProject(input)

        expect(ipc.createProject).toHaveBeenCalledWith(input)
        expect(result).toEqual(ok(created))
    })

    it('createProject propaga el error del IPC', async () => {
        vi.mocked(ipc.createProject).mockResolvedValue(fail('validation_error'))

        const result = await projectsService.createProject({ name: '' })

        expect(result.success).toBe(false)
    })

    // ─── updateProject ────────────────────────────────────────────────────────

    it('updateProject delega a ipc.updateProject con id y patch correctos', async () => {
        const patch = { name: 'Nombre Actualizado', status: 'paused' as const }
        const updated = { id: 'p1', ...patch }
        vi.mocked(ipc.updateProject).mockResolvedValue(ok(updated as never))

        const result = await projectsService.updateProject('p1', patch)

        expect(ipc.updateProject).toHaveBeenCalledWith('p1', patch)
        expect(result).toEqual(ok(updated))
    })

    it('updateProject devuelve null cuando el proyecto no existe', async () => {
        vi.mocked(ipc.updateProject).mockResolvedValue(ok(null))

        const result = await projectsService.updateProject('no-existe', { name: 'X' })

        expect(result).toEqual(ok(null))
    })

    it('updateProject propaga el error del IPC', async () => {
        vi.mocked(ipc.updateProject).mockResolvedValue(fail('db_write_error'))

        const result = await projectsService.updateProject('p1', { name: 'X' })

        expect(result.success).toBe(false)
    })

    // ─── archiveProject ───────────────────────────────────────────────────────

    it('archiveProject delega a ipc.archiveProject con el id correcto', async () => {
        const archived = { id: 'p1', status: 'archived' }
        vi.mocked(ipc.archiveProject).mockResolvedValue(ok(archived as never))

        const result = await projectsService.archiveProject('p1')

        expect(ipc.archiveProject).toHaveBeenCalledWith('p1')
        expect(result).toEqual(ok(archived))
    })

    it('archiveProject propaga el error del IPC', async () => {
        vi.mocked(ipc.archiveProject).mockResolvedValue(fail('archive_error'))

        const result = await projectsService.archiveProject('p1')

        expect(result.success).toBe(false)
    })

    // ─── deleteProject ────────────────────────────────────────────────────────

    it('deleteProject delega a ipc.deleteProject con el id correcto', async () => {
        vi.mocked(ipc.deleteProject).mockResolvedValue(ok(undefined))

        await projectsService.deleteProject('p1')

        expect(ipc.deleteProject).toHaveBeenCalledWith('p1')
    })

    it('deleteProject propaga el error del IPC', async () => {
        vi.mocked(ipc.deleteProject).mockResolvedValue(fail('delete_error'))

        const result = await projectsService.deleteProject('p1')

        expect(result.success).toBe(false)
    })

    // ─── getProjectMetrics ────────────────────────────────────────────────────

    it('getProjectMetrics delega a ipc.getProjectMetrics con el projectId correcto', async () => {
        const metrics = {
            totalMs: 3600000,
            sessionCount: 4,
            dailyProgress: [{ day: '2026-05-10', count: 2 }],
            unstableModules: [{ phaseName: 'Backend', unstableCount: 3 }],
        }
        vi.mocked(ipc.getProjectMetrics).mockResolvedValue(ok(metrics))

        const result = await projectsService.getProjectMetrics('p1')

        expect(ipc.getProjectMetrics).toHaveBeenCalledWith('p1')
        expect(result).toEqual(ok(metrics))
    })

    it('getProjectMetrics propaga el error del IPC', async () => {
        vi.mocked(ipc.getProjectMetrics).mockResolvedValue(fail('metrics_error'))

        const result = await projectsService.getProjectMetrics('p1')

        expect(result.success).toBe(false)
    })
})
