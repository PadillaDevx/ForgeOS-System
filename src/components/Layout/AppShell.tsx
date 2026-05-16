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
            <Sidebar />
            {/* Main content shifts right to account for fixed sidebar */}
            <main className="flex-1 md:ml-64 flex flex-col overflow-hidden">
                <TopBar />
                <div className="flex-1 overflow-y-auto">
                    <Outlet />
                </div>
            </main>
        </div>
    )
}

