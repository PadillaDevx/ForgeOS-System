/**
 * @file theme.store.ts
 * @description Zustand store for application theme (dark/light).
 * Persists to localStorage. Toggles the `dark` class on <html>.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'dark' | 'light'

interface ThemeState {
    theme: Theme
    setTheme: (theme: Theme) => void
    toggleTheme: () => void
}

function applyTheme(theme: Theme): void {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (theme === 'light') {
        root.classList.add('light')
        root.classList.remove('dark')
    } else {
        root.classList.remove('light')
        root.classList.add('dark')
    }
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            theme: 'dark',
            setTheme: (theme) => {
                applyTheme(theme)
                set({ theme })
            },
            toggleTheme: () => {
                const next: Theme = get().theme === 'dark' ? 'light' : 'dark'
                applyTheme(next)
                set({ theme: next })
            },
        }),
        {
            name: 'forgeos-theme',
            onRehydrateStorage: () => (state) => {
                if (state) applyTheme(state.theme)
            },
        },
    ),
)
