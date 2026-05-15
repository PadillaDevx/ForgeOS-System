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
import { ROUTES } from '../../constants/routes.constants'

type AuthStep = 'idle' | 'loading' | 'polling' | 'error'

interface DeviceFlowData {
    device_code: string
    user_code: string
    verification_uri: string
    interval: number
}

/**
 * AuthPage — entry point for GitHub login via device authorization flow.
 */
export default function AuthPage(): React.JSX.Element {
    const navigate = useNavigate()
    const { setUser, setIsAuthenticated, setError } = useAuthStore()

    const [step, setStep] = useState<AuthStep>('idle')
    const [deviceData, setDeviceData] = useState<DeviceFlowData | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [userCode, setUserCode] = useState<string>('')
    const isCancelledRef = useRef(false)

    useEffect(() => {
        isCancelledRef.current = false
        return () => {
            isCancelledRef.current = true
        }
    }, [])

    /**
     * Copies the user code to the clipboard.
     */
    const handleCopyCode = useCallback(async () => {
        if (userCode) {
            await navigator.clipboard.writeText(userCode)
        }
    }, [userCode])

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
                    setErrorMessage('Authentication timed out. Please try again.')
                }
                return
            }

            retries++
            const tokenResult = await ipc.pollDeviceFlow(data.device_code)

            if (isCancelledRef.current) return

            if (tokenResult.success && tokenResult.data?.access_token) {
                // Token received — save it and get user profile
                await ipc.saveToken(tokenResult.data.access_token)

                const userResult = await ipc.getGitHubUser()

                if (isCancelledRef.current) return

                if (userResult.success && userResult.data) {
                    setIsAuthenticated(true)
                    setUser(userResult.data)
                    setError(null)
                    navigate(ROUTES.REPOS)
                } else {
                    setStep('error')
                    setErrorMessage(userResult.error ?? 'Failed to fetch user profile')
                }
                return
            }

            if (tokenResult.error === 'expired_token') {
                setStep('error')
                setErrorMessage('Authentication timed out. Please try again.')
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
                        GitHub development traceability
                    </p>
                </div>

                {/* Content card */}
                <div className="rounded-xl border border-evergreen-border bg-evergreen-card p-6">
                    {step === 'idle' && (
                        <div className="text-center">
                            <p className="mb-6 font-sans text-sm text-evergreen-muted">
                                Connect your GitHub account to start tracking your development sessions.
                            </p>
                            <button
                                onClick={() => { void handleStartAuth() }}
                                className="w-full rounded-lg bg-evergreen-accent px-4 py-2.5 font-sans text-sm font-medium text-evergreen-accent-bright transition-colors hover:bg-evergreen-accent/80 focus:outline-none focus:ring-2 focus:ring-evergreen-accent-bright focus:ring-offset-2 focus:ring-offset-evergreen-card"
                            >
                                Sign in with GitHub
                            </button>
                        </div>
                    )}

                    {step === 'loading' && (
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                            <p className="font-sans text-sm text-evergreen-muted">Connecting to GitHub…</p>
                        </div>
                    )}

                    {step === 'polling' && deviceData && (
                        <div className="text-center">
                            <p className="mb-4 font-sans text-sm text-evergreen-muted">
                                Enter this code at{' '}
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
                                    title="Copy code"
                                    className="ml-3 rounded p-1 text-evergreen-muted transition-colors hover:text-evergreen-text focus:outline-none"
                                    aria-label="Copy user code"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                        />
                                    </svg>
                                </button>
                            </div>

                            {step === 'polling' && (
                                <div className="flex items-center justify-center gap-2">
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-evergreen-border border-t-evergreen-accent-bright" />
                                    <p className="font-sans text-xs text-evergreen-muted">
                                        Waiting for authorization…
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 'error' && (
                        <div className="text-center">
                            <p className="mb-4 font-sans text-sm text-red-400">
                                {errorMessage ?? 'An error occurred. Please try again.'}
                            </p>
                            <button
                                onClick={() => {
                                    setStep('idle')
                                    setErrorMessage(null)
                                    setDeviceData(null)
                                }}
                                className="w-full rounded-lg border border-evergreen-border px-4 py-2.5 font-sans text-sm text-evergreen-muted transition-colors hover:border-evergreen-accent-bright hover:text-evergreen-text focus:outline-none"
                            >
                                Try again
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
