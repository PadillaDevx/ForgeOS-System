/**
 * @file auth.store.ts
 * @description Zustand store for GitHub authentication state.
 * Manages the current user, token presence, and loading state.
 */

import { create } from 'zustand'
import type { GitHubUser } from '../types/github.types'

interface AuthState {
    /** The authenticated GitHub user, or null if not logged in */
    user: GitHubUser | null
    /** Whether a token exists in the main process (does not hold the raw token) */
    isAuthenticated: boolean
    /** Whether an auth operation is in progress */
    isLoading: boolean
    /** Error message from the last failed auth operation */
    error: string | null

    // Actions
    setUser: (user: GitHubUser | null) => void
    setIsAuthenticated: (value: boolean) => void
    setIsLoading: (value: boolean) => void
    setError: (error: string | null) => void
    reset: () => void
}

const initialState = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,
}

export const useAuthStore = create<AuthState>((set) => ({
    ...initialState,

    setUser: (user) => set({ user }),
    setIsAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
    setIsLoading: (isLoading) => set({ isLoading }),
    setError: (error) => set({ error }),
    reset: () => set(initialState),
}))
