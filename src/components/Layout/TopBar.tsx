/**
 * TopBar.tsx
 *
 * Barra superior global — búsqueda, cambio de idioma, cambio de tema,
 * notificaciones y avatar de usuario. Se muestra sobre todas las rutas autenticadas.
 */

import React, { useState } from 'react'
import { useAuthStore } from '../../store/auth.store'
import { useLanguageStore } from '../../store/language.store'
import { useThemeStore } from '../../store/theme.store'
import { useTranslation } from '../../hooks/useTranslation'
import * as authService from '../../services/auth.service'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../constants/routes.constants'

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
            <div className="flex-1 flex items-center justify-end gap-1">
                {/* Language toggle */}
                <button
                    type="button"
                    onClick={toggleLanguage}
                    title={language === 'es' ? 'Switch to English' : 'Cambiar a Español'}
                    className="px-3 py-1.5 rounded-full text-label-caps font-label-caps text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors"
                >
                    {language === 'es' ? 'EN / ES' : 'ES / EN'}
                </button>

                {/* Theme toggle */}
                <button
                    type="button"
                    onClick={toggleTheme}
                    title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                    aria-label="Toggle theme"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors"
                >
                    <span className="material-symbols-outlined text-[20px]">
                        {theme === 'dark' ? 'dark_mode' : 'light_mode'}
                    </span>
                </button>

                {/* Notifications */}
                <button
                    type="button"
                    aria-label="Notifications"
                    className="relative w-9 h-9 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors"
                >
                    <span className="material-symbols-outlined text-[20px]">notifications</span>
                    <span
                        aria-hidden="true"
                        className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary ring-2 ring-surface"
                    />
                </button>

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
