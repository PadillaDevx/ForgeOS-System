/**
 * @file Sidebar.tsx
 * @description Application sidebar navigation — Evergreen design (Stitch).
 */

import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from '../../hooks/useTranslation'
import { ROUTES } from '../../constants/routes.constants'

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
    { labelKey: 'nav.history', path: ROUTES.HISTORY, icon: 'history' },
]

// ─── Component ───────────────────────────────────────────────────────────────

export default function Sidebar(): React.JSX.Element {
    const { t } = useTranslation()
    const navigate = useNavigate()

    return (
        <aside className="hidden md:flex flex-col h-screen w-64 fixed left-0 top-0 bg-surface-container border-r border-outline-variant/10 p-gutter gap-stack-lg z-40 shrink-0">
            {/* ── Logo ─────────────────────────────────────────── */}
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-stack-sm">
                    <div className="w-8 h-8 rounded bg-primary-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-primary text-[20px]">forest</span>
                    </div>
                    <h1 className="text-headline-sm font-headline-sm font-bold text-primary">
                        ForgeOS
                    </h1>
                </div>
                <p className="text-label-caps font-label-caps text-on-surface-variant opacity-70">
                    Digital Craftsmanship
                </p>
            </div>

            {/* ── Navigation ───────────────────────────────────── */}
            <nav className="flex flex-col gap-1 flex-1">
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
                        <span className="text-label-caps font-label-caps">{t(labelKey as Parameters<typeof t>[0])}</span>
                    </NavLink>
                ))}
            </nav>

            {/* ── Footer ───────────────────────────────────────── */}
            <div className="flex flex-col gap-1 border-t border-outline-variant/10 pt-4">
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

