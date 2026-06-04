/**
 * App.tsx
 *
 * Componente raíz de la aplicación. Configura el enrutamiento de React Router v6
 * con rutas protegidas y el layout principal AppShell.
 */

import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth.store'
import { ROUTES } from './constants/routes.constants'
import * as authService from './services/auth.service'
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
import AICenter from './pages/AI/AICenter'
import AboutPage from './pages/About/AboutPage'
import { useAutoUpdater } from './hooks/useAutoUpdater'

/**
 * Restaura la sesión de autenticación a partir del token almacenado al montar la app.
 */
function AuthInitializer({ children }: { children: React.ReactNode }): React.JSX.Element {
    const { setUser, setIsAuthenticated, setIsLoading } = useAuthStore()

    useEffect(() => {
        const initAuth = async (): Promise<void> => {
            setIsLoading(true)
            try {
                const tokenResult = await authService.loadToken()
                if (tokenResult.success && tokenResult.data) {
                    // Token existe — validarlo obteniendo el perfil del usuario
                    const userResult = await authService.getGitHubUser()
                    if (userResult.success && userResult.data) {
                        setUser(userResult.data)
                        setIsAuthenticated(true)
                    }
                }
            } catch {
                // Token inválido o error de red — permanecer en la página de autenticación
            } finally {
                setIsLoading(false)
            }
        }

        void initAuth()
    }, [setUser, setIsAuthenticated, setIsLoading])

    return <>{children}</>
}

/**
 * Redirige a la página de autenticación si el usuario no está autenticado.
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
                <Route path={ROUTES.AI} element={<AICenter />} />
                <Route path={ROUTES.ABOUT} element={<AboutPage />} />
            </Route>
            <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
        </Routes>
    )
}

/**
 * App — root component wrapping everything in BrowserRouter and Suspense.
 */
export default function App(): React.JSX.Element {
    useAutoUpdater()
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
