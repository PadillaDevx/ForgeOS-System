/**
 * @file github.types.ts
 * @description TypeScript interfaces for GitHub API data structures.
 */

export interface GitHubUser {
    login: string
    name: string | null
    avatar_url: string
    html_url: string
}

export interface GitHubRepo {
    id: number
    name: string
    full_name: string
    description: string | null
    stargazers_count: number
    updated_at: string
    open_issues_count: number
    html_url: string
    owner: {
        login: string
    }
}

export interface GitHubLabel {
    id: number
    name: string
    color: string
    description: string | null
}

export interface GitHubIssue {
    id: number
    number: number
    title: string
    body: string | null
    state: 'open' | 'closed'
    labels: GitHubLabel[]
    created_at: string
    updated_at: string
    html_url: string
    repository_full_name: string
}
