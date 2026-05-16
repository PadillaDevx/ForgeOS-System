/**
 * @file useSession.ts
 * @description Custom hook for managing the full work session lifecycle.
 * Orchestrates timer, session CRUD, checklist, and notes operations.
 */

import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/session.store'
import { useTimer } from './useTimer'
import * as sessionService from '../services/session.service'
import { ROUTES } from '../constants/routes.constants'
import type { GitHubRepo } from '../types/github.types'
import type { ChecklistItem } from '../types/session.types'

interface UseSessionReturn {
    // Timer
    formattedTime: string
    isRunning: boolean
    elapsedMs: number

    // Session state
    isLoading: boolean

    // Checklist
    checklistItems: ChecklistItem[]
    note: string

    // Actions
    startNewSession: (repo: GitHubRepo | null, issue: { number: number; title: string }, projectId?: string) => Promise<void>
    pauseCurrentSession: () => Promise<void>
    resumeCurrentSession: () => Promise<void>
    endCurrentSession: (resultNote?: string) => Promise<void>
    cancelCurrentSession: () => Promise<void>
    resetTimer: () => void
    addChecklistItem: (text: string) => Promise<void>
    toggleChecklistItem: (id: string, currentChecked: number) => Promise<void>
    deleteChecklistItem: (id: string) => Promise<void>
    updateNote: (content: string) => void
    saveCurrentNote: () => Promise<void>
}

/**
 * useSession — full session lifecycle management.
 */
export function useSession(): UseSessionReturn {
    const navigate = useNavigate()
    const store = useSessionStore()
    const { formattedTime, isRunning, elapsedMs, start, pause, resume, reset } = useTimer()
    const isProcessingRef = useRef(false)

    // Load active session on mount (resume after app re-open)
    useEffect(() => {
        const init = async (): Promise<void> => {
            store.setIsLoading(true)
            try {
                const result = await sessionService.loadActiveSession()
                if (result.success && result.data) {
                    const session = result.data
                    store.setActiveSession(session)
                    // Resume timer from stored duration (timer doesn't persist, just duration)
                    start(session.duration_ms ?? 0)

                    // Load checklist
                    const checklistResult = await sessionService.loadChecklist(session.id)
                    if (checklistResult.success && checklistResult.data) {
                        store.setChecklistItems(checklistResult.data)
                    }

                    // Load note
                    const noteResult = await sessionService.loadNote(session.id)
                    if (noteResult.success && noteResult.data) {
                        store.setNote(noteResult.data)
                    }
                }
            } finally {
                store.setIsLoading(false)
            }
        }

        void init()
        // Se ejecuta solo al montar — las dependencias son singletons estables
    }, [])

    const startNewSession = useCallback(
        async (repo: GitHubRepo | null, issue: { number: number; title: string }, projectId?: string): Promise<void> => {
            store.setIsLoading(true)
            try {
                const result = await sessionService.startSession({
                    repo_name: repo?.full_name ?? '',
                    issue_id: issue.number,
                    issue_title: issue.title,
                    projectId,
                })

                if (result.success && result.data) {
                    store.setActiveSession(result.data)
                    store.setChecklistItems([])
                    store.setNote(null)
                    // El temporizador NO se inicia solo — el usuario presiona play manualmente
                }
            } finally {
                store.setIsLoading(false)
            }
        },
        [store]
    )

    const pauseCurrentSession = useCallback(async (): Promise<void> => {
        if (!store.activeSession || isProcessingRef.current) return
        isProcessingRef.current = true

        pause()
        try {
            const result = await sessionService.pauseSession(store.activeSession.id, elapsedMs)
            if (result.success && result.data) {
                store.setActiveSession(result.data)
            }
        } finally {
            isProcessingRef.current = false
        }
    }, [store, pause, elapsedMs])

    const resumeCurrentSession = useCallback(async (): Promise<void> => {
        if (!store.activeSession || isProcessingRef.current) return
        isProcessingRef.current = true

        try {
            const result = await sessionService.resumeSession(store.activeSession.id)
            if (result.success && result.data) {
                store.setActiveSession(result.data)
                resume()
            }
        } finally {
            isProcessingRef.current = false
        }
    }, [store, resume])

    const endCurrentSession = useCallback(
        async (resultNote?: string): Promise<void> => {
            if (!store.activeSession || isProcessingRef.current) return
            isProcessingRef.current = true

            try {
                // Save note first if content exists
                if (store.note?.content) {
                    await sessionService.saveNote(store.activeSession.id, store.note.content)
                }

                const result = await sessionService.endSession(
                    store.activeSession.id,
                    elapsedMs,
                    resultNote
                )

                if (result.success) {
                    reset()
                    store.reset()
                    navigate(ROUTES.HISTORY)
                }
            } finally {
                isProcessingRef.current = false
            }
        },
        [store, elapsedMs, reset, navigate]
    )

    const addChecklistItem = useCallback(
        async (text: string): Promise<void> => {
            if (!store.activeSession) return

            const result = await sessionService.addItem(store.activeSession.id, text)
            if (result.success && result.data) {
                useSessionStore.getState().setChecklistItems([
                    ...useSessionStore.getState().checklistItems,
                    result.data,
                ])
            }
        },
        [store]
    )

    const toggleChecklistItem = useCallback(
        async (id: string, currentChecked: number): Promise<void> => {
            const newChecked: 0 | 1 = currentChecked === 1 ? 0 : 1
            const result = await sessionService.toggleItem(id, newChecked)
            if (result.success && result.data) {
                const updatedItem = result.data
                useSessionStore.getState().setChecklistItems(
                    useSessionStore.getState().checklistItems.map((item) =>
                        item.id === id ? updatedItem : item
                    )
                )
            }
        },
        []
    )

    const deleteChecklistItem = useCallback(
        async (id: string): Promise<void> => {
            const result = await sessionService.deleteItem(id)
            if (result.success) {
                store.setChecklistItems(store.checklistItems.filter((item) => item.id !== id))
            }
        },
        [store]
    )

    const updateNote = useCallback(
        (content: string): void => {
            store.setNote(
                store.note
                    ? { ...store.note, content }
                    : {
                        id: '',
                        session_id: store.activeSession?.id ?? '',
                        content,
                        created_at: new Date().toISOString(),
                    }
            )
        },
        [store]
    )

    const saveCurrentNote = useCallback(async (): Promise<void> => {
        if (!store.activeSession || !store.note?.content) return
        await sessionService.saveNote(store.activeSession.id, store.note.content)
    }, [store])

    const cancelCurrentSession = useCallback(async (): Promise<void> => {
        if (!store.activeSession || isProcessingRef.current) return
        isProcessingRef.current = true
        pause()
        try {
            await sessionService.cancelSession(store.activeSession.id)
            reset()
            store.reset()
            navigate(ROUTES.DASHBOARD)
        } finally {
            isProcessingRef.current = false
        }
    }, [store, pause, reset, navigate])

    const resetTimer = useCallback((): void => {
        reset()
    }, [reset])

    return {
        formattedTime,
        isRunning,
        elapsedMs,
        isLoading: store.isLoading,
        checklistItems: store.checklistItems,
        note: store.note?.content ?? '',
        startNewSession,
        pauseCurrentSession,
        resumeCurrentSession,
        endCurrentSession,
        cancelCurrentSession,
        resetTimer,
        addChecklistItem,
        toggleChecklistItem,
        deleteChecklistItem,
        updateNote,
        saveCurrentNote,
    }
}
