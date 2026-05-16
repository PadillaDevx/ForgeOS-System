/**
 * @file App.tsx
 * @description Root application component. Sets up React Router v6 routing
 * with protected routes and the main AppShell layout.
 */

import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth.store'
import { ROUTES } from './constants/routes.constants'
import * as ipc from './services/ipc.bridge'
import AuthPage from './pages/Auth/AuthPage'
import AppShell from './components/Layout/AppShell'
import ReposPage from './pages/Repos/ReposPage'
import IssuesPage from './pages/Issues/IssuesPage'
import SessionPage from './pages/Session/SessionPage'
import HistoryPage from './pages/History/HistoryPage'
import MetricsPage from './pages/Metrics/MetricsPage'
import ProjectsPage from './pages/Projects/ProjectsPage'
import ProjectDetailPage from './pages/Projects/ProjectDetailPage'
import GitHubProjectPage from './pages/GitHubProject/GitHubProjectPage'
import DashboardPage from './pages/Dashboard/DashboardPage'

/**
 * Restores the auth session from the stored token on app mount.
 */
function AuthInitializer({ children }: { children: React.ReactNode }): React.JSX.Element {
    const { setUser, setIsAuthenticated, setIsLoading } = useAuthStore()

    useEffect(() => {
        const initAuth = async (): Promise<void> => {
            setIsLoading(true)
            try {
                const tokenResult = await ipc.loadToken()
                if (tokenResult.success && tokenResult.data) {
                    // Token exists — validate it by fetching user
                    const userResult = await ipc.getGitHubUser()
                    if (userResult.success && userResult.data) {
                        setUser(userResult.data)
                        setIsAuthenticated(true)
                    }
                }
            } catch {
                // Token invalid or network error — stay on auth page
            } finally {
                setIsLoading(false)
            }
        }

        void initAuth()
    }, [setUser, setIsAuthenticated, setIsLoading])

    return <>{children}</>
}

/**
 * Redirects to auth page if the user is not authenticated.
 */
function ProtectedRoute({ children }: { children: React.ReactNode }): React.JSX.Element {
    const { isAuthenticated, isLoading } = useAuthStore()

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
            </div>
        )
    }

    if (!isAuthenticated) {
        return <Navigate to={ROUTES.AUTH} replace />
    }

    return <>{children}</>
}

/**
 * Root routes configuration using React Router v6.
 */
function AppRoutes(): React.JSX.Element {
    return (
        <Routes>
            <Route path={ROUTES.AUTH} element={<AuthPage />} />
            <Route
                element={
                    <ProtectedRoute>
                        <AppShell />
                    </ProtectedRoute>
                }
            >
                <Route index element={<DashboardPage />} />
                <Route path={ROUTES.REPOS} element={<ReposPage />} />
                <Route path={ROUTES.ISSUES} element={<IssuesPage />} />
                <Route path={ROUTES.SESSION} element={<SessionPage />} />
                <Route path={ROUTES.HISTORY} element={<HistoryPage />} />
                <Route path={ROUTES.METRICS} element={<MetricsPage />} />
                <Route path={ROUTES.PROJECTS} element={<ProjectsPage />} />
                <Route path={ROUTES.PROJECT_DETAIL} element={<ProjectDetailPage />} />
                <Route path={ROUTES.PROJECT_DETAIL_TAB} element={<ProjectDetailPage />} />
                <Route path={ROUTES.GITHUB_PROJECT} element={<GitHubProjectPage />} />
            </Route>
            <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
        </Routes>
    )
}

/**
 * App — root component wrapping everything in BrowserRouter and Suspense.
 */
export default function App(): React.JSX.Element {
    return (
        <BrowserRouter>
            <React.Suspense
                fallback={
                    <div className="flex h-full items-center justify-center bg-background">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
                    </div>
                }
            >
                <AuthInitializer>
                    <AppRoutes />
                </AuthInitializer>
            </React.Suspense>
        </BrowserRouter>
    )
}
