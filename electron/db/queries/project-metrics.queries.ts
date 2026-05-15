/**
 * @file project-metrics.queries.ts
 * @description SQLite query functions for per-project metrics aggregation.
 * All prepared statements are created inside each function to avoid
 * module-load-time errors when the DB is not yet initialized.
 */

import { getDb } from '../database'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TimeInvested {
    totalMs: number
    sessionCount: number
}

export interface DailyProgress {
    day: string
    count: number
}

export interface UnstableModule {
    phaseName: string
    unstableCount: number
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Returns the total duration and session count for all completed sessions
 * linked to a project.
 *
 * Only sessions where `duration_ms IS NOT NULL` (i.e. finished sessions)
 * are included. If no sessions exist the function returns zeros.
 */
export function getProjectTimeInvested(projectId: string): TimeInvested {
    const db = getDb()
    const stmt = db.prepare(`
        SELECT
            COALESCE(SUM(duration_ms), 0) AS total_ms,
            COUNT(*)                       AS session_count
        FROM work_sessions
        WHERE project_id = ?
          AND duration_ms IS NOT NULL
    `)
    const row = stmt.get(projectId) as { total_ms: number; session_count: number }
    return {
        totalMs: row.total_ms,
        sessionCount: row.session_count,
    }
}

/**
 * Returns the count of validation items validated each day for the last 30 days.
 *
 * Items are grouped by the calendar date of their `validated_at` timestamp.
 * Results are ordered newest-first so the caller can reverse them for a
 * chronological chart if needed.
 */
export function getValidationProgressByDay(projectId: string): DailyProgress[] {
    const db = getDb()
    const stmt = db.prepare(`
        SELECT
            date(validated_at) AS day,
            COUNT(*)           AS count
        FROM validation_items
        WHERE project_id  = ?
          AND validated_at IS NOT NULL
          AND validated_at >= date('now', '-30 days')
          AND status = 'ok'
        GROUP BY day
        ORDER BY day DESC
        LIMIT 30
    `)
    const rows = stmt.all(projectId) as { day: string; count: number }[]
    // Return in ascending order so charts render left-to-right chronologically
    return rows.reverse()
}

/**
 * Returns up to 5 validation phases that have the most broken or partial items
 * for the given project, ordered by unstable count descending.
 *
 * "Unstable" means status IN ('broken', 'partial').
 */
export function getUnstableModules(projectId: string): UnstableModule[] {
    const db = getDb()
    const stmt = db.prepare(`
        SELECT
            vp.name  AS phase_name,
            COUNT(*) AS unstable_count
        FROM validation_phases     vp
        JOIN validation_item_phases vip ON vp.id       = vip.phase_id
        JOIN validation_items       vi  ON vi.id        = vip.item_id
        WHERE vp.project_id = ?
          AND vi.status IN ('broken', 'partial')
        GROUP BY vp.id, vp.name
        ORDER BY unstable_count DESC
        LIMIT 5
    `)
    const rows = stmt.all(projectId) as { phase_name: string; unstable_count: number }[]
    return rows.map((r) => ({
        phaseName: r.phase_name,
        unstableCount: r.unstable_count,
    }))
}
