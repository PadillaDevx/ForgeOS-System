/**
 * auth.service.test.ts
 *
 * Tests unitarios del servicio de autenticación.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock del módulo ipc.bridge antes de importar el servicio
vi.mock('../ipc.bridge', () => ({
    startDeviceFlow: vi.fn(),
    pollDeviceFlow: vi.fn(),
    saveToken: vi.fn(),
    loadToken: vi.fn(),
    logout: vi.fn(),
    listProfiles: vi.fn(),
    switchProfile: vi.fn(),
    deleteProfile: vi.fn(),
    getGitHubUser: vi.fn(),
}))

import * as ipc from '../ipc.bridge'
import * as authService from '../auth.service'

const ok = <T>(data: T) => ({ success: true as const, data })
const fail = (error: string) => ({ success: false as const, error })

describe('auth.service', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // ─── startDeviceFlow ──────────────────────────────────────────────────────

    it('startDeviceFlow delega a ipc.startDeviceFlow', async () => {
        const payload = {
            device_code: 'abc123',
            user_code: 'WXYZ-1234',
            verification_uri: 'https://github.com/login/device',
            expires_in: 900,
            interval: 5,
        }
        vi.mocked(ipc.startDeviceFlow).mockResolvedValue(ok(payload))

        const result = await authService.startDeviceFlow()

        expect(ipc.startDeviceFlow).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(payload))
    })

    it('startDeviceFlow propaga el error del IPC', async () => {
        vi.mocked(ipc.startDeviceFlow).mockResolvedValue(fail('network_error'))

        const result = await authService.startDeviceFlow()

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('network_error')
    })

    // ─── pollDeviceFlow ───────────────────────────────────────────────────────

    it('pollDeviceFlow delega a ipc.pollDeviceFlow con el deviceCode correcto', async () => {
        vi.mocked(ipc.pollDeviceFlow).mockResolvedValue(ok({ access_token: 'gho_token123' }))

        const result = await authService.pollDeviceFlow('device-code-xyz')

        expect(ipc.pollDeviceFlow).toHaveBeenCalledWith('device-code-xyz')
        expect(result).toEqual(ok({ access_token: 'gho_token123' }))
    })

    it('pollDeviceFlow propaga authorization_pending del IPC', async () => {
        vi.mocked(ipc.pollDeviceFlow).mockResolvedValue(fail('authorization_pending'))

        const result = await authService.pollDeviceFlow('any-code')

        expect(result.success).toBe(false)
    })

    // ─── saveToken ────────────────────────────────────────────────────────────

    it('saveToken delega a ipc.saveToken con token y login', async () => {
        vi.mocked(ipc.saveToken).mockResolvedValue(ok(undefined))

        await authService.saveToken('gho_mytoken', 'octocat')

        expect(ipc.saveToken).toHaveBeenCalledWith('gho_mytoken', 'octocat')
    })

    it('saveToken propaga el error del IPC', async () => {
        vi.mocked(ipc.saveToken).mockResolvedValue(fail('storage_error'))

        const result = await authService.saveToken('token', 'login')

        expect(result.success).toBe(false)
    })

    // ─── loadToken ────────────────────────────────────────────────────────────

    it('loadToken delega a ipc.loadToken', async () => {
        vi.mocked(ipc.loadToken).mockResolvedValue(ok('gho_stored'))

        const result = await authService.loadToken()

        expect(ipc.loadToken).toHaveBeenCalledOnce()
        expect(result).toEqual(ok('gho_stored'))
    })

    it('loadToken devuelve null cuando no hay token guardado', async () => {
        vi.mocked(ipc.loadToken).mockResolvedValue(ok(null))

        const result = await authService.loadToken()

        expect(result).toEqual(ok(null))
    })

    // ─── logout ───────────────────────────────────────────────────────────────

    it('logout delega a ipc.logout', async () => {
        vi.mocked(ipc.logout).mockResolvedValue(ok(undefined))

        await authService.logout()

        expect(ipc.logout).toHaveBeenCalledOnce()
    })

    it('logout propaga el error del IPC', async () => {
        vi.mocked(ipc.logout).mockResolvedValue(fail('logout_error'))

        const result = await authService.logout()

        expect(result.success).toBe(false)
    })

    // ─── listProfiles ─────────────────────────────────────────────────────────

    it('listProfiles delega a ipc.listProfiles', async () => {
        const profilesData = { currentLogin: 'octocat', profiles: ['octocat', 'hubot'] }
        vi.mocked(ipc.listProfiles).mockResolvedValue(ok(profilesData))

        const result = await authService.listProfiles()

        expect(ipc.listProfiles).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(profilesData))
    })

    it('listProfiles propaga el error del IPC', async () => {
        vi.mocked(ipc.listProfiles).mockResolvedValue(fail('profiles_error'))

        const result = await authService.listProfiles()

        expect(result.success).toBe(false)
    })

    // ─── switchProfile ────────────────────────────────────────────────────────

    it('switchProfile delega a ipc.switchProfile con el login correcto', async () => {
        vi.mocked(ipc.switchProfile).mockResolvedValue(ok(undefined))

        await authService.switchProfile('hubot')

        expect(ipc.switchProfile).toHaveBeenCalledWith('hubot')
    })

    it('switchProfile propaga el error del IPC', async () => {
        vi.mocked(ipc.switchProfile).mockResolvedValue(fail('profile_not_found'))

        const result = await authService.switchProfile('unknown')

        expect(result.success).toBe(false)
    })

    // ─── deleteProfile ────────────────────────────────────────────────────────

    it('deleteProfile delega a ipc.deleteProfile con el login correcto', async () => {
        vi.mocked(ipc.deleteProfile).mockResolvedValue(ok(undefined))

        await authService.deleteProfile('octocat')

        expect(ipc.deleteProfile).toHaveBeenCalledWith('octocat')
    })

    // ─── getGitHubUser ────────────────────────────────────────────────────────

    it('getGitHubUser delega a ipc.getGitHubUser', async () => {
        const user = {
            login: 'octocat',
            name: 'The Octocat',
            avatar_url: 'https://avatars.github.com/u/583231',
            html_url: 'https://github.com/octocat',
        }
        vi.mocked(ipc.getGitHubUser).mockResolvedValue(ok(user))

        const result = await authService.getGitHubUser()

        expect(ipc.getGitHubUser).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(user))
    })

    it('getGitHubUser propaga el error del IPC', async () => {
        vi.mocked(ipc.getGitHubUser).mockResolvedValue(fail('unauthorized'))

        const result = await authService.getGitHubUser()

        expect(result.success).toBe(false)
    })
})
