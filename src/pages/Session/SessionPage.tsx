/**
 * @file SessionPage.tsx
 * @description Active work session — circular timer + checklist + notes,
 * matching the Moss Code Studio reference (image 4).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useSessionStore } from '../../store/session.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import { CircularTimer } from '../../components/ui/CircularTimer'
import { ForgeAlert } from '../../services/swal'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import type { ChecklistItem } from '../../types/session.types'
import NewSessionModal from './NewSessionModal'

interface LocationState {
    repo?: GitHubRepo
    issue?: GitHubIssue
    projectId?: string
}

interface ChecklistItemRowProps {
    item: ChecklistItem
    onToggle: (id: string, checked: number) => void
    onDelete: (id: string) => void
}

/**
 * Individual checklist row with toggle + delete affordance.
 */
function ChecklistItemRow({
    item,
    onToggle,
    onDelete,
}: ChecklistItemRowProps): React.JSX.Element {
    return (
        <div className="group flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-surface-container-highest/60 transition-colors">
            <button
                type="button"
                onClick={() => onToggle(item.id, item.checked)}
                className={`h-4 w-4 shrink-0 rounded border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${item.checked
                        ? 'border-primary bg-primary'
                        : 'border-outline-variant bg-transparent hover:border-primary'
                    }`}
                aria-label={item.checked ? 'Mark as incomplete' : 'Mark as complete'}
            >
                {item.checked === 1 && (
                    <svg
                        className="h-full w-full p-0.5 text-on-primary"
                        viewBox="0 0 12 12"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <path
                            d="M10 3L5 8.5 2 5.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                        />
                    </svg>
                )}
            </button>
            <span
                className={`flex-1 text-body-md ${item.checked ? 'text-on-surface-variant line-through' : 'text-on-surface'
                    }`}
            >
                {item.text}
            </span>
            <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="hidden rounded p-1 text-on-surface-variant transition-colors hover:text-error group-hover:flex focus:outline-none"
                aria-label={`Delete item: ${item.text}`}
            >
                <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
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
        cancelCurrentSession,
        resetTimer,
        addChecklistItem,
        toggleChecklistItem,
        deleteChecklistItem,
        updateNote,
        saveCurrentNote,
    } = useSession()

    const [newItemText, setNewItemText] = useState('')
    const [showNewSessionModal, setShowNewSessionModal] = useState(false)
    const noteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Start session on mount if we have a new issue to work on.
    useEffect(() => {
        if (isLoading) return
        if (issue && repo && !activeSession) {
            void startNewSession(repo, issue, projectId)
        } else if (!issue && !repo && !activeSession) {
            setShowNewSessionModal(true)
        }
        // Se espera a que el store hidrate (isLoading) antes de iniciar la sesión.
        // Las demás deps son valores estables del montaje — añadirlas causaría re-ejecuciones no deseadas.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading])

    // Cleanup note auto-save timeout
    useEffect(() => {
        return () => {
            if (noteTimeoutRef.current) clearTimeout(noteTimeoutRef.current)
        }
    }, [])

    const handleNoteChange = (content: string): void => {
        updateNote(content)
        if (noteTimeoutRef.current) clearTimeout(noteTimeoutRef.current)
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

    const doEndSession = async (resultNote: string): Promise<void> => {
        if (noteTimeoutRef.current) {
            clearTimeout(noteTimeoutRef.current)
            noteTimeoutRef.current = null
        }
        await endCurrentSession(resultNote)
    }

    const handleEndSessionClick = async (): Promise<void> => {
        const result = await ForgeAlert.fire({
            title: t('session.endModal.title'),
            input: 'textarea',
            inputLabel: t('session.endModal.resultLabel'),
            inputPlaceholder: t('session.endModal.resultPlaceholder'),
            inputAttributes: { rows: '4' },
            showCancelButton: true,
            confirmButtonText: t('session.endModal.confirm'),
            cancelButtonText: t('session.endModal.cancel'),
            reverseButtons: true,
        })
        if (result.isConfirmed) {
            await doEndSession(result.value ?? '')
        }
    }

    const handleCancelSessionClick = async (): Promise<void> => {
        const result = await ForgeAlert.fire({
            title: '¿Cancelar sesión?',
            text: 'La sesión se descartará sin guardar progreso.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, cancelar',
            cancelButtonText: 'Volver',
            reverseButtons: true,
        })
        if (result.isConfirmed) {
            await cancelCurrentSession()
        }
    }

    const completedCount = checklistItems.filter((i) => i.checked === 1).length
    const totalCount = checklistItems.length
    const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

    // Arco de progreso del temporizador: cicla cada 60 minutos como indicador visual
    const timerArc = useMemo(() => {
        const parts = formattedTime.split(':').map((p) => parseInt(p, 10))
        // Acepta formato HH:MM:SS o MM:SS
        let totalSeconds = 0
        if (parts.length === 3) {
            totalSeconds = (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0)
        } else if (parts.length === 2) {
            totalSeconds = (parts[0] ?? 0) * 60 + (parts[1] ?? 0)
        }
        return (totalSeconds % 3600) / 36 // 0..100
    }, [formattedTime])

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
            </div>
        )
    }

    const currentIssue =
        issue ??
        (activeSession
            ? { number: activeSession.issue_id, title: activeSession.issue_title }
            : null)
    const currentRepoName = repo?.full_name ?? repo?.name ?? activeSession?.repo_name ?? null

    return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
            <div className="flex-1 overflow-auto">
                <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">
                    {/* Header */}
                    <header className="flex items-start justify-between gap-stack-md">
                        <div className="min-w-0">
                            {currentIssue ? (
                                <h1 className="text-headline-lg font-headline-lg text-on-surface truncate">
                                    Issue #{currentIssue.number}: {currentIssue.title}
                                </h1>
                            ) : (
                                <h1 className="text-headline-lg font-headline-lg text-on-surface">
                                    {t('session.title')}
                                </h1>
                            )}
                            {currentRepoName && (
                                <p className="mt-1 text-code-sm font-code-sm text-on-surface-variant">
                                    branch: <span className="text-primary">main</span> ·{' '}
                                    {currentRepoName}
                                </p>
                            )}
                        </div>
                    </header>

                    {/* Issue progress */}
                    {totalCount > 0 && (
                        <section className="tonal-surface rounded-xl p-stack-md">
                            <div className="flex items-baseline justify-between mb-2">
                                <span className="text-label-caps font-label-caps text-on-surface-variant">
                                    PROGRESO DEL ISSUE
                                </span>
                                <span className="text-code-sm font-code-sm text-primary">
                                    {progressPct}% Complete
                                </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-surface-container-highest overflow-hidden">
                                <div
                                    role="progressbar"
                                    aria-valuenow={progressPct}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    className="h-full rounded-full bg-primary transition-all"
                                    style={{ width: `${progressPct}%` }}
                                />
                            </div>
                        </section>
                    )}

                    {/* Two-column: timer + side cards */}
                    <section className="grid grid-cols-1 lg:grid-cols-5 gap-stack-lg">
                        {/* Circular timer + action buttons */}
                        <div className="lg:col-span-3 tonal-surface rounded-xl p-stack-lg flex flex-col items-center gap-stack-lg">
                            <CircularTimer
                                time={formattedTime}
                                label={t('session.timerLabel').toUpperCase()}
                                progress={timerArc}
                                isRunning={isRunning}
                            />

                            <div className="flex flex-wrap items-center justify-center gap-stack-sm w-full">
                                {!activeSession ? (
                                    <button
                                        type="button"
                                        onClick={() => setShowNewSessionModal(true)}
                                        className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            play_arrow
                                        </span>
                                        {t('session.startSession').toUpperCase()}
                                    </button>
                                ) : isRunning ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            void pauseCurrentSession()
                                        }}
                                        className="flex items-center gap-2 rounded-lg border border-outline-variant px-6 py-2.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus:outline-none"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            pause
                                        </span>
                                        {t('session.pause').toUpperCase()}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            void resumeCurrentSession()
                                        }}
                                        className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            play_arrow
                                        </span>
                                        {t('session.resume').toUpperCase()}
                                    </button>
                                )}

                                {activeSession && (
                                    <button
                                        type="button"
                                        onClick={() => void handleEndSessionClick()}
                                        className="flex items-center gap-2 rounded-lg border border-dashed border-primary/60 px-6 py-2.5 text-label-caps font-label-caps text-primary transition-colors hover:bg-primary/10 focus:outline-none"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            check
                                        </span>
                                        {t('session.endValidate').toUpperCase()}
                                    </button>
                                )}

                                {activeSession && (
                                    <button
                                        type="button"
                                        onClick={resetTimer}
                                        className="flex items-center gap-2 rounded-lg border border-outline-variant/40 px-4 py-2.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface focus:outline-none"
                                        title="Reinicia el conteo sin borrar la sesión"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            replay
                                        </span>
                                        REINICIAR
                                    </button>
                                )}

                                {activeSession && (
                                    <button
                                        type="button"
                                        onClick={() => void handleCancelSessionClick()}
                                        className="flex items-center gap-2 rounded-lg border border-dashed border-error/40 px-4 py-2.5 text-label-caps font-label-caps text-error/70 transition-colors hover:bg-error/10 hover:border-error/60 hover:text-error focus:outline-none"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            cancel
                                        </span>
                                        CANCELAR
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Right column: checklist + notes */}
                        <div className="lg:col-span-2 flex flex-col gap-stack-md">
                            {/* Checklist */}
                            <div className="tonal-surface rounded-xl p-stack-md">
                                <div className="mb-stack-sm flex items-center justify-between">
                                    <h2 className="text-label-caps font-label-caps text-on-surface-variant">
                                        CHECKLIST DE VALIDACIÓN TÉCNICA
                                    </h2>
                                    {totalCount > 0 && (
                                        <span className="text-code-sm font-code-sm text-on-surface-variant">
                                            {completedCount}/{totalCount}
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-0.5 max-h-72 overflow-y-auto pr-1">
                                    {checklistItems.map((item) => (
                                        <ChecklistItemRow
                                            key={item.id}
                                            item={item}
                                            onToggle={toggleChecklistItem}
                                            onDelete={deleteChecklistItem}
                                        />
                                    ))}
                                </div>

                                <form
                                    onSubmit={(e) => {
                                        void handleAddItem(e)
                                    }}
                                    className="mt-stack-sm"
                                >
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={newItemText}
                                            onChange={(e) => setNewItemText(e.target.value)}
                                            placeholder={t('session.addItem')}
                                            className="flex-1 rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                                        />
                                        <button
                                            type="submit"
                                            disabled={!newItemText.trim()}
                                            className="rounded-lg bg-primary px-3 py-2 text-on-primary transition-colors hover:bg-primary/80 disabled:opacity-40 focus:outline-none"
                                            aria-label="Add checklist item"
                                        >
                                            <span className="material-symbols-outlined text-[18px]">
                                                add
                                            </span>
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* Notes */}
                            <div className="tonal-surface rounded-xl p-stack-md">
                                <h2 className="mb-stack-sm text-label-caps font-label-caps text-on-surface-variant">
                                    NOTAS RÁPIDAS DE DESARROLLO
                                </h2>
                                <textarea
                                    value={note}
                                    onChange={(e) => handleNoteChange(e.target.value)}
                                    placeholder={t('session.notesPlaceholder')}
                                    rows={6}
                                    className="w-full resize-none rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                                />
                                <p className="mt-2 text-code-sm font-code-sm text-on-surface-variant">
                                    LÍNEA {Math.max(1, note.split('\n').length)} · UTF-8 · MARKDOWN
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {showNewSessionModal && (
                <NewSessionModal
                    preselectedProjectId={projectId}
                    onConfirm={(r, i, pid) => {
                        setShowNewSessionModal(false)
                        void startNewSession(r, i, pid)
                    }}
                    onCancel={() => {
                        setShowNewSessionModal(false)
                        navigate(ROUTES.DASHBOARD, { replace: true })
                    }}
                />
            )}
        </div>
    )
}
