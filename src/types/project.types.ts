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

/** Estado de workflow de una nota de proyecto. */
export type NoteStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

/** Ítem individual dentro del checklist de una nota. */
export interface NoteChecklistItem {
    id: string
    text: string
    checked: 0 | 1
}

/** Nota técnica asociada a un proyecto (bug, idea, recordatorio, proceso). */
export interface ProjectNote {
    id: string
    project_id: string
    title: string
    content: string
    status: NoteStatus
    checklist: NoteChecklistItem[]
    created_at: string
    updated_at: string
}

/** Datos de entrada para crear una nota de proyecto. */
export interface CreateNoteInput {
    title?: string
    content?: string
    status?: NoteStatus
    checklist?: NoteChecklistItem[]
}

/** Datos de entrada para actualizar una nota de proyecto. */
export interface UpdateNoteInput {
    title?: string
    content?: string
    status?: NoteStatus
    checklist?: NoteChecklistItem[]
}

/** Progreso mensual de actividad de un proyecto (para el historial). */
export interface MonthlyProgress {
    /** Mes en formato 'YYYY-MM'. */
    month: string
    /** Número de actividades registradas en el mes. */
    count: number
}

/** Conteo de actividad por día (para el desglose semanal). */
export interface DayCount {
    /** Fecha en formato 'YYYY-MM-DD'. */
    day: string
    /** Número de actividades registradas en el día. */
    count: number
}
