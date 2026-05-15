/**
 * @file db.constants.ts
 * @description Database table name constants to avoid magic strings in queries.
 */

export const TABLE_NAMES = {
    WORK_SESSIONS: 'work_sessions',
    CHECKLIST_ITEMS: 'checklist_items',
    SESSION_NOTES: 'session_notes',
    ISSUE_SNAPSHOTS: 'issue_snapshots',
    CHECKLIST_TEMPLATES: 'checklist_templates',
    CHECKLIST_TEMPLATE_ITEMS: 'checklist_template_items',
    REPO_CACHE: 'repo_cache',
    ISSUE_CACHE: 'issue_cache',
} as const
