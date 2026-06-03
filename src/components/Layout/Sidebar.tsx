/**
 * @file Sidebar.tsx
 * @description Application sidebar navigation — Evergreen design (Stitch).
 */

import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'
import { useUiStore } from '../../store/ui.store'

// ─── Nav items ───────────────────────────────────────────────────────────────

interface NavItem {
    labelKey: string
    path: string
    icon: string
}

const NAV_ITEMS: NavItem[] = [
    { labelKey: 'nav.dashboard', path: ROUTES.DASHBOARD, icon: 'dashboard' },
    { labelKey: 'nav.projects', path: ROUTES.PROJECTS, icon: 'view_kanban' },
    { labelKey: 'nav.repos', path: ROUTES.REPOS, icon: 'account_tree' },
    { labelKey: 'nav.session', path: ROUTES.SESSION, icon: 'timer' },
    { labelKey: 'nav.metrics', path: ROUTES.METRICS, icon: 'insights' },
    { labelKey: 'nav.ai', path: ROUTES.AI, icon: 'smart_toy' },
    { labelKey: 'nav.history', path: ROUTES.HISTORY, icon: 'history' },
    { labelKey: 'nav.about', path: ROUTES.ABOUT, icon: 'info' },
]

// ─── Component ───────────────────────────────────────────────────────────────

export default function Sidebar(): React.JSX.Element {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { isSidebarCollapsed, toggleSidebar } = useUiStore()

    const collapseLabel = isSidebarCollapsed ? t('common.expand') : t('common.collapse')

    return (
        <aside
            className={[
                'hidden md:flex flex-col h-full shrink-0',
                'bg-surface-container border-r border-outline-variant/15 overflow-hidden',
                'transition-[width] duration-300 ease-in-out',
                isSidebarCollapsed ? 'w-14' : 'w-64',
            ].join(' ')}
        >
            {/* ── Brand + collapse toggle (alineado con TopBar h-16) ───── */}
            <div
                className={[
                    'flex items-center shrink-0 h-16 border-b border-outline-variant/10',
                    isSidebarCollapsed ? 'justify-center px-2' : 'justify-between gap-2 px-4',
                ].join(' ')}
            >
                {/* Brand */}
                <div
                    className={[
                        'flex items-center gap-2.5 overflow-hidden transition-[opacity,width] duration-200',
                        isSidebarCollapsed ? 'opacity-0 w-0' : 'opacity-100 w-auto',
                    ].join(' ')}
                >
                    <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center shrink-0 shadow-sm">
                        <span className="material-symbols-outlined text-primary text-[22px]">forest</span>
                    </div>
                    <div className="flex flex-col leading-tight min-w-0">
                        <h1 className="text-base font-bold text-on-surface whitespace-nowrap tracking-tight">
                            Forge OS
                        </h1>
                        <span className="text-[10px] uppercase tracking-[0.12em] text-on-surface-variant/70 whitespace-nowrap">
                            {t('sidebar.tagline')}
                        </span>
                    </div>
                </div>

                {/* Collapse / expand toggle */}
                <button
                    type="button"
                    onClick={toggleSidebar}
                    aria-label={collapseLabel}
                    title={collapseLabel}
                    className={[
                        'group flex items-center justify-center rounded-lg shrink-0 transition-all',
                        'h-8 w-8 border border-outline-variant/20 bg-surface-container-highest/40',
                        'text-on-surface-variant hover:text-primary hover:border-primary/40 hover:bg-primary/10',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    ].join(' ')}
                >
                    <span className="material-symbols-outlined text-[18px] transition-transform group-hover:scale-110">
                        {isSidebarCollapsed ? 'chevron_right' : 'chevron_left'}
                    </span>
                </button>
            </div>

            {/* ── Navigation ───────────────────────────────────── */}
            <nav
                className={[
                    'flex flex-col flex-1 overflow-y-auto overflow-x-hidden',
                    isSidebarCollapsed ? 'gap-1.5 px-2 py-3' : 'gap-0.5 px-3 py-4',
                ].join(' ')}
            >
                {!isSidebarCollapsed && (
                    <p className="px-3 pb-2 text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant/50">
                        {t('common.workspace')}
                    </p>
                )}
                {NAV_ITEMS.map(({ labelKey, path, icon }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={path === ROUTES.PROJECTS || path === ROUTES.DASHBOARD}
                        title={isSidebarCollapsed ? t(labelKey as Parameters<typeof t>[0]) : undefined}
                        className={({ isActive }) =>
                            [
                                'relative flex items-center rounded-lg transition-colors duration-150',
                                isSidebarCollapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2',
                                isActive
                                    ? 'bg-primary/12 text-primary font-medium'
                                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest',
                            ].join(' ')
                        }
                    >
                        {({ isActive }) => (
                            <>
                                {isActive && !isSidebarCollapsed && (
                                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-primary" aria-hidden="true" />
                                )}
                                <span className="material-symbols-outlined text-[20px] shrink-0">{icon}</span>
                                {!isSidebarCollapsed && (
                                    <span className="text-sm whitespace-nowrap">
                                        {t(labelKey as Parameters<typeof t>[0])}
                                    </span>
                                )}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* ── Footer ───────────────────────────────────────── */}
            <div
                className={[
                    'shrink-0 border-t border-outline-variant/10',
                    isSidebarCollapsed ? 'px-2 py-3' : 'px-3 py-3',
                ].join(' ')}
            >
                <button
                    type="button"
                    onClick={() => navigate(ROUTES.SESSION)}
                    title={isSidebarCollapsed ? t('dashboard.startSession') : undefined}
                    className={[
                        'flex items-center justify-center w-full rounded-lg bg-primary text-on-primary',
                        'hover:bg-primary/90 active:bg-primary/95 transition-colors',
                        'shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                        isSidebarCollapsed ? 'h-10 w-10 mx-auto' : 'gap-2 px-4 py-2.5 text-sm font-semibold',
                    ].join(' ')}
                >
                    <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                    {!isSidebarCollapsed && (
                        <span className="whitespace-nowrap">{t('dashboard.startSession')}</span>
                    )}
                </button>
            </div>
        </aside>
    )
}

