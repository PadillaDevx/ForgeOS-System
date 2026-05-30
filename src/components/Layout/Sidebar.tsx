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
]

// ─── Component ───────────────────────────────────────────────────────────────

export default function Sidebar(): React.JSX.Element {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { isSidebarCollapsed, toggleSidebar } = useUiStore()

    return (
        <aside
            className={[
                'hidden md:flex flex-col fixed left-0 top-16 h-[calc(100vh-4rem)]',
                'bg-surface-container border-r border-outline-variant/10 z-30 overflow-hidden shrink-0',
                'transition-[width] duration-300 ease-in-out',
                isSidebarCollapsed ? 'w-10' : 'w-64',
            ].join(' ')}
        >
            {/* ── Logo + toggle ────────────────────────────────── */}
            <div className={['flex flex-col gap-2 shrink-0', isSidebarCollapsed ? 'p-1 pt-2' : 'p-gutter pb-0'].join(' ')}>
                {/* Fila logo / chevron */}
                <div className="flex items-center justify-between">
                    {/* Logo — se desvanece al colapsar */}
                    <div
                        className={[
                            'flex items-center gap-stack-sm overflow-hidden transition-opacity duration-200',
                            isSidebarCollapsed ? 'opacity-0 w-0' : 'opacity-100',
                        ].join(' ')}
                    >
                        <div className="w-8 h-8 rounded bg-primary-container flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-primary text-[20px]">forest</span>
                        </div>
                        <h1 className="text-headline-sm font-headline-sm font-bold text-primary whitespace-nowrap">
                            ForgeOS
                        </h1>
                    </div>

                    {/* Botón colapsar / expandir — siempre visible */}
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors shrink-0"
                    >
                        <span className="material-symbols-outlined text-[18px]">
                            {isSidebarCollapsed ? 'chevron_right' : 'chevron_left'}
                        </span>
                    </button>
                </div>

                {/* Subtítulo — colapsa sin ocupar espacio */}
                <p
                    className={[
                        'text-label-caps font-label-caps text-on-surface-variant opacity-70 overflow-hidden transition-all duration-200',
                        isSidebarCollapsed ? 'max-h-0 opacity-0' : 'max-h-8 opacity-70',
                    ].join(' ')}
                >
                    Digital Craftsmanship
                </p>
            </div>

            {/* ── Navigation ───────────────────────────────────── */}
            <nav
                className={[
                    'flex flex-col gap-1 flex-1 px-gutter pt-stack-lg overflow-hidden transition-opacity duration-200',
                    isSidebarCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100',
                ].join(' ')}
            >
                {NAV_ITEMS.map(({ labelKey, path, icon }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={path === ROUTES.PROJECTS || path === ROUTES.DASHBOARD}
                        className={({ isActive }) =>
                            [
                                'flex items-center gap-3 px-4 py-2 rounded-lg transition-colors duration-200',
                                isActive
                                    ? 'bg-secondary-container text-on-secondary-container font-medium'
                                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest',
                            ].join(' ')
                        }
                    >
                        <span className="material-symbols-outlined text-[20px]">{icon}</span>
                        <span className="text-label-caps font-label-caps">
                            {t(labelKey as Parameters<typeof t>[0])}
                        </span>
                    </NavLink>
                ))}
            </nav>

            {/* ── Footer ───────────────────────────────────────── */}
            <div
                className={[
                    'flex flex-col gap-1 border-t border-outline-variant/10 px-gutter pt-4 pb-gutter overflow-hidden transition-opacity duration-200',
                    isSidebarCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100',
                ].join(' ')}
            >
                <button
                    type="button"
                    onClick={() => navigate(ROUTES.SESSION)}
                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-primary/40 text-primary hover:bg-primary/10 hover:border-primary transition-colors text-label-caps font-label-caps"
                >
                    <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                    <span>{t('dashboard.startSession').toUpperCase()}</span>
                </button>
            </div>
        </aside>
    )
}

