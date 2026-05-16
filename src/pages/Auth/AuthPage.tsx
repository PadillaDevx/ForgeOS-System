/**
 * AuthPage.tsx
 *
 * Página de autenticación mediante el flujo OAuth de dispositivo de GitHub.
 * Guía al usuario a través del proceso de autorización:
 * 1. Solicitar el código de dispositivo a GitHub
 * 2. Mostrar el código de usuario para introducirlo en github.com/login/device
 * 3. Consultar el token hasta que el usuario complete la autorización
 * 4. Al completar, obtener el perfil de usuario y redirigir a la app
 */

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as authService from '../../services/auth.service'
import { useAuthStore } from '../../store/auth.store'
import { useTranslation } from '../../hooks/useTranslation'
import type { TranslationKey } from '../../i18n/translations'
import { ROUTES } from '../../constants/routes.constants'

type AuthStep = 'idle' | 'loading' | 'polling' | 'error'

interface DeviceFlowData {
    device_code: string
    user_code: string
    verification_uri: string
    interval: number
}

/** Inline help modal showing step-by-step auth instructions */
function HelpModal({ onClose, t }: { onClose: () => void; t: (k: TranslationKey) => string }): React.JSX.Element {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
        >
            <div className="w-full max-w-md rounded-xl border border-outline-variant/20 bg-surface-container p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-headline-sm font-headline-sm text-on-surface">{t('auth.helpTitle')}</h2>
                    <button
                        onClick={onClose}
                        className="material-symbols-outlined rounded p-1 text-on-surface-variant transition-colors hover:text-primary focus:outline-none"
                        aria-label="Close"
                    >
                        close
                    </button>
                </div>
                <ol className="space-y-3">
                    {(['auth.helpStep1', 'auth.helpStep2', 'auth.helpStep3', 'auth.helpStep4'] as TranslationKey[]).map((key, i) => (
                        <li key={key} className="flex gap-3">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-caps font-label-caps text-on-secondary-container">
                                {i + 1}
                            </span>
                            <p className="text-body-md text-on-surface-variant">{t(key)}</p>
                        </li>
                    ))}
                </ol>
                <button
                    onClick={onClose}
                    className="mt-5 w-full rounded-lg bg-primary px-4 py-2 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none"
                >
                    {t('auth.helpClose')}
                </button>
            </div>
        </div>
    )
}

/**
 * AuthPage — entry point for GitHub login via device authorization flow.
 */
