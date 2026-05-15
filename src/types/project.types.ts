/**
 * @file project.types.ts
 * @description TypeScript types for the Projects feature.
 */

/** Lifecycle status of a project. */
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived'

/** Full project record as stored in and returned from SQLite. */
export interface Project {
    id: string
    name: string
    description: string
    status: ProjectStatus
    color: string
    icon: string
    tags: string[]
    repoName: string | null
    createdAt: string
    updatedAt: string
}

/** Project record enriched with aggregated validation progress counters. */
export interface ProjectWithProgress extends Project {
    validationProgress: {
        total: number
        ok: number
    }
}

/** Input shape for creating a new project. */
export interface CreateProjectInput {
    name: string
    description?: string
    status?: ProjectStatus
    color?: string
    icon?: string
    tags?: string[]
    repoName?: string
}
