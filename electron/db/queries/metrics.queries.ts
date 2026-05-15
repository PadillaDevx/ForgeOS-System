/**
 * @file metrics.queries.ts
 * @description SQLite aggregation query functions for analytics and dashboard metrics.
 * All queries operate on work_sessions and checklist_items tables.
 */

import { getDb } from '../database'

interface DayTimeRow {
    day: number
    total_ms: number
}

interface RepoTimeRow {
    repo_name: string
    total_ms: number
}

interface CompletionRateRow {
    total: number
    checked: number
}

/**
 * Returns total time worked per day of the week (0=Sunday, 6=Saturday)
 * for sessions in the current week.
 */
export function getWeeklyTimeByDay(): DayTimeRow[] {
    const db = getDb()
    const stmt = db.prepare(`
    SELECT
      CAST(strftime('%w', started_at) AS INTEGER) AS day,
      COALESCE(SUM(duration_ms), 0) AS total_ms
    FROM work_sessions
    WHERE
      duration_ms IS NOT NULL
      AND started_at >= date('now', 'weekday 0', '-6 days')
    GROUP BY day
    ORDER BY day ASC
  `)
    return stmt.all() as DayTimeRow[]
}

/**
 * Returns total time worked per repository across all sessions.
 */
export function getTimeByRepo(): RepoTimeRow[] {
    const db = getDb()
    const stmt = db.prepare(`
    SELECT
      repo_name,
      COALESCE(SUM(duration_ms), 0) AS total_ms
    FROM work_sessions
    WHERE duration_ms IS NOT NULL
    GROUP BY repo_name
    ORDER BY total_ms DESC
  `)
    return stmt.all() as RepoTimeRow[]
}

/**
 * Returns total vs checked checklist items across all sessions (completion rate).
 */
export function getChecklistCompletionRate(): CompletionRateRow {
    const db = getDb()
    const stmt = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(checked) AS checked
    FROM checklist_items
  `)
    const row = stmt.get() as { total: number; checked: number | null }
    return { total: row.total, checked: row.checked ?? 0 }
}

/**
 * Returns the total milliseconds worked across all completed sessions.
 */
export function getTotalTime(): number {
    const db = getDb()
    const stmt = db.prepare(`
    SELECT COALESCE(SUM(duration_ms), 0) AS total
    FROM work_sessions
    WHERE duration_ms IS NOT NULL AND status = 'finalizada'
  `)
    const row = stmt.get() as { total: number }
    return row.total
}

/**
 * Returns total milliseconds worked in sessions started today.
 */
export function getTodayTime(): number {
    const db = getDb()
    const stmt = db.prepare(`
    SELECT COALESCE(SUM(duration_ms), 0) AS total
    FROM work_sessions
    WHERE
      duration_ms IS NOT NULL
      AND date(started_at) = date('now')
  `)
    const row = stmt.get() as { total: number }
    return row.total
}

/**
 * Returns the count of distinct repositories with sessions started in the last 7 days.
 */
export function getActiveReposCount(): number {
    const db = getDb()
    const stmt = db.prepare(`
    SELECT COUNT(DISTINCT repo_name) AS count
    FROM work_sessions
    WHERE started_at >= datetime('now', '-7 days')
  `)
    const row = stmt.get() as { count: number }
    return row.count
}
