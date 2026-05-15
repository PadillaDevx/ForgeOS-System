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

/** A single day's validated item count for the daily progress chart. */
export interface DailyProgress {
    day: string
    count: number
}

/** A validation phase with the count of broken/partial items. */
export interface UnstableModule {
    phaseName: string
    unstableCount: number
}

/** Aggregated per-project metrics returned by the `projects:get-metrics` IPC channel. */
export interface ProjectMetrics {
    totalMs: number
    sessionCount: number
    dailyProgress: DailyProgress[]
    unstableModules: UnstableModule[]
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
