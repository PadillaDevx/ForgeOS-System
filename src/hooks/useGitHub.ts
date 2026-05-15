/**
 * @file useGitHub.ts
 * @description Custom hook for managing GitHub data (repos and issues).
 * Handles fetching, loading, and error states with local caching awareness.
 */

import { useState, useCallback } from 'react'
import type { GitHubRepo, GitHubIssue } from '../types/github.types'
import { fetchUserRepos, fetchRepoIssues } from '../services/github.service'

interface UseGitHubReturn {
    repos: GitHubRepo[]
    issues: GitHubIssue[]
    selectedRepo: GitHubRepo | null
    isLoadingRepos: boolean
    isLoadingIssues: boolean
    reposError: string | null
    issuesError: string | null
    isCached: boolean
    loadRepos: () => Promise<void>
    loadIssues: (owner: string, repo: string) => Promise<void>
    selectRepo: (repo: GitHubRepo | null) => void
}

/**
 * Hook for fetching and managing GitHub repositories and issues.
 */
export function useGitHub(): UseGitHubReturn {
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [issues, setIssues] = useState<GitHubIssue[]>([])
    const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null)
    const [isLoadingRepos, setIsLoadingRepos] = useState(false)
    const [isLoadingIssues, setIsLoadingIssues] = useState(false)
    const [reposError, setReposError] = useState<string | null>(null)
    const [issuesError, setIssuesError] = useState<string | null>(null)
    const [isCached, setIsCached] = useState(false)

    const loadRepos = useCallback(async () => {
        setIsLoadingRepos(true)
        setReposError(null)

        try {
            const result = await fetchUserRepos()
            setIsLoadingRepos(false)
            if (result.success && result.data) {
                setRepos(result.data)
                setIsCached(result.cached === true)
            } else {
                setIsCached(false)
                setReposError(result.error ?? 'Failed to load repositories')
            }
        } catch (error) {
            setIsLoadingRepos(false)
            setIsCached(false)
            setReposError(error instanceof Error ? error.message : 'Unexpected error loading repositories')
        }
    }, [])

    const loadIssues = useCallback(async (owner: string, repo: string) => {
        setIsLoadingIssues(true)
        setIssuesError(null)
        setIssues([])

        try {
            const result = await fetchRepoIssues(owner, repo)
            setIsLoadingIssues(false)
            if (result.success && result.data) {
                setIssues(result.data)
            } else {
                setIssuesError(result.error ?? 'Failed to load issues')
            }
        } catch (error) {
            setIsLoadingIssues(false)
            setIssuesError(error instanceof Error ? error.message : 'Unexpected error loading issues')
        }
    }, [])

    const selectRepo = useCallback((repo: GitHubRepo | null) => {
        setSelectedRepo(repo)
        setIssues([])
        setIssuesError(null)
    }, [])

    return {
        repos,
        issues,
        selectedRepo,
        isLoadingRepos,
        isLoadingIssues,
        reposError,
        issuesError,
        isCached,
        loadRepos,
        loadIssues,
        selectRepo,
    }
}
