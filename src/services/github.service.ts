/**
 * @file github.service.ts
 * @description Service layer for GitHub API operations.
 * Wraps IPC bridge calls and handles loading states for GitHub data.
 */

import { getRepos, getIssues } from './ipc.bridge'
import type { GitHubRepo, GitHubIssue } from '../types/github.types'
import type { IpcResponse } from '../types/ipc.types'

/**
 * Fetches the authenticated user's repositories.
 * Returns repos sorted by most recently updated.
 */
export async function fetchUserRepos(): Promise<IpcResponse<GitHubRepo[]>> {
    return getRepos()
}

/**
 * Fetches open issues for a given repository.
 */
export async function fetchRepoIssues(
    owner: string,
    repo: string,
): Promise<IpcResponse<GitHubIssue[]>> {
    return getIssues(owner, repo)
}
