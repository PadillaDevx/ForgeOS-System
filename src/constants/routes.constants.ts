/**
 * @file routes.constants.ts
 * @description Application route path constants for React Router v6.
 */

export const ROUTES = {
    AUTH: '/auth',
    DASHBOARD: '/',
    REPOS: '/repos',
    ISSUES: '/repos/:owner/:repo/issues',
    SESSION: '/session',
    HISTORY: '/history',
    METRICS: '/metrics',
    PROJECTS: '/projects',
} as const

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES]
