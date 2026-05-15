/**
 * @file auth.store.test.ts
 * @description Tests for the auth Zustand store.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { useAuthStore } from '../auth.store'
import type { GitHubUser } from '../../types/github.types'

const mockUser: GitHubUser = {
    login: 'testuser',
    name: 'Test User',
    avatar_url: 'https://avatars.github.com/u/123',
    html_url: 'https://github.com/testuser',
}

describe('useAuthStore', () => {
    beforeEach(() => {
        useAuthStore.getState().reset()
    })

    it('should have correct initial state', () => {
        const state = useAuthStore.getState()
        expect(state.user).toBeNull()
        expect(state.isAuthenticated).toBe(false)
        expect(state.isLoading).toBe(false)
        expect(state.error).toBeNull()
    })

    it('should set user correctly', () => {
        useAuthStore.getState().setUser(mockUser)
        expect(useAuthStore.getState().user).toEqual(mockUser)
    })

    it('should set isAuthenticated', () => {
        useAuthStore.getState().setIsAuthenticated(true)
        expect(useAuthStore.getState().isAuthenticated).toBe(true)
    })

    it('should set isLoading', () => {
        useAuthStore.getState().setIsLoading(true)
        expect(useAuthStore.getState().isLoading).toBe(true)
    })

    it('should set error', () => {
        useAuthStore.getState().setError('test error')
        expect(useAuthStore.getState().error).toBe('test error')
    })

    it('should reset to initial state', () => {
        useAuthStore.getState().setUser(mockUser)
        useAuthStore.getState().setIsAuthenticated(true)
        useAuthStore.getState().reset()

        const state = useAuthStore.getState()
        expect(state.user).toBeNull()
        expect(state.isAuthenticated).toBe(false)
    })
})
