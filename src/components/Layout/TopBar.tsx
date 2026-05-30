/**
 * TopBar.tsx
 *
 * Barra superior global — búsqueda, cambio de idioma, cambio de tema,
 * notificaciones y avatar de usuario. Se muestra sobre todas las rutas autenticadas.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useAuthStore } from '../../store/auth.store'
import { useLanguageStore } from '../../store/language.store'
import { useThemeStore } from '../../store/theme.store'
import { useTranslation } from '../../hooks/useTranslation'
import * as authService from '../../services/auth.service'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../constants/routes.constants'
import type { GitHubNotification } from '../../types/github.types'
import * as ipc from '../../services/ipc.bridge'

interface TopBarProps {
    /** Optional placeholder text for the search input. */
    searchPlaceholder?: string
    /** Optional controlled search value. */
    searchValue?: string
    /** Optional change handler — when omitted the search is purely decorative. */
    onSearchChange?: (value: string) => void
}

/**
 * TopBar — barra superior fija de la aplicación, utilizada por AppShell.
 */
export default function TopBar({
    searchPlaceholder,
    searchValue,
    onSearchChange,
}: TopBarProps): React.JSX.Element {
    const { user, reset: resetAuth } = useAuthStore()
    const { language, toggleLanguage } = useLanguageStore()
    const { theme, toggleTheme } = useThemeStore()
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [menuOpen, setMenuOpen] = useState(false)
    const [notifOpen, setNotifOpen] = useState(false)
    const [notifications, setNotifications] = useState<GitHubNotification[]>([])
    const [notifLoading, setNotifLoading] = useState(false)
    const notifRef = useRef<HTMLDivElement>(null)

    const fetchNotifications = useCallback(async () => {
        setNotifLoading(true)
        const result = await ipc.getGitHubNotifications()
        if (result.success && result.data) setNotifications(result.data)
        setNotifLoading(false)
    }, [])

    const handleMarkAllRead = useCallback(async () => {
        await ipc.markAllGitHubNotificationsRead()
        setNotifications([])
    }, [])

    const openNotifUrl = useCallback((n: GitHubNotification) => {
        const raw = n.subject.url
        let htmlUrl = n.repository.html_url
        if (raw) {
            const issue = raw.match(/api\.github\.com\/repos\/(.+?)\/issues\/(\d+)/)
            const pr = raw.match(/api\.github\.com\/repos\/(.+?)\/pulls\/(\d+)/)
            if (issue) htmlUrl = `https://github.com/${issue[1]}/issues/${issue[2]}`
            else if (pr) htmlUrl = `https://github.com/${pr[1]}/pull/${pr[2]}`
        }
        void ipc.openExternal(htmlUrl)
        setNotifOpen(false)
    }, [])

    // Close dropdown on outside click
    useEffect(() => {
        if (!notifOpen) return
        const handler = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [notifOpen])

    const unreadCount = notifications.filter((n) => n.unread).length

    const placeholder = searchPlaceholder ?? t('topbar.searchPlaceholder')

    const handleLogout = async (): Promise<void> => {
        await authService.logout()
        resetAuth()
        navigate(ROUTES.AUTH)
    }

    return (
        <header className="sticky top-0 z-40 flex items-center h-16 px-margin-desktop bg-surface/80 backdrop-blur-md border-b border-outline-variant/10">
            {/* Spacer izquierdo — mantiene la barra centrada */}
            <div className="flex-1" />

            {/* Search — centrada */}
            <div className="relative w-full max-w-lg">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px] pointer-events-none">
                    search
                </span>
                <input
                    type="search"
                    value={searchValue ?? ''}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    placeholder={placeholder}
                    aria-label={placeholder}
                    className="w-full bg-surface-container-high rounded-full py-2 pl-10 pr-4 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-1 focus:ring-primary border border-outline-variant/10"
                />
            </div>

            {/* Right side actions */}
            <div className="flex-1 flex items-center justify-end gap-2">
                {/* Language toggle */}
                <div
                    role="radiogroup"
                    aria-label="Language"
                    className="inline-flex items-center h-7 rounded-full bg-surface-container-high border border-outline-variant/15 px-1 hover:border-outline-variant/25 active:scale-[0.97] transition-all duration-[220ms] ease-out"
                >
                    <button
                        type="button"
                        role="radio"
                        aria-checked={language === 'en'}
                        onClick={() => language !== 'en' && toggleLanguage()}
                        title="English"
                        className={[
                            'h-5 px-2.5 rounded-full text-label-caps font-label-caps transition-all duration-[220ms] ease-out',
                            language === 'en'
                                ? 'bg-primary text-on-primary shadow-sm scale-100'
                                : 'text-on-surface-variant hover:text-on-surface scale-95 hover:scale-100',
                        ].join(' ')}
                    >
                        EN
                    </button>
                    <button
                        type="button"
                        role="radio"
                        aria-checked={language === 'es'}
                        onClick={() => language !== 'es' && toggleLanguage()}
                        title="Español"
                        className={[
                            'h-5 px-2.5 rounded-full text-label-caps font-label-caps transition-all duration-[220ms] ease-out',
                            language === 'es'
                                ? 'bg-primary text-on-primary shadow-sm scale-100'
                                : 'text-on-surface-variant hover:text-on-surface scale-95 hover:scale-100',
                        ].join(' ')}
                    >
                        ES
                    </button>
                </div>

                {/* Theme toggle */}
                <div
                    role="radiogroup"
                    aria-label="Theme"
                    className="inline-flex items-center h-7 rounded-full bg-surface-container-high border border-outline-variant/15 px-1 hover:border-outline-variant/25 active:scale-[0.97] transition-all duration-[220ms] ease-out"
                >
                    <button
                        type="button"
                        role="radio"
                        aria-checked={theme === 'light'}
                        onClick={() => theme !== 'light' && toggleTheme()}
                        title="Light mode"
                        className={[
                            'w-12 h-5 rounded-full flex items-center justify-center gap-1.5 transition-all duration-[220ms] ease-out',
                            theme === 'light'
                                ? 'bg-primary text-on-primary shadow-sm scale-100'
                                : 'text-on-surface-variant hover:text-on-surface scale-95 hover:scale-100',
                        ].join(' ')}
                    >
                        <span className="material-symbols-outlined text-[12px] leading-none">light_mode</span>
                    </button>
                    <button
                        type="button"
                        role="radio"
                        aria-checked={theme === 'dark'}
                        onClick={() => theme !== 'dark' && toggleTheme()}
                        title="Dark mode"
                        className={[
                            'w-12 h-5 rounded-full flex items-center justify-center gap-1.5 transition-all duration-[220ms] ease-out',
                            theme === 'dark'
                                ? 'bg-primary text-on-primary shadow-sm scale-100'
                                : 'text-on-surface-variant hover:text-on-surface scale-95 hover:scale-100',
                        ].join(' ')}
                    >
                        <span className="material-symbols-outlined text-[12px] leading-none">dark_mode</span>
                    </button>
                </div>

                {/* Notifications */}
                <div ref={notifRef} className="relative">
                    <button
                        type="button"
                        aria-label="Notifications"
                        onClick={() => {
                            const next = !notifOpen
                            setNotifOpen(next)
                            if (next && notifications.length === 0) void fetchNotifications()
                        }}
                        className="relative w-9 h-9 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors"
                    >
                        <span className="material-symbols-outlined text-[20px]">notifications</span>
                        {unreadCount > 0 && (
                            <span
                                aria-label={`${unreadCount} unread`}
                                className="absolute top-1.5 right-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-primary ring-2 ring-surface text-[10px] font-semibold text-on-primary px-0.5"
                            >
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                        {unreadCount === 0 && notifications.length > 0 && (
                            <span aria-hidden="true" className="absolute top-2 right-2 w-2 h-2 rounded-full bg-outline-variant ring-2 ring-surface" />
                        )}
                        {unreadCount === 0 && notifications.length === 0 && !notifOpen && (
                            <span aria-hidden="true" className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary ring-2 ring-surface" />
                        )}
                    </button>

                    {notifOpen && (
                        <div className="absolute right-0 top-11 z-40 w-80 rounded-xl border border-outline-variant/20 bg-surface-container shadow-xl overflow-hidden">
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/10">
                                <span className="text-label-caps font-label-caps text-on-surface-variant uppercase tracking-wide">
                                    {t('notifications.title')}
                                </span>
                                {notifications.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => void handleMarkAllRead()}
                                        className="text-label-sm text-primary hover:underline transition-colors"
                                    >
                                        {t('notifications.markAllRead')}
                                    </button>
                                )}
                            </div>

                            {/* Body */}
                            <div className="max-h-80 overflow-y-auto">
                                {notifLoading ? (
                                    <div className="flex items-center justify-center py-8 text-on-surface-variant text-body-sm">
                                        <span className="material-symbols-outlined text-[18px] animate-spin mr-2">progress_activity</span>
                                        {t('notifications.loading')}
                                    </div>
                                ) : notifications.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 gap-2 text-on-surface-variant">
                                        <span className="material-symbols-outlined text-[32px] opacity-40">notifications_none</span>
                                        <span className="text-body-sm">{t('notifications.empty')}</span>
                                    </div>
                                ) : (
                                    <ul>
                                        {notifications.map((n) => (
                                            <li key={n.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => openNotifUrl(n)}
                                                    className="w-full flex items-start gap-3 px-4 py-3 hover:bg-surface-container-highest transition-colors text-left"
                                                >
                                                    <span className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${n.unread ? 'text-primary' : 'text-on-surface-variant'}`}>
                                                        {n.subject.type === 'PullRequest' ? 'merge' :
                                                            n.subject.type === 'Release' ? 'new_releases' :
                                                                n.subject.type === 'Commit' ? 'commit' :
                                                                    n.subject.type === 'RepositoryInvitation' ? 'person_add' :
                                                                        'error_outline'}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className={`text-body-sm truncate ${n.unread ? 'text-on-surface font-medium' : 'text-on-surface-variant'}`}>
                                                            {n.subject.title}
                                                        </p>
                                                        <p className="text-label-sm text-on-surface-variant truncate mt-0.5">
                                                            {n.repository.full_name}
                                                        </p>
                                                    </div>
                                                    {n.unread && (
                                                        <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1" />
                                                    )}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="border-t border-outline-variant/10 px-4 py-2">
                                <button
                                    type="button"
                                    onClick={() => { void ipc.openExternal('https://github.com/notifications'); setNotifOpen(false) }}
                                    className="w-full text-center text-label-sm text-on-surface-variant hover:text-primary transition-colors py-1"
                                >
                                    {t('notifications.viewOnGitHub')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Avatar / menu */}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setMenuOpen((v) => !v)}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        aria-label="Account menu"
                        className="ml-2 w-9 h-9 rounded-full overflow-hidden ring-2 ring-transparent hover:ring-primary/40 transition-all"
                    >
                        {user?.avatar_url ? (
                            <img
                                src={user.avatar_url}
                                alt={user.login}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <span className="flex h-full w-full items-center justify-center bg-primary-container text-on-primary-container text-[12px] font-semibold">
                                {(user?.login ?? '??').slice(0, 2).toUpperCase()}
                            </span>
                        )}
                    </button>
                    {menuOpen && (
                        <>
                            {/* Backdrop to close menu on outside click */}
                            <button
                                type="button"
                                tabIndex={-1}
                                aria-hidden="true"
                                onClick={() => setMenuOpen(false)}
                                className="fixed inset-0 z-30 cursor-default"
                            />
                            <div
                                role="menu"
                                className="absolute right-0 top-11 z-40 min-w-[200px] rounded-xl border border-outline-variant/20 bg-surface-container shadow-xl p-2"
                            >
                                {user && (
                                    <div className="px-3 py-2 border-b border-outline-variant/10 mb-1">
                                        <p className="text-code-sm font-code-sm text-on-surface truncate">
                                            {user.login}
                                        </p>
                                        {user.name && (
                                            <p className="text-code-sm font-code-sm text-on-surface-variant truncate">
                                                {user.name}
                                            </p>
                                        )}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false)
                                        void handleLogout()
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-label-caps font-label-caps text-on-surface-variant hover:bg-surface-container-highest hover:text-error transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[18px]">logout</span>
                                    {t('nav.logout')}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    )
}
