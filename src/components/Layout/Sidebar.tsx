/**
 * @file Sidebar.tsx
 * @description Application sidebar navigation component.
 * Collapsed (w-14, icon-only) / expanded (w-52) with smooth transition.
 */

import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useUiStore } from '../../store/ui.store'
import { useAuthStore } from '../../store/auth.store'
import { useLanguageStore } from '../../store/language.store'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import * as ipc from '../../services/ipc.bridge'

// ─── Inline SVG icons ─────────────────────────────────────────────────────────

function FolderIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
        </svg>
    )
}

function TimerIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="13" r="8" />
            <polyline points="12,9 12,13 14.5,15" />
            <path d="M9.5 3h5" />
            <path d="M12 3v2" />
        </svg>
    )
}

function ClockIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <polyline points="12,7 12,12 15,15" />
        </svg>
    )
}

function BarChartIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="4" y="14" width="4" height="6" rx="0.5" />
            <rect x="10" y="9" width="4" height="11" rx="0.5" />
            <rect x="16" y="5" width="4" height="15" rx="0.5" />
        </svg>
    )
}

function GridIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="3" y="3" width="8" height="8" rx="1" />
            <rect x="13" y="3" width="8" height="8" rx="1" />
            <rect x="3" y="13" width="8" height="8" rx="1" />
            <rect x="13" y="13" width="8" height="8" rx="1" />
        </svg>
    )
}

function ChevronLeftIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <polyline points="15,18 9,12 15,6" />
        </svg>
    )
}

function LogoutIcon({ className }: { className?: string }): React.JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16,17 21,12 16,7" />
            <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
    )
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Sidebar(): React.JSX.Element {
    const { isSidebarCollapsed, toggleSidebar } = useUiStore()
    const { user, reset: resetAuth } = useAuthStore()
    const { language, toggleLanguage } = useLanguageStore()
    const { t } = useTranslation()
    const navigate = useNavigate()

    const navItems = [
        { label: t('nav.repos'), path: ROUTES.REPOS, Icon: FolderIcon },
        { label: t('nav.session'), path: ROUTES.SESSION, Icon: TimerIcon },
        { label: t('nav.history'), path: ROUTES.HISTORY, Icon: ClockIcon },
        { label: t('nav.metrics'), path: ROUTES.METRICS, Icon: BarChartIcon },
        { label: t('nav.projects'), path: ROUTES.PROJECTS, Icon: GridIcon },
    ]

    const handleLogout = async (): Promise<void> => {
        await ipc.logout()
        resetAuth()
        navigate(ROUTES.AUTH)
    }

    const initials = user?.login ? user.login.slice(0, 2).toUpperCase() : '??'

    return (
        <nav
            className={[
                'flex h-full flex-col bg-evergreen-sidebar border-r border-evergreen-border',
                'transition-[width] duration-200 ease-in-out shrink-0 overflow-hidden',
                isSidebarCollapsed ? 'w-14' : 'w-52',
            ].join(' ')}
        >
            {/* ── Header ─────────────────────────────────────── */}
            <div className="flex h-14 items-center border-b border-evergreen-border px-2">
                {!isSidebarCollapsed && (
                    <span className="flex-1 truncate pl-1 text-sm font-semibold tracking-wide text-evergreen-accent-bright">
                        DevTrack
                    </span>
                )}
                <button
                    type="button"
                    onClick={toggleSidebar}
                    className={[
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded',
                        'text-evergreen-muted hover:bg-evergreen-card hover:text-evergreen-text',
                        'transition-colors duration-150',
                        isSidebarCollapsed ? 'mx-auto' : '',
                    ].join(' ')}
                    aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    <ChevronLeftIcon
                        className={[
                            'h-4 w-4 transition-transform duration-200',
                            isSidebarCollapsed ? 'rotate-180' : '',
                        ].join(' ')}
                    />
                </button>
            </div>

            {/* ── Navigation links ───────────────────────────── */}
            <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
                {navItems.map(({ label, path, Icon }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end
                        title={isSidebarCollapsed ? label : undefined}
                        className={({ isActive }) =>
                            [
                                'flex items-center gap-3 rounded px-2 py-2 text-sm',
                                'transition-colors duration-150',
                                isSidebarCollapsed ? 'justify-center' : '',
                                isActive
                                    ? 'bg-evergreen-accent text-evergreen-accent-bright'
                                    : 'text-evergreen-muted hover:bg-evergreen-card hover:text-evergreen-text',
                            ].join(' ')
                        }
                    >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!isSidebarCollapsed && <span className="truncate">{label}</span>}
                    </NavLink>
                ))}
            </div>

            {/* ── Language toggle ────────────────────────────── */}
            <div className="border-t border-evergreen-border px-2 py-2">
                <button
                    type="button"
                    onClick={toggleLanguage}
                    className="flex w-full items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs text-evergreen-muted hover:bg-evergreen-card hover:text-evergreen-text transition-colors"
                    title="Toggle language"
                >
                    {isSidebarCollapsed ? (
                        <span className="font-mono font-bold">{language.toUpperCase()}</span>
                    ) : (
                        <>
                            <span className={language === 'es' ? 'text-evergreen-accent-bright font-semibold' : ''}>
                                ES
                            </span>
                            <span className="text-evergreen-border">/</span>
                            <span className={language === 'en' ? 'text-evergreen-accent-bright font-semibold' : ''}>
                                EN
                            </span>
                        </>
                    )}
                </button>
            </div>

            {/* ── User section ───────────────────────────────── */}
            <div className="border-t border-evergreen-border p-2">
                <div
                    className={[
                        'flex items-center gap-2',
                        isSidebarCollapsed ? 'flex-col' : '',
                    ].join(' ')}
                >
                    {/* Avatar with initials */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-evergreen-accent text-xs font-semibold text-evergreen-accent-bright">
                        {initials}
                    </div>

                    {/* Username */}
                    {!isSidebarCollapsed && (
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-evergreen-text">
                                {user?.login ?? 'Unknown'}
                            </p>
                            <p className="text-xs text-evergreen-muted">GitHub</p>
                        </div>
                    )}

                    {/* Logout button */}
                    <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className={[
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded',
                            'text-evergreen-muted hover:bg-red-900/20 hover:text-red-400',
                            'transition-colors duration-150',
                            isSidebarCollapsed ? 'mt-0.5' : '',
                        ].join(' ')}
                        aria-label={t('nav.logout')}
                        title={t('nav.logout')}
                    >
                        <LogoutIcon className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </nav>
    )
}
