/**
 * useAuthFlow.ts
 *
 * Hook que encapsula el flujo OAuth de dispositivo de GitHub:
 * solicitar código, copiar al portapapeles, hacer polling del token,
 * cambiar de perfil guardado y eliminar perfiles.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as authService from '../../services/auth.service'
import { useAuthStore } from '../../store/auth.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'

export type AuthStep = 'idle' | 'loading' | 'polling' | 'error'

export interface DeviceFlowData {
    device_code: string
    user_code: string
    verification_uri: string
    interval: number
}

/**
 * Estado y acciones del flujo de autenticación OAuth de GitHub.
 */
export function useAuthFlow() {
    const navigate = useNavigate()
    const { setUser, setIsAuthenticated, setError } = useAuthStore()
    const { t } = useTranslation()

    const [step, setStep] = useState<AuthStep>('idle')
    const [deviceData, setDeviceData] = useState<DeviceFlowData | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [userCode, setUserCode] = useState('')
    const [profiles, setProfiles] = useState<string[]>([])
    const [copiedCode, setCopiedCode] = useState(false)
    const isCancelledRef = useRef(false)

    useEffect(() => {
        isCancelledRef.current = false
        return () => { isCancelledRef.current = true }
    }, [])

    useEffect(() => {
        const load = async (): Promise<void> => {
            const result = await authService.listProfiles()
            if (result.success && result.data) setProfiles(result.data.profiles)
        }
        void load()
    }, [])

    const handleCopyCode = useCallback(async (): Promise<void> => {
        if (!userCode) return
        await navigator.clipboard.writeText(userCode)
        setCopiedCode(true)
        setTimeout(() => setCopiedCode(false), 2000)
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
        if (result.success) setProfiles((prev) => prev.filter((p) => p !== login))
    }, [])

    const handleStartAuth = useCallback(async (): Promise<void> => {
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

        const pollIntervalMs = ((data.interval ?? 5) + 1) * 1000
        const MAX_RETRIES = 20
        let retries = 0

        const poll = async (): Promise<void> => {
            if (isCancelledRef.current) return
            if (retries >= MAX_RETRIES) {
                if (!isCancelledRef.current) { setStep('error'); setErrorMessage(t('auth.timeout')) }
                return
            }
            retries++
            const tokenResult = await authService.pollDeviceFlow(data.device_code)
            if (isCancelledRef.current) return
            if (tokenResult.success && tokenResult.data?.access_token) {
                const userResult = await authService.getGitHubUser()
                if (isCancelledRef.current) return
                if (userResult.success && userResult.data) {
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
                setStep('error'); setErrorMessage(t('auth.timeout')); return
            }
            setTimeout(() => { void poll() }, pollIntervalMs)
        }
        setTimeout(() => { void poll() }, pollIntervalMs)
    }, [navigate, setUser, setIsAuthenticated, setError, t])

    const handleRetry = (): void => {
        setStep('idle')
        setErrorMessage(null)
        setDeviceData(null)
    }

    return {
        step, deviceData, errorMessage, userCode, profiles, copiedCode,
        handleCopyCode, handleSwitchProfile, handleDeleteProfile, handleStartAuth, handleRetry,
    }
}
