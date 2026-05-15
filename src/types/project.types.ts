/**
 * @file project.types.ts
 * @description TypeScript types for the Projects feature.
 */

export interface Project {
    id: string
    name: string
    description: string
    type: 'github' | 'local'
    repoFullName?: string
    repoHtmlUrl?: string
    createdAt: string
}

export interface CreateProjectInput {
    name: string
    description: string
    type: 'github' | 'local'
    repoFullName?: string
    repoHtmlUrl?: string
}
