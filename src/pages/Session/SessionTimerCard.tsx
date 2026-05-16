/**
 * SessionTimerCard.tsx
 *
 * Tarjeta principal de la sesión: temporizador circular y los botones de
 * acción (iniciar/pausar/reanudar, finalizar, reiniciar, cancelar).
 */

import React from 'react'
import { CircularTimer } from '../../components/ui/CircularTimer'
import { useTranslation } from '../../hooks/useTranslation'

interface SessionTimerCardProps {
    formattedTime: string
    progress: number
    isRunning: boolean
    hasActiveSession: boolean
    onStart: () => void
    onPause: () => void
    onResume: () => void
    onEnd: () => void
    onReset: () => void
    onCancel: () => void
}

/**
 * Renderiza el temporizador con todos sus controles asociados.
 */
export function SessionTimerCard({
    formattedTime,
    progress,
    isRunning,
    hasActiveSession,
    onStart,
    onPause,
    onResume,
    onEnd,
    onReset,
    onCancel,
}: SessionTimerCardProps): React.JSX.Element {
    const { t } = useTranslation()

    return (
        <div className="lg:col-span-3 tonal-surface rounded-xl p-stack-lg flex flex-col items-center gap-stack-lg">
            <CircularTimer
                time={formattedTime}
                label={t('session.timerLabel').toUpperCase()}
                progress={progress}
                isRunning={isRunning}
            />

            <div className="flex flex-wrap items-center justify-center gap-stack-sm w-full">
                {!hasActiveSession ? (
                    <button
                        type="button"
                        onClick={onStart}
                        className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                        {t('session.startSession').toUpperCase()}
                    </button>
                ) : isRunning ? (
                    <button
                        type="button"
                        onClick={onPause}
                        className="flex items-center gap-2 rounded-lg border border-outline-variant px-6 py-2.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[18px]">pause</span>
                        {t('session.pause').toUpperCase()}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onResume}
                        className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none"
                    >
                        <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                        {t('session.resume').toUpperCase()}
                    </button>
                )}

                {hasActiveSession && (
                    <>
                        <button
                            type="button"
                            onClick={onEnd}
                            className="flex items-center gap-2 rounded-lg border border-dashed border-primary/60 px-6 py-2.5 text-label-caps font-label-caps text-primary transition-colors hover:bg-primary/10 focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[18px]">check</span>
                            {t('session.endValidate').toUpperCase()}
                        </button>

                        <button
                            type="button"
                            onClick={onReset}
                            className="flex items-center gap-2 rounded-lg border border-outline-variant/40 px-4 py-2.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface focus:outline-none"
                            title="Reinicia el conteo sin borrar la sesión"
                        >
                            <span className="material-symbols-outlined text-[18px]">replay</span>
                            REINICIAR
                        </button>

                        <button
                            type="button"
                            onClick={onCancel}
                            className="flex items-center gap-2 rounded-lg border border-dashed border-error/40 px-4 py-2.5 text-label-caps font-label-caps text-error/70 transition-colors hover:bg-error/10 hover:border-error/60 hover:text-error focus:outline-none"
                        >
                            <span className="material-symbols-outlined text-[18px]">cancel</span>
                            CANCELAR
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
