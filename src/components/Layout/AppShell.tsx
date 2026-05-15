/**
 * @file AppShell.tsx
 * @description Main application shell with sidebar navigation and content outlet.
 * Houses the Sidebar and the main content area with nested routes.
 */

import React from 'react'
import { Outlet } from 'react-router-dom'

/**
 * AppShell — wraps all authenticated pages with the sidebar + content layout.
 * Will be completed in Feature 9 with full Sidebar and Evergreen styling.
 */
export default function AppShell(): React.JSX.Element {
    return (
        <div className="flex h-full bg-evergreen-bg">
            {/* Sidebar placeholder — completed in Feature 9 */}
            <aside className="w-14 shrink-0 border-r border-evergreen-border bg-evergreen-sidebar" />

            {/* Main content */}
            <main className="flex-1 overflow-auto">
                <Outlet />
            </main>
        </div>
    )
}
