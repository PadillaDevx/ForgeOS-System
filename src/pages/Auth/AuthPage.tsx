/**
 * @file AuthPage.tsx
 * @description GitHub OAuth device flow authentication page.
 * Guides the user through the device authorization process:
 * 1. Request device code from GitHub
 * 2. Display user code for entry at github.com/login/device
 * 3. Poll for token completion
 * 4. On success, fetch user profile and redirect to app
 */

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as ipc from '../../services/ipc.bridge'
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
            <div className="w-full max-w-md rounded-xl border border-evergreen-border bg-evergreen-card p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-sans text-base font-semibold text-evergreen-text">{t('auth.helpTitle')}</h2>
                    <button
                        onClick={onClose}
                        className="rounded p-1 text-evergreen-muted transition-colors hover:text-evergreen-text focus:outline-none"
                        aria-label="Close"
                    >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <ol className="space-y-3">
                    {(['auth.helpStep1', 'auth.helpStep2', 'auth.helpStep3', 'auth.helpStep4'] as TranslationKey[]).map((key, i) => (
                        <li key={key} className="flex gap-3">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-evergreen-accent text-xs font-semibold text-evergreen-accent-bright">
                                {i + 1}
                            </span>
                            <p className="font-sans text-sm text-evergreen-muted">{t(key)}</p>
                        </li>
                    ))}
                </ol>
                <button
                    onClick={onClose}
                    className="mt-5 w-full rounded-lg bg-evergreen-accent px-4 py-2 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none"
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
            const result = await ipc.listProfiles()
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
        const switchResult = await ipc.switchProfile(login)
        if (isCancelledRef.current) return
        if (!switchResult.success) {
            setStep('error')
            setErrorMessage(switchResult.error ?? t('auth.error'))
            return
        }
        const userResult = await ipc.getGitHubUser()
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
        const result = await ipc.deleteProfile(login)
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

        const deviceResult = await ipc.startDeviceFlow()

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
            const tokenResult = await ipc.pollDeviceFlow(data.device_code)

            if (isCancelledRef.current) return

            if (tokenResult.success && tokenResult.data?.access_token) {
                // Get user profile first (token is in memory via setSessionToken in pollDeviceFlow)
                const userResult = await ipc.getGitHubUser()

                if (isCancelledRef.current) return

                if (userResult.success && userResult.data) {
                    // Persist token keyed by GitHub login for multi-user support
                    await ipc.saveToken(tokenResult.data.access_token, userResult.data.login)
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
        <div className="flex h-full flex-col items-center justify-center bg-evergreen-bg px-6">
            {/* Help button */}
            <div className="absolute right-4 top-4">
                <button
                    type="button"
                    onClick={() => setShowHelpModal(true)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-evergreen-border text-xs font-semibold text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
                    aria-label={t('auth.helpTitle')}
                >
                    ?
                </button>
            </div>

            <div className="w-full max-w-sm">
                {/* Logo / Branding */}
                <div className="mb-10 text-center">
                    <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-evergreen-accent">
                        <svg
                            className="h-7 w-7 text-evergreen-accent-bright"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                            />
                        </svg>
                    </div>
                    <h1 className="font-sans text-2xl font-semibold text-evergreen-text">DevTrack</h1>
                    <p className="mt-1 font-sans text-sm text-evergreen-muted">
                        {t('auth.subtitle')}
                    </p>
                </div>

                {/* Content card */}
                <div className="rounded-xl border border-evergreen-border bg-evergreen-card p-6">
                    {step === 'idle' && (
                        <div className="text-center">
                            {/* Saved profile selector */}
                            {profiles.length > 0 && (
                                <div className="mb-5 space-y-2">
                                    <p className="mb-2 font-sans text-xs text-evergreen-muted">{t('auth.savedAccounts')}</p>
                                    {profiles.map((login) => (
                                        <div
                                            key={login}
                                            className="flex items-center gap-2 rounded-lg border border-evergreen-border bg-evergreen-bg px-3 py-2"
                                        >
                                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-evergreen-accent text-xs font-semibold text-evergreen-accent-bright">
                                                {login.slice(0, 2).toUpperCase()}
                                            </div>
                                            <span className="flex-1 truncate text-left font-sans text-sm text-evergreen-text">
                                                @{login}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => { void handleSwitchProfile(login) }}
                                                    className="rounded px-2 py-1 font-sans text-xs text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/20 focus:outline-none"
                                                >
                                                    {t('auth.switchProfile')}
                                                </button>
                                                <button
                                                    onClick={() => { void handleDeleteProfile(login) }}
                                                    className="rounded p-1 text-evergreen-muted transition-colors hover:text-red-400 focus:outline-none"
                                                    aria-label={`${t('auth.deleteProfile')} @${login}`}
                                                >
                                                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    <button
                                        onClick={() => { void handleStartAuth() }}
                                        className="mt-1 w-full text-xs text-evergreen-muted underline transition-colors hover:text-evergreen-text focus:outline-none"
                                    >
                                        {t('auth.addAccount')}
                                    </button>
                                </div>
                            )}

                            {profiles.length === 0 && (
                                <>
                                    <p className="mb-6 font-sans text-sm text-evergreen-muted">
                                        {t('auth.description')}
                                    </p>
                                    <button
                                        onClick={() => { void handleStartAuth() }}
                                        className="w-full rounded-lg bg-evergreen-accent px-4 py-2.5 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright focus:ring-offset-2 focus:ring-offset-evergreen-card"
                                    >
                                        {t('auth.connect')}
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {step === 'loading' && (
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                            <p className="font-sans text-sm text-evergreen-muted">{t('auth.connecting')}</p>
                        </div>
                    )}

                    {step === 'polling' && deviceData && (
                        <div className="text-center">
                            <p className="mb-4 font-sans text-sm text-evergreen-muted">
                                {t('auth.enterCode')}{' '}
                                <button
                                    onClick={() => { window.open(deviceData.verification_uri, '_blank') }}
                                    className="text-evergreen-accent-bright underline cursor-pointer bg-transparent border-none p-0 font-sans text-sm"
                                >
                                    {deviceData.verification_uri}
                                </button>
                            </p>

                            <div className="mb-4 flex items-center justify-between rounded-lg border border-evergreen-border bg-evergreen-bg px-4 py-3">
                                <span className="font-mono text-xl font-medium tracking-widest text-evergreen-text">
                                    {userCode}
                                </span>
                                <button
                                    onClick={() => { void handleCopyCode() }}
                                    title={t('auth.copyCode')}
                                    className="ml-3 rounded p-1 text-evergreen-muted transition-colors hover:text-evergreen-text focus:outline-none"
                                    aria-label={t('auth.copyCode')}
                                >
                                    {copiedCode ? (
                                        <svg className="h-4 w-4 text-evergreen-accent-bright" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    ) : (
                                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                    )}
                                </button>
                            </div>

                            <div className="flex items-center justify-center gap-2">
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                                <p className="font-sans text-xs text-evergreen-muted">
                                    {t('auth.waiting')}
                                </p>
                            </div>
                        </div>
                    )}

                    {step === 'error' && (
                        <div className="text-center">
                            <p className="mb-4 font-sans text-sm text-red-400">
                                {errorMessage ?? t('auth.error')}
                            </p>
                            <button
                                onClick={() => {
                                    setStep('idle')
                                    setErrorMessage(null)
                                    setDeviceData(null)
                                }}
                                className="w-full rounded-lg border border-evergreen-border px-4 py-2.5 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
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
