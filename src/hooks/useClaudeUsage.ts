/**
 * useClaudeUsage.ts
 *
 * Expone el último uso de sesión de Claude y se actualiza cuando el main
 * process detecta cambios en `~/.claude/forgeos-usage.json`. `now` avanza cada
 * minuto para refrescar cuentas regresivas y el marcador de desactualizado.
 */

import { useCallback, useEffect, useState } from 'react'
import type { ClaudeUsage } from '../services/ai/ai-types'
import { getClaudeUsage, onClaudeUsageChanged } from '../services/ai.service'

const TICK_MS = 60_000

export interface UseClaudeUsageResult {
    /** `null` mientras se carga la lectura inicial. */
    usage: ClaudeUsage | null
    /** Reloj de referencia en ms, actualizado cada minuto y en cada refresco. */
    now: number
    /** Relee el archivo de uso bajo demanda. */
    refresh: () => Promise<void>
    isRefreshing: boolean
}

export function useClaudeUsage(): UseClaudeUsageResult {
    const [usage, setUsage] = useState<ClaudeUsage | null>(null)
    const [now, setNow] = useState(() => Date.now())
    const [isRefreshing, setIsRefreshing] = useState(false)

    const refresh = useCallback(async (): Promise<void> => {
        setIsRefreshing(true)
        try {
            setUsage(await getClaudeUsage())
            setNow(Date.now())
        } finally {
            setIsRefreshing(false)
        }
    }, [])

    useEffect(() => {
        let active = true

        void getClaudeUsage().then((next) => {
            if (active) setUsage(next)
        })
        const unsubscribe = onClaudeUsageChanged((next) => {
            if (active) setUsage(next)
        })

        return () => {
            active = false
            unsubscribe()
        }
    }, [])

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), TICK_MS)
        return () => clearInterval(id)
    }, [])

    return { usage, now, refresh, isRefreshing }
}
