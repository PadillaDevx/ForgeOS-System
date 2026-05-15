/**
 * @file ui.store.ts
 * @description Zustand store for UI state.
 * Manages sidebar collapse state and other UI preferences.
 */

import { create } from 'zustand'

interface UiState {
    /** Whether the sidebar is collapsed to icon-only mode */
    isSidebarCollapsed: boolean

    // Actions
    toggleSidebar: () => void
    setSidebarCollapsed: (collapsed: boolean) => void
}

export const useUiStore = create<UiState>((set) => ({
    isSidebarCollapsed: false,

    toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
    setSidebarCollapsed: (isSidebarCollapsed) => set({ isSidebarCollapsed }),
}))
