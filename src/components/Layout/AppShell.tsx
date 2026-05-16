/**
 * @file AppShell.tsx
 * @description Main application shell — Evergreen design (Stitch).
 */

import React from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { useUiStore } from '../../store/ui.store'

export default function AppShell(): React.JSX.Element {
    const { isSidebarCollapsed } = useUiStore()

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-background text-on-surface font-body-md">
            {/* TopBar siempre full-width — el botón ☰ queda en el borde izquierdo */}
            <TopBar />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                {/* El margen izquierdo sigue al sidebar con la misma transición */}
                <main
                    className={[
                        'flex-1 flex flex-col overflow-hidden transition-[margin] duration-300 ease-in-out',
                        isSidebarCollapsed ? 'md:ml-10' : 'md:ml-64',
                    ].join(' ')}
                >
                    <div className="flex-1 overflow-y-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    )
}

