-- Migration 009: Sessions can cover several issues, or none.
-- Adds `issues_json`: a JSON array of { number, title } with every issue the
-- session covers. NULL for sessions created before this migration, which keep
-- using issue_id / issue_title as their single issue.

ALTER TABLE work_sessions ADD COLUMN issues_json TEXT;
