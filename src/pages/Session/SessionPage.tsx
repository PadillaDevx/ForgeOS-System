/**
 * @file SessionPage.tsx
 * @description Vista activa de sesión de trabajo: temporizador circular,
 * checklist y notas. Compone los subcomponentes locales y delega la lógica
 * de sesión al hook `useSession`.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useSessionStore } from '../../store/session.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import { ForgeAlert } from '../../services/swal'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import { parseSessionIssues, type StartSessionParams } from '../../services/session-start.utils'
import NewSessionModal from './NewSessionModal'
import { SessionHeader } from './SessionHeader'
import { SessionProgressBar } from './SessionProgressBar'
import { SessionTimerCard } from './SessionTimerCard'
import { SessionChecklist } from './SessionChecklist'
import { SessionNotes } from './SessionNotes'
import { RecentSessionsPanel } from './RecentSessionsPanel'

interface LocationState {
    repo?: GitHubRepo
    issue?: GitHubIssue
    projectId?: string
}

/**
 * SessionPage — orquesta la sesión de trabajo activa.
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

    const [showNewSessionModal, setShowNewSessionModal] = useState(false)

    // Inicia sesión automáticamente si llegan issue/repo desde navegación.
    // Sin issue/repo, se deja al usuario iniciar manualmente con el botón.
    useEffect(() => {
        if (isLoading) return
        if (issue && repo && !activeSession) {
            void startNewSession({ repoFullName: repo.full_name, issues: [{ number: issue.number, title: issue.title }], projectId })
        }
        // Se espera a que el store hidrate (isLoading) antes de iniciar la sesión.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading])

    // Arco de progreso del temporizador: cicla cada 60 minutos como indicador visual.
    const timerArc = useMemo(() => {
        const parts = formattedTime.split(':').map((p) => parseInt(p, 10))
        let totalSeconds = 0
        if (parts.length === 3) {
            totalSeconds = (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0)
        } else if (parts.length === 2) {
            totalSeconds = (parts[0] ?? 0) * 60 + (parts[1] ?? 0)
        }
        return (totalSeconds % 3600) / 36
    }, [formattedTime])

    // ── Handlers de finalización/cancelación ───────────────────────────────────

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
        if (result.isConfirmed) await endCurrentSession(result.value ?? '')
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
        if (result.isConfirmed) await cancelCurrentSession()
    }

    // ── Loading ───────────────────────────────────────────────────────────────

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
            </div>
        )
    }

    const headerIssues = activeSession
        ? parseSessionIssues(activeSession)
        : issue
            ? [{ number: issue.number, title: issue.title }]
            : []
    const headerTitle = activeSession?.issue_title ?? null
    const currentRepoName = repo?.full_name ?? repo?.name ?? activeSession?.repo_name ?? null

    const completedCount = checklistItems.filter((i) => i.checked === 1).length

    return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
            <div className="flex-1 overflow-auto">
                <div className="px-margin-desktop py-stack-lg max-w-container-max mx-auto w-full space-y-stack-lg">
                    <SessionHeader
                        issues={headerIssues}
                        title={headerTitle}
                        repoName={currentRepoName}
                    />

                    <SessionProgressBar
                        completed={completedCount}
                        total={checklistItems.length}
                    />

                    <section className="grid grid-cols-1 lg:grid-cols-5 gap-stack-lg">
                        <SessionTimerCard
                            formattedTime={formattedTime}
                            progress={timerArc}
                            isRunning={isRunning}
                            hasActiveSession={!!activeSession}
                            onStart={() => setShowNewSessionModal(true)}
                            onPause={() => void pauseCurrentSession()}
                            onResume={() => void resumeCurrentSession()}
                            onEnd={() => void handleEndSessionClick()}
                            onReset={resetTimer}
                            onCancel={() => void handleCancelSessionClick()}
                        />

                        <div className="lg:col-span-2 flex flex-col gap-stack-md">
                            <SessionChecklist
                                items={checklistItems}
                                onToggle={toggleChecklistItem}
                                onDelete={deleteChecklistItem}
                                onAdd={addChecklistItem}
                            />
                            <SessionNotes
                                value={note}
                                onChange={updateNote}
                                onSave={saveCurrentNote}
                            />
                        </div>
                    </section>

                    <RecentSessionsPanel />
                </div>
            </div>

            {showNewSessionModal && (
                <NewSessionModal
                    preselectedProjectId={projectId}
                    onConfirm={(params: StartSessionParams) => {
                        setShowNewSessionModal(false)
                        void startNewSession(params)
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
