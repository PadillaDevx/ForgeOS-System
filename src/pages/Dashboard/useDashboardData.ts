/**
 * useDashboardData.ts
 *
 * Hook que carga los datos del panel principal: métricas globales
 * e issues recientes de los dos repositorios más activos.
 */

import { useEffect, useState } from 'react'
import { useGitHub } from '../../hooks/useGitHub'
import * as metricsService from '../../services/metrics.service'
import { getIssues } from '../../services/github.service'
import type { MetricsData } from '../../types/session.types'
import type { GitHubIssue } from '../../types/github.types'

/**
 * Proporciona métricas, issues recientes y los repos activos del usuario.
 */
export function useDashboardData() {
    const { repos, loadRepos } = useGitHub()
    const [metrics, setMetrics] = useState<MetricsData | null>(null)
    const [recentIssues, setRecentIssues] = useState<GitHubIssue[]>([])

    // Carga repos y métricas en el primer montaje
    useEffect(() => {
        void loadRepos()
        void (async () => {
            const result = await metricsService.getAllMetrics()
            if (result.success && result.data) setMetrics(result.data)
        })()
    }, [loadRepos])

    // Tras recibir repos, extrae los issues más recientes de los 2 primeros
    useEffect(() => {
        if (repos.length === 0) return
        let cancelled = false
        void (async () => {
            const top = repos.slice(0, 2)
            const all: GitHubIssue[] = []
            for (const r of top) {
                const res = await getIssues(r.owner.login, r.name)
                if (res.success && res.data) all.push(...res.data)
            }
            if (cancelled) return
            all.sort(
                (a, b) =>
                    new Date(b.updated_at ?? 0).getTime() -
                    new Date(a.updated_at ?? 0).getTime(),
            )
            setRecentIssues(all.slice(0, 3))
        })()
        return () => { cancelled = true }
    }, [repos])

    return { repos, metrics, recentIssues }
}
