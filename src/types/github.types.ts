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
    pushed_at?: string | null
    open_issues_count: number
    language?: string | null
    forks_count?: number
    private?: boolean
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

export interface GitHubProject {
    /** GraphQL node ID (used for mutations) */
    id: string
    /** Sequential project number within the owner */
    number: number
    title: string
    shortDescription: string | null
    url: string
    closed: boolean
    updatedAt: string
    readme: string | null
}

// ─── GitHub Projects v2 Board ─────────────────────────────────────────────────

export type GitHubProjectItemContentType = 'Issue' | 'PullRequest' | 'DraftIssue'
export type GitHubProjectItemState = 'open' | 'closed' | 'merged'

export interface GitHubProjectItem {
    id: string
    type: GitHubProjectItemContentType
    title: string
    number: number | null
    state: GitHubProjectItemState | null
    url: string | null
    repoName: string | null
    statusName: string | null
    statusOptionId: string | null
}

// ─── GitHub Notifications ─────────────────────────────────────────────────────

export interface GitHubNotification {
    id: string
    subject: {
        title: string
        type: 'Issue' | 'PullRequest' | 'Release' | 'Commit' | 'RepositoryInvitation' | 'CheckSuite'
        url: string | null
        latest_comment_url: string | null
    }
    repository: {
        full_name: string
        html_url: string
    }
    reason: string
    unread: boolean
    updated_at: string
    url: string
}

export interface GitHubProjectStatusOption {
    id: string
    name: string
    /** GitHub color enum: RED | ORANGE | YELLOW | GREEN | BLUE | PURPLE | PINK | GRAY */
    color: string
}

export interface GitHubProjectBoard {
    /** Node ID of the "Status" single-select field — required for mutations */
    fieldId: string
    columns: Array<{
        option: GitHubProjectStatusOption
        items: GitHubProjectItem[]
    }>
    noStatus: GitHubProjectItem[]
}
