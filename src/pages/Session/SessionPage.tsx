/**
 * @file SessionPage.tsx
 * @description Active work session page.
 * Shows timer, checklist, and session notes for the current GitHub issue.
 * Provides controls to pause, resume, and end the session.
 */

import React, { useEffect, useState, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useSessionStore } from '../../store/session.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import NewSessionModal from './NewSessionModal'

interface LocationState {
    repo?: GitHubRepo
    issue?: GitHubIssue
    projectId?: string
}

/** Timer display component */
function TimerDisplay({ time, isRunning }: { time: string; isRunning: boolean }): React.JSX.Element {
    return (
        <div className="flex flex-col items-center gap-2 py-6">
            <span
                className={`font-mono text-5xl font-medium tabular-nums tracking-tight ${isRunning ? 'text-evergreen-accent-bright' : 'text-evergreen-muted'
                    }`}
            >
                {time}
            </span>
            <span className="font-sans text-xs text-evergreen-muted">
                {isRunning ? 'Running' : 'Paused'}
            </span>
        </div>
    )
}

/** Checklist item row */
function ChecklistItemRow({
    item,
    onToggle,
    onDelete,
}: {
    item: { id: string; text: string; checked: number }
    onToggle: (id: string, checked: number) => void
    onDelete: (id: string) => void
}): React.JSX.Element {
    return (
        <div className="group flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-evergreen-accent/10">
            <button
                onClick={() => onToggle(item.id, item.checked)}
                className={`h-4 w-4 shrink-0 rounded border transition-colors focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright ${item.checked
                    ? 'border-evergreen-accent-bright bg-evergreen-accent-bright'
                    : 'border-evergreen-border bg-transparent hover:border-evergreen-accent-bright'
                    }`}
                aria-label={item.checked ? 'Mark as incomplete' : 'Mark as complete'}
            >
                {item.checked === 1 && (
                    <svg className="h-full w-full p-0.5 text-evergreen-bg" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                        <path d="M10 3L5 8.5 2 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </svg>
                )}
            </button>
            <span
                className={`flex-1 font-sans text-sm ${item.checked ? 'text-evergreen-muted line-through' : 'text-evergreen-text'
                    }`}
            >
                {item.text}
            </span>
            <button
                onClick={() => onDelete(item.id)}
                className="hidden rounded p-1 text-evergreen-muted transition-colors hover:text-red-400 group-hover:flex focus:outline-none"
                aria-label={`Delete item: ${item.text}`}
            >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    )
}

/** End session confirmation modal */
function EndSessionModal({
    onConfirm,
    onCancel,
}: {
    onConfirm: (note: string) => void
    onCancel: () => void
}): React.JSX.Element {
    const [resultNote, setResultNote] = useState('')
    const { t } = useTranslation()

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-session-title"
        >
            <div className="w-full max-w-md rounded-xl border border-evergreen-border bg-evergreen-card p-6 shadow-xl">
                <h2 id="end-session-title" className="font-sans text-base font-semibold text-evergreen-text">
                    {t('session.endModal.title')}
                </h2>
                <p className="mt-1 font-sans text-sm text-evergreen-muted">
                    {t('session.endModal.resultLabel')}
                </p>

                <textarea
                    value={resultNote}
                    onChange={(e) => setResultNote(e.target.value)}
                    placeholder={t('session.endModal.resultPlaceholder')}
                    rows={4}
                    className="mt-4 w-full rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright resize-none"
                />

                <div className="mt-4 flex gap-3">
                    <button
                        onClick={onCancel}
                        className="flex-1 rounded-lg border border-evergreen-border px-4 py-2 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
                    >
                        {t('session.endModal.cancel')}
                    </button>
                    <button
                        onClick={() => onConfirm(resultNote)}
                        className="flex-1 rounded-lg bg-evergreen-accent px-4 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                    >
                        {t('session.endModal.confirm')}
                    </button>
                </div>
            </div>
        </div>
    )
}

/**
 * SessionPage — active work session tracking view.
 */
