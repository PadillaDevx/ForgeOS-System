/**
 * @file useTranslation.ts
 * @description Hook for accessing translated strings based on current language.
 */

import { useLanguageStore } from '../store/language.store'
import { translations, type TranslationKey } from '../i18n/translations'

export function useTranslation(): {
    t: (key: TranslationKey) => string
    language: 'es' | 'en'
} {
    const { language } = useLanguageStore()
    const t = (key: TranslationKey): string => translations[language][key] ?? key
    return { t, language }
}
