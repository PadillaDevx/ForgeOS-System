/**
 * github.service.test.ts
 *
 * Tests unitarios del servicio de GitHub.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente,
 * incluyendo paths de éxito y error.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock del módulo ipc.bridge antes de importar el servicio
vi.mock('../ipc.bridge', () => ({
    getRepos: vi.fn(),
    getIssues: vi.fn(),
    openExternal: vi.fn(),
    getGitHubProjects: vi.fn(),
    createGitHubProject: vi.fn(),
    closeGitHubProject: vi.fn(),
    reopenGitHubProject: vi.fn(),
    getGitHubProjectItems: vi.fn(),
    updateGitHubProjectItemStatus: vi.fn(),
}))

import * as ipc from '../ipc.bridge'
import * as githubService from '../github.service'

const ok = <T>(data: T) => ({ success: true as const, data })
const fail = (error: string) => ({ success: false as const, error })

describe('github.service', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // ─── getRepos ─────────────────────────────────────────────────────────────

    it('getRepos delega a ipc.getRepos', async () => {
        const repos = [{ id: 1, full_name: 'owner/repo' }]
        vi.mocked(ipc.getRepos).mockResolvedValue(ok(repos as never))

        const result = await githubService.getRepos()

        expect(ipc.getRepos).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(repos))
    })

    it('getRepos propaga el error del IPC', async () => {
        vi.mocked(ipc.getRepos).mockResolvedValue(fail('token_inválido'))

        const result = await githubService.getRepos()

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('token_inválido')
    })

    // ─── getIssues ────────────────────────────────────────────────────────────

    it('getIssues delega a ipc.getIssues con owner y repo correctos', async () => {
        const issues = [{ id: 10, number: 5, title: 'Bug crítico', labels: [] }]
        vi.mocked(ipc.getIssues).mockResolvedValue(ok(issues as never))

        const result = await githubService.getIssues('acme', 'mi-repo')

        expect(ipc.getIssues).toHaveBeenCalledWith('acme', 'mi-repo')
        expect(result).toEqual(ok(issues))
    })

    it('getIssues propaga el error del IPC', async () => {
        vi.mocked(ipc.getIssues).mockResolvedValue(fail('repo_no_encontrado'))

        const result = await githubService.getIssues('acme', 'fantasma')

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('repo_no_encontrado')
    })

    // ─── openExternal ─────────────────────────────────────────────────────────

    it('openExternal delega a ipc.openExternal con la URL correcta', async () => {
        vi.mocked(ipc.openExternal).mockResolvedValue(undefined)

        await githubService.openExternal('https://github.com/acme/repo')

        expect(ipc.openExternal).toHaveBeenCalledWith('https://github.com/acme/repo')
    })

    it('openExternal propaga un rechazo del IPC', async () => {
        vi.mocked(ipc.openExternal).mockRejectedValue(new Error('shell_error'))

        await expect(githubService.openExternal('https://example.com')).rejects.toThrow('shell_error')
    })

    // ─── getGitHubProjects ────────────────────────────────────────────────────

    it('getGitHubProjects delega a ipc.getGitHubProjects', async () => {
        const projects = [{ id: 'PVT_1', title: 'Mi Tablero', closed: false, number: 1, url: '', updatedAt: '', shortDescription: null }]
        vi.mocked(ipc.getGitHubProjects).mockResolvedValue(ok(projects as never))

        const result = await githubService.getGitHubProjects()

        expect(ipc.getGitHubProjects).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(projects))
    })

    it('getGitHubProjects propaga el error del IPC', async () => {
        vi.mocked(ipc.getGitHubProjects).mockResolvedValue(fail('no_autenticado'))

        const result = await githubService.getGitHubProjects()

        expect(result.success).toBe(false)
    })

    // ─── createGitHubProject ──────────────────────────────────────────────────

    it('createGitHubProject delega a ipc.createGitHubProject con título y descripción', async () => {
        const project = { id: 'PVT_2', title: 'Nuevo', closed: false, number: 2, url: '', updatedAt: '', shortDescription: null }
        vi.mocked(ipc.createGitHubProject).mockResolvedValue(ok(project as never))

        const result = await githubService.createGitHubProject('Nuevo', 'Descripción')

        expect(ipc.createGitHubProject).toHaveBeenCalledWith('Nuevo', 'Descripción')
        expect(result).toEqual(ok(project))
    })

    it('createGitHubProject funciona sin descripción', async () => {
        const project = { id: 'PVT_3', title: 'Sin desc', closed: false, number: 3, url: '', updatedAt: '', shortDescription: null }
        vi.mocked(ipc.createGitHubProject).mockResolvedValue(ok(project as never))

        await githubService.createGitHubProject('Sin desc')

        expect(ipc.createGitHubProject).toHaveBeenCalledWith('Sin desc', undefined)
    })

    // ─── closeGitHubProject ───────────────────────────────────────────────────

    it('closeGitHubProject delega a ipc.closeGitHubProject con el projectId correcto', async () => {
        vi.mocked(ipc.closeGitHubProject).mockResolvedValue(ok(undefined))

        const result = await githubService.closeGitHubProject('PVT_kv123')

        expect(ipc.closeGitHubProject).toHaveBeenCalledWith('PVT_kv123')
        expect(result.success).toBe(true)
    })

    it('closeGitHubProject propaga el error del IPC', async () => {
        vi.mocked(ipc.closeGitHubProject).mockResolvedValue(fail('proyecto_no_encontrado'))

        const result = await githubService.closeGitHubProject('id_inexistente')

        expect(result.success).toBe(false)
    })

    // ─── reopenGitHubProject ──────────────────────────────────────────────────

    it('reopenGitHubProject delega a ipc.reopenGitHubProject con el projectId correcto', async () => {
        vi.mocked(ipc.reopenGitHubProject).mockResolvedValue(ok(undefined))

        const result = await githubService.reopenGitHubProject('PVT_kv456')

        expect(ipc.reopenGitHubProject).toHaveBeenCalledWith('PVT_kv456')
        expect(result.success).toBe(true)
    })

    it('reopenGitHubProject propaga el error del IPC', async () => {
        vi.mocked(ipc.reopenGitHubProject).mockResolvedValue(fail('error_graphql'))

        const result = await githubService.reopenGitHubProject('id_inexistente')

        expect(result.success).toBe(false)
    })

    // ─── getGitHubProjectItems ────────────────────────────────────────────────

    it('getGitHubProjectItems delega a ipc.getGitHubProjectItems con el projectId correcto', async () => {
        const board = { fieldId: 'FIELD_1', columns: [], noStatus: [] }
        vi.mocked(ipc.getGitHubProjectItems).mockResolvedValue(ok(board as never))

        const result = await githubService.getGitHubProjectItems('PVT_kv789')

        expect(ipc.getGitHubProjectItems).toHaveBeenCalledWith('PVT_kv789')
        expect(result).toEqual(ok(board))
    })

    it('getGitHubProjectItems propaga el error del IPC', async () => {
        vi.mocked(ipc.getGitHubProjectItems).mockResolvedValue(fail('sin_acceso'))

        const result = await githubService.getGitHubProjectItems('PVT_fail')

        expect(result.success).toBe(false)
    })

    // ─── updateGitHubProjectItemStatus ───────────────────────────────────────

    it('updateGitHubProjectItemStatus delega a ipc con los cuatro parámetros correctos', async () => {
        vi.mocked(ipc.updateGitHubProjectItemStatus).mockResolvedValue(ok(undefined))

        const result = await githubService.updateGitHubProjectItemStatus(
            'PVT_proj',
            'PVTI_item',
            'FIELD_status',
            'OPT_done',
        )

        expect(ipc.updateGitHubProjectItemStatus).toHaveBeenCalledWith(
            'PVT_proj', 'PVTI_item', 'FIELD_status', 'OPT_done'
        )
        expect(result.success).toBe(true)
    })

    it('updateGitHubProjectItemStatus acepta optionId nulo (quitar estado)', async () => {
        vi.mocked(ipc.updateGitHubProjectItemStatus).mockResolvedValue(ok(undefined))

        await githubService.updateGitHubProjectItemStatus('PVT_p', 'PVTI_i', 'FIELD_f', null)

        expect(ipc.updateGitHubProjectItemStatus).toHaveBeenCalledWith('PVT_p', 'PVTI_i', 'FIELD_f', null)
    })

    it('updateGitHubProjectItemStatus propaga el error del IPC', async () => {
        vi.mocked(ipc.updateGitHubProjectItemStatus).mockResolvedValue(fail('campo_no_encontrado'))

        const result = await githubService.updateGitHubProjectItemStatus('p', 'i', 'f', 'o')

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('campo_no_encontrado')
    })
})
