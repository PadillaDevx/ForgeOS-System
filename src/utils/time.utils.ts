/**
 * time.utils.ts
 *
 * Utilidades centralizadas de formateo de tiempo para ForgeOS.
 * Consolida las funciones de formateo que estaban duplicadas en múltiples
 * archivos de la aplicación (useTimer, MetricsPage, GeneralTab,
 * DashboardPage y ReposPage).
 */

/**
 * Formatea milisegundos como cadena de cronómetro en formato HH:MM:SS.
 *
 * @param ms - Tiempo en milisegundos (≥ 0).
 * @returns Cadena con formato "HH:MM:SS". Ejemplo: `formatStopwatch(3661000)` → `"01:01:01"`.
 */
export function formatStopwatch(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60

    const pad = (n: number): string => String(n).padStart(2, '0')
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

/**
 * Formatea milisegundos como duración legible en formato compacto "Xh Ym".
 *
 * @param ms - Tiempo en milisegundos.
 * @returns Cadena compacta. Ejemplos: `"30m"`, `"1h"`, `"2h 15m"`, `"0m"` si ms ≤ 0.
 */
export function formatDuration(ms: number): string {
    if (ms <= 0) return '0m'
    const totalMin = Math.floor(ms / 60000)
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    if (h === 0) return `${m}m`
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
}

/**
 * Retorna una cadena de tiempo relativo a partir de una fecha ISO 8601.
 * Combina granularidad fina (minutos, horas) con rangos amplios (días, meses, años).
 *
 * @param iso - Fecha en formato ISO 8601, o `null`/`undefined`.
 * @returns Cadena relativa como `"now"`, `"5m"`, `"3h"`, `"2d"`, `"1mo"`, `"1y"`,
 *          o `""` si no se proporciona fecha.
 */
export function formatRelativeTime(iso: string | null | undefined): string {
    if (!iso) return ''
    const diff = Date.now() - new Date(iso).getTime()
    const min = Math.floor(diff / 60000)
    if (min < 1) return 'now'
    if (min < 60) return `${min}m`
    const h = Math.floor(min / 60)
    if (h < 24) return `${h}h`
    const d = Math.floor(h / 24)
    if (d < 30) return `${d}d`
    const mo = Math.floor(d / 30)
    if (mo < 12) return `${mo}mo`
    return `${Math.floor(d / 365)}y`
}

/**
 * Retorna una cadena de tiempo relativo con granularidad de días, orientada a
 * contextos como listados de repositorios donde "today" es significativo.
 *
 * @param iso - Fecha en formato ISO 8601, o `null`/`undefined`.
 * @returns `"today"` si es el mismo día calendario, `"1d"`, `"2d"`, etc. para
 *          días anteriores, `"1mo"` / `"1y"` para rangos amplios,
 *          o `""` si no se proporciona fecha.
 */
export function formatRelativeDays(iso: string | null | undefined): string {
    if (!iso) return ''
    const diff = Date.now() - new Date(iso).getTime()
    const d = Math.floor(diff / (1000 * 60 * 60 * 24))
    if (d === 0) return 'today'
    if (d < 30) return `${d}d`
    const mo = Math.floor(d / 30)
    if (mo < 12) return `${mo}mo`
    return `${Math.floor(d / 365)}y`
}
