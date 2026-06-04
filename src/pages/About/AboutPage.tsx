/**
 * @file AboutPage.tsx
 * Pantalla "Acerca de": logo, versión, firma de PadillaDevx y
 * botón para buscar actualizaciones manualmente.
 */

import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'

function interpolate(template: string, vars: Record<string, string | number>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) =>
        vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`
    )
}

interface UpdaterEventPayload {
    status: 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error'
    version?: string
    percent?: number
    message?: string
}

interface UpdaterAPI {
    onUpdaterEvent?: (callback: (event: unknown) => void) => () => void
    updaterCheck?: () => Promise<unknown>
    updaterQuitAndInstall?: () => Promise<unknown>
    getAppVersion?: () => Promise<string>
    openExternal?: (url: string) => Promise<unknown>
}

type UiStatus =
    | { kind: 'idle' }
    | { kind: 'checking' }
    | { kind: 'available'; version?: string }
    | { kind: 'downloading'; percent?: number }
    | { kind: 'downloaded'; version?: string }
    | { kind: 'up-to-date' }
    | { kind: 'error'; message?: string }

const RELEASES_URL = 'https://github.com/PadillaDevx/ForgeOS-System/releases'

export default function AboutPage(): React.JSX.Element {
    const { t } = useTranslation()
    const [version, setVersion] = useState<string>('—')
    const [status, setStatus] = useState<UiStatus>({ kind: 'idle' })
    const isPackagedRef = useRef<boolean>(true)

    useEffect(() => {
        const api = (window as unknown as { electronAPI?: UpdaterAPI }).electronAPI
        if (!api?.getAppVersion) return
        void api.getAppVersion().then((v) => setVersion(v ?? '—'))
    }, [])

    useEffect(() => {
        const api = (window as unknown as { electronAPI?: UpdaterAPI }).electronAPI
        if (!api?.onUpdaterEvent) return

        return api.onUpdaterEvent((raw) => {
            const evt = raw as UpdaterEventPayload
            switch (evt.status) {
                case 'checking':
                    setStatus({ kind: 'checking' })
                    break
                case 'available':
                    setStatus({ kind: 'available', version: evt.version })
                    break
                case 'not-available':
                    setStatus({ kind: 'up-to-date' })
                    break
                case 'downloading':
                    setStatus({ kind: 'downloading', percent: evt.percent })
                    break
                case 'downloaded':
                    setStatus({ kind: 'downloaded', version: evt.version })
                    break
                case 'error':
                    setStatus({ kind: 'error', message: evt.message })
                    break
            }
        })
    }, [])

    const handleCheck = async (): Promise<void> => {
        const api = (window as unknown as { electronAPI?: UpdaterAPI }).electronAPI
        if (!api?.updaterCheck) return
        setStatus({ kind: 'checking' })
        try {
            const result = (await api.updaterCheck()) as { ok?: boolean } | undefined
            // En dev, checkForUpdates es no-op y no se emite ningún evento.
            // Heurística: si pasados 1.5s seguimos en 'checking', asumimos dev.
            setTimeout(() => {
                setStatus((s) => (s.kind === 'checking' ? { kind: 'idle' } : s))
                if (result === undefined) isPackagedRef.current = false
            }, 1500)
        } catch (err) {
            setStatus({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
        }
    }

    const handleInstall = async (): Promise<void> => {
        const api = (window as unknown as { electronAPI?: UpdaterAPI }).electronAPI
        await api?.updaterQuitAndInstall?.()
    }

    const handleOpenReleases = async (): Promise<void> => {
        const api = (window as unknown as { electronAPI?: UpdaterAPI }).electronAPI
        await api?.openExternal?.(RELEASES_URL)
    }

    return (
        <div className="flex h-full w-full items-center justify-center bg-background p-6">
            <div className="w-full max-w-md rounded-2xl border border-outline-variant/20 bg-surface-container p-8 shadow-sm">
                <div className="flex flex-col items-center text-center">
                    <div className="mb-4 inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-container shadow-sm">
                        <span className="material-symbols-outlined text-primary text-[44px]">forest</span>
                    </div>
                    <h1 className="text-2xl font-bold text-on-surface tracking-tight">Forge OS</h1>
                    <p className="mt-1 text-sm text-on-surface-variant">{t('about.tagline')}</p>
                    <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface-container-highest px-3 py-1 text-xs font-medium text-on-surface-variant">
                        <span className="material-symbols-outlined text-[14px]">deployed_code</span>
                        {interpolate(t('about.version'), { version })}
                    </p>

                    <p className="mt-5 text-xs uppercase tracking-[0.16em] text-on-surface-variant/70">
                        {t('about.builtBy')}
                    </p>
                    <p className="mt-1 text-base font-semibold text-primary">PadillaDevx</p>
                </div>

                <div className="mt-7 border-t border-outline-variant/15 pt-5">
                    <StatusLine status={status} t={t} />

                    <div className="mt-4 flex flex-col gap-2">
                        {status.kind === 'downloaded' ? (
                            <button
                                type="button"
                                onClick={handleInstall}
                                className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 transition-colors"
                            >
                                <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                                {t('about.restartNow')}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleCheck}
                                disabled={status.kind === 'checking' || status.kind === 'downloading'}
                                className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                            >
                                <span
                                    className={[
                                        'material-symbols-outlined text-[18px]',
                                        status.kind === 'checking' ? 'animate-spin' : '',
                                    ].join(' ')}
                                >
                                    {status.kind === 'checking' ? 'progress_activity' : 'sync'}
                                </span>
                                {t('about.checkUpdates')}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleOpenReleases}
                            className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/30 px-4 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container-highest transition-colors"
                        >
                            <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                            {t('about.openRepo')}
                        </button>
                    </div>

                    <p className="mt-4 text-center text-[11px] text-on-surface-variant/60">
                        {t('about.devNotice')}
                    </p>
                </div>
            </div>
        </div>
    )
}

interface StatusLineProps {
    status: UiStatus
    t: ReturnType<typeof useTranslation>['t']
}

function StatusLine({ status, t }: StatusLineProps): React.JSX.Element | null {
    if (status.kind === 'idle') return null

    const iconMap: Record<UiStatus['kind'], { icon: string; tone: string }> = {
        idle: { icon: '', tone: '' },
        checking: { icon: 'progress_activity', tone: 'text-on-surface-variant' },
        available: { icon: 'cloud_download', tone: 'text-primary' },
        downloading: { icon: 'download', tone: 'text-primary' },
        downloaded: { icon: 'check_circle', tone: 'text-tertiary' },
        'up-to-date': { icon: 'verified', tone: 'text-tertiary' },
        error: { icon: 'error', tone: 'text-error' },
    }

    const { icon, tone } = iconMap[status.kind]

    let text: string
    switch (status.kind) {
        case 'checking':
            text = t('about.checking')
            break
        case 'available':
            text = interpolate(t('about.available'), { version: status.version ?? '?' })
            break
        case 'downloading':
            text = interpolate(t('about.downloading'), { percent: status.percent ?? 0 })
            break
        case 'downloaded':
            text = interpolate(t('about.downloaded'), { version: status.version ?? '?' })
            break
        case 'up-to-date':
            text = t('about.upToDate')
            break
        case 'error':
            text = interpolate(t('about.errorCheck'), { message: status.message ?? '—' })
            break
        default:
            text = ''
    }

    return (
        <div className={['flex items-center gap-2 text-sm', tone].join(' ')}>
            <span
                className={[
                    'material-symbols-outlined text-[18px]',
                    status.kind === 'checking' ? 'animate-spin' : '',
                ].join(' ')}
            >
                {icon}
            </span>
            <span>{text}</span>
        </div>
    )
}
