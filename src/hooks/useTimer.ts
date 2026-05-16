/**
 * useTimer.ts
 *
 * Hook personalizado para gestionar un cronómetro de sesión de trabajo.
 * Expone controles de inicio, pausa, reanudación y reinicio.
 * El tiempo transcurrido se persiste en el store de sesión; no sobrevive reinicios de la app.
 */

import { useEffect, useRef, useCallback } from 'react'
import { useSessionStore } from '../store/session.store'
import { formatStopwatch } from '../utils/time.utils'

const TICK_INTERVAL_MS = 1000

interface UseTimerReturn {
    elapsedMs: number
    isRunning: boolean
    start: (initialMs?: number) => void
    pause: () => void
    resume: () => void
    reset: () => void
    formattedTime: string
}

/**
 * useTimer — manages a running stopwatch using setInterval.
 * Elapsed ms is stored in the session store for cross-component access.
 */
export function useTimer(): UseTimerReturn {
    const { elapsedMs, isRunning, setElapsedMs, setIsRunning } = useSessionStore()
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const startTimeRef = useRef<number>(0)
    const baseElapsedRef = useRef<number>(0)

    // Clear interval on unmount
    useEffect(() => {
        return () => {
            if (intervalRef.current !== null) {
                clearInterval(intervalRef.current)
            }
        }
    }, [])

    const start = useCallback(
        (initialMs = 0) => {
            baseElapsedRef.current = initialMs
            startTimeRef.current = Date.now()
            setElapsedMs(initialMs)
            setIsRunning(true)

            if (intervalRef.current !== null) {
                clearInterval(intervalRef.current)
            }

            intervalRef.current = setInterval(() => {
                const elapsed = baseElapsedRef.current + (Date.now() - startTimeRef.current)
                setElapsedMs(elapsed)
            }, TICK_INTERVAL_MS)
        },
        [setElapsedMs, setIsRunning]
    )

    const pause = useCallback(() => {
        if (intervalRef.current !== null) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
        }
        baseElapsedRef.current = elapsedMs
        setIsRunning(false)
    }, [elapsedMs, setIsRunning])

    const resume = useCallback(() => {
        if (intervalRef.current !== null) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
        }
        startTimeRef.current = Date.now()
        setIsRunning(true)

        intervalRef.current = setInterval(() => {
            const elapsed = baseElapsedRef.current + (Date.now() - startTimeRef.current)
            setElapsedMs(elapsed)
        }, TICK_INTERVAL_MS)
    }, [setElapsedMs, setIsRunning])

    const reset = useCallback(() => {
        if (intervalRef.current !== null) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
        }
        baseElapsedRef.current = 0
        setElapsedMs(0)
        setIsRunning(false)
    }, [setElapsedMs, setIsRunning])

    return {
        elapsedMs,
        isRunning,
        start,
        pause,
        resume,
        reset,
        formattedTime: formatStopwatch(elapsedMs),
    }
}