export default function AuthPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { setUser, setIsAuthenticated, setError } = useAuthStore()
    const { t } = useTranslation()

    const [step, setStep] = useState<AuthStep>('idle')
    const [deviceData, setDeviceData] = useState<DeviceFlowData | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [userCode, setUserCode] = useState<string>('')
    const [profiles, setProfiles] = useState<string[]>([])
    const [showHelpModal, setShowHelpModal] = useState(false)
    const [copiedCode, setCopiedCode] = useState(false)
    const isCancelledRef = useRef(false)

    useEffect(() => {
        isCancelledRef.current = false
        return () => {
            isCancelledRef.current = true
        }
    }, [])

    // Load saved profiles on mount
    useEffect(() => {
        const loadProfiles = async (): Promise<void> => {
            const result = await authService.listProfiles()
            if (result.success && result.data) {
                setProfiles(result.data.profiles)
            }
        }
        void loadProfiles()
    }, [])

    /**
     * Copies the user code to the clipboard.
     */
    const handleCopyCode = useCallback(async () => {
        if (userCode) {
            await navigator.clipboard.writeText(userCode)
            setCopiedCode(true)
            setTimeout(() => setCopiedCode(false), 2000)
        }
    }, [userCode])

    const handleSwitchProfile = useCallback(async (login: string): Promise<void> => {
        const switchResult = await authService.switchProfile(login)
        if (isCancelledRef.current) return
        if (!switchResult.success) {
            setStep('error')
            setErrorMessage(switchResult.error ?? t('auth.error'))
            return
        }
        const userResult = await authService.getGitHubUser()
        if (isCancelledRef.current) return
        if (userResult.success && userResult.data) {
            setIsAuthenticated(true)
            setUser(userResult.data)
            setError(null)
            navigate(ROUTES.REPOS)
        } else {
            setStep('error')
            setErrorMessage(userResult.error ?? t('auth.error'))
        }
    }, [navigate, setUser, setIsAuthenticated, setError, t])

    const handleDeleteProfile = useCallback(async (login: string): Promise<void> => {
        const result = await authService.deleteProfile(login)
        if (result.success) {
            setProfiles((prev) => prev.filter((p) => p !== login))
        }
    }, [])

    /**
     * Starts the GitHub device authorization flow.
     */
    const handleStartAuth = useCallback(async () => {
        isCancelledRef.current = false
        setStep('loading')
        setErrorMessage(null)

        const deviceResult = await authService.startDeviceFlow()

        if (isCancelledRef.current) return

        if (!deviceResult.success || !deviceResult.data) {
            setStep('error')
            setErrorMessage(deviceResult.error ?? 'Failed to start authentication')
            return
        }

        const data = deviceResult.data
        setDeviceData(data)
        setUserCode(data.user_code)
        setStep('polling')

        const intervalSeconds = data.interval ?? 5
        const pollIntervalMs = (intervalSeconds + 1) * 1000 // Add 1s buffer
        const MAX_RETRIES = 20 // ~100 seconds max polling

        let retries = 0

        const poll = async (): Promise<void> => {
            if (isCancelledRef.current) return
            if (retries >= MAX_RETRIES) {
                if (!isCancelledRef.current) {
                    setStep('error')
                    setErrorMessage(t('auth.timeout'))
                }
                return
            }

            retries++
            const tokenResult = await authService.pollDeviceFlow(data.device_code)

            if (isCancelledRef.current) return

            if (tokenResult.success && tokenResult.data?.access_token) {
                // Get user profile first (token is in memory via setSessionToken in pollDeviceFlow)
                const userResult = await authService.getGitHubUser()

                if (isCancelledRef.current) return

                if (userResult.success && userResult.data) {
                    // Persist token keyed by GitHub login for multi-user support
                    await authService.saveToken(tokenResult.data.access_token, userResult.data.login)
                    setIsAuthenticated(true)
                    setUser(userResult.data)
                    setError(null)
                    navigate(ROUTES.REPOS)
                } else {
                    setStep('error')
                    setErrorMessage(userResult.error ?? t('auth.error'))
                }
                return
            }

            if (tokenResult.error === 'expired_token') {
                setStep('error')
                setErrorMessage(t('auth.timeout'))
                return
            }

            // authorization_pending, slow_down, or other — keep polling
            setTimeout(() => { void poll() }, pollIntervalMs)
        }

        // Start polling after the interval
        setTimeout(() => { void poll() }, pollIntervalMs)
    }, [navigate, setUser, setIsAuthenticated, setError])

    return (
        <div className="flex h-full flex-col items-center justify-center bg-background px-6">
            {/* Help button */}
            <div className="absolute right-4 top-4">
                <button
                    type="button"
                    onClick={() => setShowHelpModal(true)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-outline-variant text-label-caps font-label-caps text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus:outline-none"
                    aria-label={t('auth.helpTitle')}
                >
                    ?
                </button>
            </div>

            <div className="w-full max-w-sm">
                {/* Logo / Branding */}
                <div className="mb-10 text-center">
                    <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-container">
                        <span className="material-symbols-outlined text-on-secondary-container text-[28px]">forest</span>
                    </div>
                    <h1 className="text-headline-lg font-headline-lg text-primary">ForgeOS</h1>
                    <p className="mt-1 text-body-md text-on-surface-variant">
                        {t('auth.subtitle')}
                    </p>
                </div>

                {/* Content card */}
                <div className="tonal-surface rounded-xl p-6">
                    {step === 'idle' && (
                        <div className="text-center">
                            {/* Saved profile selector */}
                            {profiles.length > 0 && (
                                <div className="mb-5 space-y-2">
                                    <p className="mb-2 text-code-sm font-code-sm text-on-surface-variant">{t('auth.savedAccounts')}</p>
                                    {profiles.map((login) => (
                                        <div
                                            key={login}
                                            className="flex items-center gap-2 rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2"
                                        >
                                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-caps font-label-caps text-on-secondary-container">
                                                {login.slice(0, 2).toUpperCase()}
                                            </div>
                                            <span className="flex-1 truncate text-left text-body-md text-on-surface">
                                                @{login}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => { void handleSwitchProfile(login) }}
                                                    className="rounded px-2 py-1 text-label-caps font-label-caps text-primary transition-colors hover:bg-primary/10 focus:outline-none"
                                                >
                                                    {t('auth.switchProfile')}
                                                </button>
                                                <button
                                                    onClick={() => { void handleDeleteProfile(login) }}
                                                    className="material-symbols-outlined rounded p-1 text-on-surface-variant text-[16px] transition-colors hover:text-error focus:outline-none"
                                                    aria-label={`${t('auth.deleteProfile')} @${login}`}
                                                >
                                                    delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    <button
                                        onClick={() => { void handleStartAuth() }}
                                        className="mt-1 w-full text-label-caps font-label-caps text-on-surface-variant underline transition-colors hover:text-primary focus:outline-none"
                                    >
                                        {t('auth.addAccount')}
                                    </button>
                                </div>
                            )}

                            {profiles.length === 0 && (
                                <>
                                    <p className="mb-6 text-body-md text-on-surface-variant">
                                        {t('auth.description')}
                                    </p>
                                    <button
                                        onClick={() => { void handleStartAuth() }}
                                        className="w-full rounded-lg bg-primary px-4 py-2.5 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        {t('auth.connect')}
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {step === 'loading' && (
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                            <p className="text-body-md text-on-surface-variant">{t('auth.connecting')}</p>
                        </div>
                    )}

                    {step === 'polling' && deviceData && (
                        <div className="text-center">
                            <p className="mb-4 text-body-md text-on-surface-variant">
                                {t('auth.enterCode')}{' '}
                                <button
                                    onClick={() => { window.open(deviceData.verification_uri, '_blank') }}
                                    className="text-primary underline cursor-pointer bg-transparent border-none p-0 text-body-md"
                                >
                                    {deviceData.verification_uri}
                                </button>
                            </p>

                            <div className="mb-4 flex items-center justify-between rounded-lg border border-outline-variant/20 bg-surface-container-high px-4 py-3">
                                <span className="font-mono text-xl font-medium tracking-widest text-on-surface">
                                    {userCode}
                                </span>
                                <button
                                    onClick={() => { void handleCopyCode() }}
                                    title={t('auth.copyCode')}
                                    className="ml-3 rounded p-1 text-on-surface-variant transition-colors hover:text-primary focus:outline-none"
                                    aria-label={t('auth.copyCode')}
                                >
                                    {copiedCode ? (
                                        <span className="material-symbols-outlined text-primary text-[18px]">check</span>
                                    ) : (
                                        <span className="material-symbols-outlined text-[18px]">content_copy</span>
                                    )}
                                </button>
                            </div>

                            <div className="flex items-center justify-center gap-2">
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                                <p className="text-code-sm font-code-sm text-on-surface-variant">
                                    {t('auth.waiting')}
                                </p>
                            </div>
                        </div>
                    )}

                    {step === 'error' && (
                        <div className="text-center">
                            <p className="mb-4 text-body-md text-error">
                                {errorMessage ?? t('auth.error')}
                            </p>
                            <button
                                onClick={() => {
                                    setStep('idle')
                                    setErrorMessage(null)
                                    setDeviceData(null)
                                }}
                                className="w-full rounded-lg border border-outline-variant px-4 py-2.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus:outline-none"
                            >
                                {t('auth.retry')}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {showHelpModal && <HelpModal onClose={() => setShowHelpModal(false)} t={t} />}
        </div>
    )
}