export default function SessionPage(): React.JSX.Element {
    const location = useLocation()
    const navigate = useNavigate()
    const { repo, issue, projectId } = (location.state as LocationState) ?? {}
    const { activeSession } = useSessionStore()
    const { t } = useTranslation()

    const {
        formattedTime,
        isRunning,
        isLoading,
        checklistItems,
        note,
        startNewSession,
        pauseCurrentSession,
        resumeCurrentSession,
        endCurrentSession,
        addChecklistItem,
        toggleChecklistItem,
        deleteChecklistItem,
        updateNote,
        saveCurrentNote,
    } = useSession()

    const [newItemText, setNewItemText] = useState('')
    const [showEndModal, setShowEndModal] = useState(false)
    const [showNewSessionModal, setShowNewSessionModal] = useState(false)
    const noteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Start session on mount if we have a new issue to work on.
    // Depends on isLoading to avoid redirecting before the store is hydrated.
    useEffect(() => {
        if (isLoading) return

        if (issue && repo && !activeSession) {
            void startNewSession(repo, issue, projectId)
        } else if (!issue && !repo && !activeSession) {
            // No session and no issue — show modal to create one
            setShowNewSessionModal(true)
        }
    }, [isLoading]) // eslint-disable-line react-hooks/exhaustive-deps

    // Cleanup note auto-save timeout
    useEffect(() => {
        return () => {
            if (noteTimeoutRef.current) {
                clearTimeout(noteTimeoutRef.current)
            }
        }
    }, [])

    const handleNoteChange = (content: string): void => {
        updateNote(content)
        // Auto-save after 2 seconds of inactivity
        if (noteTimeoutRef.current) {
            clearTimeout(noteTimeoutRef.current)
        }
        noteTimeoutRef.current = setTimeout(() => {
            void saveCurrentNote()
        }, 2000)
    }

    const handleAddItem = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault()
        const text = newItemText.trim()
        if (!text) return
        await addChecklistItem(text)
        setNewItemText('')
    }

    const handleEndSession = async (resultNote: string): Promise<void> => {
        setShowEndModal(false)
        // Cancel pending auto-save before ending the session
        if (noteTimeoutRef.current) {
            clearTimeout(noteTimeoutRef.current)
            noteTimeoutRef.current = null
        }
        await endCurrentSession(resultNote)
    }

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-evergreen-bg">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
            </div>
        )
    }

    const currentIssue =
        issue ?? (activeSession ? { number: activeSession.issue_id, title: activeSession.issue_title } : null)
    const currentRepoName = repo?.full_name ?? repo?.name ?? activeSession?.repo_name ?? null

    const completedCount = checklistItems.filter((i) => i.checked === 1).length
    const totalCount = checklistItems.length

    return (
        <div className="flex h-full flex-col overflow-hidden bg-evergreen-bg">
            {/* Header */}
            <div className="border-b border-evergreen-border px-6 py-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        {currentRepoName && (
                            <p className="font-mono text-xs text-evergreen-muted">{currentRepoName}</p>
                        )}
                        {currentIssue && (
                            <h1 className="mt-0.5 truncate font-sans text-sm font-semibold text-evergreen-text">
                                <span className="mr-1.5 font-mono text-evergreen-muted">#{currentIssue.number}</span>
                                {currentIssue.title}
                            </h1>
                        )}
                    </div>

                    {/* End session button */}
                    <button
                        onClick={() => setShowEndModal(true)}
                        className="shrink-0 rounded-lg border border-red-900/30 bg-red-950/20 px-3 py-1.5 font-sans text-xs text-red-400 transition-colors hover:border-red-800/50 hover:bg-red-950/40 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                        {t('session.end')}
                    </button>
                </div>
            </div>

            {/* Content — scrollable */}
            <div className="flex-1 overflow-auto">
                {/* Timer */}
                <div className="border-b border-evergreen-border">
                    <TimerDisplay time={formattedTime} isRunning={isRunning} />

                    {/* Timer controls */}
                    <div className="flex justify-center gap-3 pb-4">
                        {isRunning ? (
                            <button
                                onClick={() => {
                                    void pauseCurrentSession()
                                }}
                                className="flex items-center gap-2 rounded-lg border border-evergreen-border px-5 py-2 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                            >
                                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                                </svg>
                                {t('session.pause')}
                            </button>
                        ) : (
                            <button
                                onClick={() => {
                                    void resumeCurrentSession()
                                }}
                                className="flex items-center gap-2 rounded-lg bg-evergreen-accent px-5 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                            >
                                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M8 5v14l11-7z" />
                                </svg>
                                {t('session.resume')}
                            </button>
                        )}
                    </div>
                </div>

                {/* Checklist section */}
                <div className="px-6 py-4">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-evergreen-muted">
                            {t('session.checklist')}
                        </h2>
                        {totalCount > 0 && (
                            <span className="font-mono text-xs text-evergreen-muted">
                                {completedCount}/{totalCount}
                            </span>
                        )}
                    </div>

                    {/* Progress bar */}
                    {totalCount > 0 && (
                        <div className="mb-3 h-1 w-full rounded-full bg-evergreen-border">
                            <div
                                className="h-1 rounded-full bg-evergreen-accent-bright transition-all"
                                style={{ width: `${(completedCount / totalCount) * 100}%` }}
                            />
                        </div>
                    )}

                    {/* Items */}
                    <div className="space-y-0.5">
                        {checklistItems.map((item) => (
                            <ChecklistItemRow
                                key={item.id}
                                item={item}
                                onToggle={toggleChecklistItem}
                                onDelete={deleteChecklistItem}
                            />
                        ))}
                    </div>

                    {/* Add item form */}
                    <form
                        onSubmit={(e) => {
                            void handleAddItem(e)
                        }}
                        className="mt-3"
                    >
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newItemText}
                                onChange={(e) => setNewItemText(e.target.value)}
                                placeholder={t('session.addItem')}
                                className="flex-1 rounded-lg border border-evergreen-border bg-evergreen-card px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                            />
                            <button
                                type="submit"
                                disabled={!newItemText.trim()}
                                className="rounded-lg bg-evergreen-accent px-3 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright"
                                aria-label="Add checklist item"
                            >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                            </button>
                        </div>
                    </form>
                </div>

                {/* Notes section */}
                <div className="border-t border-evergreen-border px-6 py-4">
                    <h2 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wider text-evergreen-muted">
                        {t('session.notes')}
                    </h2>
                    <textarea
                        value={note}
                        onChange={(e) => handleNoteChange(e.target.value)}
                        placeholder={t('session.notesPlaceholder')}
                        rows={6}
                        className="w-full resize-none rounded-lg border border-evergreen-border bg-evergreen-card px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    />
                </div>
            </div>

            {/* End session modal */}
            {showEndModal && (
                <EndSessionModal
                    onConfirm={(n) => {
                        void handleEndSession(n)
                    }}
                    onCancel={() => setShowEndModal(false)}
                />
            )}

            {/* New session modal */}
            {showNewSessionModal && (
                <NewSessionModal
                    preselectedProjectId={projectId}
                    onConfirm={(repo, issue, pid) => {
                        setShowNewSessionModal(false)
                        void startNewSession(repo, issue, pid)
                    }}
                    onCancel={() => {
                        setShowNewSessionModal(false)
                        navigate(ROUTES.REPOS, { replace: true })
                    }}
                />
            )}
        </div>
    )
}
