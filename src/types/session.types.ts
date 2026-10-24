/**
 * @file session.types.ts
 * @description TypeScript interfaces for work session data structures,
 * matching the SQLite schema defined in 001_initial.sql.
 */

export type SessionStatus = 'activa' | 'pausada' | 'finalizada' | 'cancelada'

/** Un issue de GitHub cubierto por una sesión. */
export interface SessionIssueRef {
    number: number
    title: string
}

export interface WorkSession {
    id: string
    repo_name: string
    issue_id: number
    issue_title: string
    started_at: string
    ended_at: string | null
    duration_ms: number | null
    status: SessionStatus
    result_note: string | null
    github_login: string
    project_id?: string | null
    /** JSON con `SessionIssueRef[]`. Null en sesiones anteriores a la migración 009. */
    issues_json?: string | null
}

export interface CreateSessionInput {
    repo_name: string
    issue_id: number
    issue_title: string
    github_login?: string
    projectId?: string
    /** Issues que cubre la sesión. Vacío para sesiones de repo o de solo notas. */
    issues?: SessionIssueRef[]
}

export interface ChecklistItem {
    id: string
    session_id: string
    text: string
    checked: number // 0 or 1 (SQLite boolean)
    created_at: string
}

export interface SessionNote {
    id: string
    session_id: string
    content: string
    created_at: string
}

export interface IssueSnapshot {
    id: string
    session_id: string
    issue_state: string
    labels: string | null // JSON stringified array
    snapshot_at: string
}

export interface ChecklistTemplate {
    id: string
    name: string
    created_at: string
}

export interface ChecklistTemplateItem {
    id: string
    template_id: string
    text: string
    position: number
    created_at: string
}

export interface MetricsData {
    weeklyByDay: Array<{ day: number; total_ms: number }>
    byRepo: Array<{ repo_name: string; total_ms: number }>
    completionRate: { total: number; checked: number }
    totalTime: number
    todayTime: number
    activeReposCount: number
}
