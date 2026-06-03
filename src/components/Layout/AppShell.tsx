/**
 * @file AppShell.tsx
 * @description Main application shell — Evergreen design (Stitch).
 */

import React from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

export default function AppShell(): React.JSX.Element {
    return (
        <div className="flex h-screen overflow-hidden bg-background text-on-surface font-body-md">
            {/* Sidebar full-height: el borde derecho llega hasta arriba del todo */}
            <Sidebar />
            {/* Columna principal: TopBar + contenido */}
            <div className="flex flex-1 flex-col overflow-hidden min-w-0">
                <TopBar />
                <main className="flex-1 overflow-y-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

