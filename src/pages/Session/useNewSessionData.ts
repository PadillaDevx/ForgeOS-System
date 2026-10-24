/**
 * useNewSessionData.ts
 *
 * Hook que encapsula la carga inicial de repositorios y proyectos para el
 * modal de nueva sesión, junto con la transición al paso de issues
 * (handleSelectRepo) y el reseteo al volver al paso de repos.
 */

import { useCallback, useEffect, useState } from 'react'
import * as githubService from '../../services/github.service'
import * as projectsService from '../../services/projects.service'
import type { GitHubRepo, GitHubIssue } from '../../types/github.types'
import type { Project } from '../../types/project.types'

/**
 * Estado y handlers compartidos entre los pasos del modal de nueva sesión.
 */
export function useNewSessionData(preselectedProjectId?: string) {
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [reposLoading, setReposLoading] = useState(true)
    const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null)

    const [issues, setIssues] = useState<GitHubIssue[]>([])
    const [issuesLoading, setIssuesLoading] = useState(false)

    const [projects, setProjects] = useState<Project[]>([])
    const [selectedProjectId, setSelectedProjectId] = useState<string>(
        preselectedProjectId ?? ''
    )

    // Carga inicial: repos y proyectos
    useEffect(() => {
        const loadRepos = async (): Promise<void> => {
            setReposLoading(true)
            try {
                const result = await githubService.getRepos()
                if (result.success && result.data) setRepos(result.data)
            } finally {
                setReposLoading(false)
            }
        }
        const loadProjects = async (): Promise<void> => {
            try {
                const result = await projectsService.listProjects()
                if (result.success && result.data) setProjects(result.data)
            } catch {
                // La asociación a un proyecto es opcional
            }
        }
        void loadRepos()
        void loadProjects()
    }, [])

    /** Selecciona un repo y carga sus issues, avanzando al paso de issues. */
    const loadIssuesForRepo = useCallback(async (repo: GitHubRepo): Promise<void> => {
        setSelectedRepo(repo)
        setIssuesLoading(true)
        try {
            const result = await githubService.getIssues(repo.owner.login, repo.name)
            setIssues(result.success && result.data ? result.data : [])
        } finally {
            setIssuesLoading(false)
        }
    }, [])

    /** Marca un repo como elegido sin cargar sus issues (alcance repositorio). */
    const selectRepo = useCallback((repo: GitHubRepo): void => {
        setSelectedRepo(repo)
    }, [])

    /** Resetea el estado del paso de issues al volver al paso de repos. */
    const resetIssues = useCallback((): void => {
        setIssues([])
    }, [])

    return {
        repos,
        reposLoading,
        selectedRepo,
        issues,
        issuesLoading,
        projects,
        selectedProjectId,
        setSelectedProjectId,
        selectRepo,
        loadIssuesForRepo,
        resetIssues,
    }
}
