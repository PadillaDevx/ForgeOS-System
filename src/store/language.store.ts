/**
 * @file language.store.ts
 * @description Zustand store for application language preference.
 * Persists to localStorage for cross-session persistence.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Language } from '../i18n/translations'

interface LanguageState {
    language: Language
    setLanguage: (lang: Language) => void
    toggleLanguage: () => void
}

export const useLanguageStore = create<LanguageState>()(
    persist(
        (set, get) => ({
            language: 'es',
            setLanguage: (language) => set({ language }),
            toggleLanguage: () => set({ language: get().language === 'es' ? 'en' : 'es' }),
        }),
        { name: 'devtrack-language' }
    )
)
