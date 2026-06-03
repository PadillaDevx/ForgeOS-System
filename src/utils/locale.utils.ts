/**
 * locale.utils.ts
 *
 * Resolución centralizada del BCP-47 locale a partir del idioma de la app.
 * Evita duplicación de `language === 'es' ? 'es-ES' : 'en-US'` en múltiples vistas.
 */

import type { Language } from '../i18n/translations'

/** Convierte el idioma interno ('es' | 'en') al locale BCP-47 correspondiente. */
export function getLocale(language: Language): string {
    return language === 'es' ? 'es-ES' : 'en-US'
}

/**
 * Formatea una fecha (Date o ISO) usando el locale resuelto desde el idioma.
 * Si el input es null/undefined o inválido, devuelve cadena vacía.
 */
export function formatLocaleDate(
    date: Date | string | null | undefined,
    language: Language,
    options?: Intl.DateTimeFormatOptions,
): string {
    if (!date) return ''
    const d = typeof date === 'string' ? new Date(date) : date
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleDateString(getLocale(language), options)
}
