/**
 * AuthPage.tsx
 *
 * Página de autenticación mediante el flujo OAuth de dispositivo de GitHub.
 * Guía al usuario a través del proceso de autorización:
 * 1. Solicitar el código de dispositivo
 * 2. Mostrar el código de usuario para introducirlo en github.com/login/device
 * 3. Consultar el token hasta que el usuario complete la autorización
 * 4. Al completar, obtener el perfil y redirigir a la app
 */

import React, { useState } from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import { useAuthFlow } from './useAuthFlow'
import { AuthHelpModal } from './AuthHelpModal'
import * as githubService from '../../services/github.service'

/**
 * AuthPage — punto de entrada para la autenticación con GitHub Device Flow.
 */
export default function AuthPage(): React.JSX.Element {
    const { t } = useTranslation()
    const [showHelpModal, setShowHelpModal] = useState(false)
    const {
        step, deviceData, errorMessage, userCode, profiles, copiedCode,
        handleCopyCode, handleSwitchProfile, handleDeleteProfile, handleStartAuth, handleRetry,
    } = useAuthFlow()

    return (
        <div className="flex h-full flex-col items-center justify-center bg-background px-6">
            {/* Botón de ayuda */}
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
                    <h1 className="text-headline-lg font-headline-lg text-primary">Forge OS</h1>
                    <p className="mt-1 text-body-md text-on-surface-variant">{t('auth.subtitle')}</p>
                </div>

                {/* Tarjeta de contenido */}
                <div className="tonal-surface rounded-xl p-6">
                    {step === 'idle' && (
                        <div className="text-center">
                            {profiles.length > 0 ? (
                                <div className="mb-5 space-y-2">
                                    <p className="mb-2 text-code-sm font-code-sm text-on-surface-variant">{t('auth.savedAccounts')}</p>
                                    {profiles.map((login) => (
                                        <div key={login} className="flex items-center gap-2 rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2">
                                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-caps font-label-caps text-on-secondary-container">
                                                {login.slice(0, 2).toUpperCase()}
                                            </div>
                                            <span className="flex-1 truncate text-left text-body-md text-on-surface">@{login}</span>
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => { void handleSwitchProfile(login) }} className="rounded px-2 py-1 text-label-caps font-label-caps text-primary transition-colors hover:bg-primary/10 focus:outline-none">
                                                    {t('auth.switchProfile')}
                                                </button>
                                                <button onClick={() => { void handleDeleteProfile(login) }} className="material-symbols-outlined rounded p-1 text-on-surface-variant text-[16px] transition-colors hover:text-error focus:outline-none" aria-label={`${t('auth.deleteProfile')} @${login}`}>
                                                    delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    <button onClick={() => { void handleStartAuth() }} className="mt-1 w-full text-label-caps font-label-caps text-on-surface-variant underline transition-colors hover:text-primary focus:outline-none">
                                        {t('auth.addAccount')}
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <p className="mb-6 text-body-md text-on-surface-variant">{t('auth.description')}</p>
                                    <button onClick={() => { void handleStartAuth() }} className="w-full rounded-lg bg-primary px-4 py-2.5 text-label-caps font-label-caps font-medium text-on-primary transition-colors hover:bg-primary/80 focus:outline-none focus:ring-2 focus:ring-primary">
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
                                <button onClick={() => { void githubService.openExternal(deviceData.verification_uri) }} className="text-primary underline cursor-pointer bg-transparent border-none p-0 text-body-md">
                                    {deviceData.verification_uri}
                                </button>
                            </p>
                            <div className="mb-4 flex items-center justify-between rounded-lg border border-outline-variant/20 bg-surface-container-high px-4 py-3">
                                <span className="font-mono text-xl font-medium tracking-widest text-on-surface">{userCode}</span>
                                <button onClick={() => { void handleCopyCode() }} title={t('auth.copyCode')} className="ml-3 rounded p-1 text-on-surface-variant transition-colors hover:text-primary focus:outline-none" aria-label={t('auth.copyCode')}>
                                    {copiedCode
                                        ? <span className="material-symbols-outlined text-primary text-[18px]">check</span>
                                        : <span className="material-symbols-outlined text-[18px]">content_copy</span>
                                    }
                                </button>
                            </div>
                            <div className="flex items-center justify-center gap-2">
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                                <p className="text-code-sm font-code-sm text-on-surface-variant">{t('auth.waiting')}</p>
                            </div>
                        </div>
                    )}

                    {step === 'error' && (
                        <div className="text-center">
                            <p className="mb-4 text-body-md text-error">{errorMessage ?? t('auth.error')}</p>
                            <button onClick={handleRetry} className="w-full rounded-lg border border-outline-variant px-4 py-2.5 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus:outline-none">
                                {t('auth.retry')}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {showHelpModal && <AuthHelpModal onClose={() => setShowHelpModal(false)} />}
        </div>
    )
}
