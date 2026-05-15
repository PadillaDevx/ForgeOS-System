/**
 * @file session.store.ts
 * @description Zustand store for the active work session state.
 * Manages the current session, timer state, and checklist items.
 */

import { create } from 'zustand'
import type { WorkSession, ChecklistItem, SessionNote } from '../types/session.types'

interface SessionState {
    /** The currently active work session, or null if none running */
    activeSession: WorkSession | null
    /** Checklist items for the active session */
    checklistItems: ChecklistItem[]
    /** Session note for the active session */
    note: SessionNote | null
    /** Timer elapsed milliseconds (does not persist) */
    elapsedMs: number
    /** Whether the timer is currently running */
    isRunning: boolean
    /** Whether session data is loading */
    isLoading: boolean

    // Actions
    setActiveSession: (session: WorkSession | null) => void
    setChecklistItems: (items: ChecklistItem[]) => void
    setNote: (note: SessionNote | null) => void
    setElapsedMs: (ms: number) => void
    setIsRunning: (running: boolean) => void
    setIsLoading: (loading: boolean) => void
    reset: () => void
}

const initialState = {
    activeSession: null,
    checklistItems: [],
    note: null,
    elapsedMs: 0,
    isRunning: false,
    isLoading: false,
}

export const useSessionStore = create<SessionState>((set) => ({
    ...initialState,

    setActiveSession: (activeSession) => set({ activeSession }),
    setChecklistItems: (checklistItems) => set({ checklistItems }),
    setNote: (note) => set({ note }),
    setElapsedMs: (elapsedMs) => set({ elapsedMs }),
    setIsRunning: (isRunning) => set({ isRunning }),
    setIsLoading: (isLoading) => set({ isLoading }),
    reset: () => set(initialState),
}))
