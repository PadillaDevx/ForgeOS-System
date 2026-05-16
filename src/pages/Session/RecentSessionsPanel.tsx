/**
 * RecentSessionsPanel.tsx
 *
 * Panel de sesiones recientes visible desde la página de sesión activa.
 * Muestra las últimas 5 sesiones completadas con opción de eliminar
 * y un enlace para ver el historial completo.
 */

import React, { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { SessionCard } from '../../components/ui/SessionCard'
import * as metricsService from '../../services/metrics.service'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import { ForgeAlert } from '../../services/swal'
import type { WorkSession } from '../../types/session.types'

/** Número máximo de sesiones recientes a mostrar en el panel. */
const MAX_RECENT = 5

/**
 * Panel autónomo que carga y muestra las últimas sesiones completadas.
 * Permite eliminar sesiones individuales y navegar al historial completo.
 */
export function RecentSessionsPanel(): React.JSX.Element {
    const navigate = useNavigate()
    const { t, language } = useTranslation()
    const [sessions, setSessions] = useState<WorkSession[]>([])
    const [isLoading, setIsLoading] = useState(true)

    /** Carga las últimas N sesiones no activas. */
    const loadRecent = useCallback(async (): Promise<void> => {
        setIsLoading(true)
        try {
            const result = await metricsService.getAllSessions()
            if (result.success && result.data) {
                const nonActive = result.data
                    .filter((s) => s.status !== 'activa')
                    .slice(0, MAX_RECENT)
                setSessions(nonActive)
            }
        } finally {
            setIsLoading(false)
        }
    }, [language])

    useEffect(() => { void loadRecent() }, [loadRecent])

    /** Elimina una sesión tras confirmación y actualiza la lista local. */
    const handleDelete = async (session: WorkSession): Promise<void> => {
        const confirm = await ForgeAlert.fire({
            title: t('history.deleteSession'),
            text: `#${session.issue_id} ${session.issue_title}`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: t('projects.delete'),
            cancelButtonText: t('projects.cancel'),
            reverseButtons: true,
        })
        if (!confirm.isConfirmed) return
        const result = await metricsService.deleteSession(session.id)
        if (result.success) {
            setSessions((prev) => prev.filter((s) => s.id !== session.id))
        }
    }

    if (isLoading) {
        return (
            <div className="flex h-16 items-center justify-center">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
            </div>
        )
    }

    if (sessions.length === 0) return <></>

    return (
        <section className="space-y-3">
            {/* Cabecera del panel */}
            <div className="flex items-center justify-between">
                <h2 className="text-label-caps font-label-caps text-on-surface-variant">
                    {t('session.recentSessions')}
                </h2>
                <button
                    type="button"
                    onClick={() => navigate(ROUTES.HISTORY)}
                    className="text-code-sm font-code-sm text-primary hover:underline"
                >
                    {t('session.viewAll')}
                </button>
            </div>

            {/* Lista de sesiones recientes */}
            <div className="space-y-2">
                {sessions.map((session) => (
                    <SessionCard
                        key={session.id}
                        session={session}
                        onDelete={() => void handleDelete(session)}
                    />
                ))}
            </div>
        </section>
    )
}
