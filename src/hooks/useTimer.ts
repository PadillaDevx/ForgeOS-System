/**
 * @file useTimer.ts
 * @description Custom hook for managing a stopwatch timer.
 * Tracks elapsed time with start/pause/resume/reset controls.
 * Timer does NOT persist between app sessions (resets on close).
 */

import { useEffect, useRef, useCallback } from 'react'
import { useSessionStore } from '../store/session.store'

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
 * Formats milliseconds into HH:MM:SS string.
 */
function formatMs(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60

    const pad = (n: number): string => String(n).padStart(2, '0')
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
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
        formattedTime: formatMs(elapsedMs),
    }
}
