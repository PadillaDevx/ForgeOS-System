/**
 * @file AppShell.tsx
 * @description Main application shell with sidebar navigation and content outlet.
 * Houses the Sidebar and the main content area with nested routes.
 */

import React from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

/**
 * AppShell — wraps all authenticated pages with the sidebar + content layout.
 */
export default function AppShell(): React.JSX.Element {
    return (
        <div className="flex h-screen overflow-hidden bg-evergreen-bg">
            <Sidebar />

            {/* Main content area */}
            <main className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto">
                    <Outlet />
                </div>
            </main>
        </div>
    )
}
