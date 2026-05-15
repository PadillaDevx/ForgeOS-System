-- 001_initial.sql
-- Initial database migration for DevTrack.
-- Creates all required tables with foreign key constraints.

PRAGMA foreign_keys = ON;

-- Work sessions: tracks developer working time per issue
CREATE TABLE IF NOT EXISTS work_sessions (
  id          TEXT PRIMARY KEY,
  repo_name   TEXT NOT NULL,
  issue_id    INTEGER NOT NULL,
  issue_title TEXT NOT NULL,
  started_at  TEXT NOT NULL,
  ended_at    TEXT,
  duration_ms INTEGER,
  status      TEXT NOT NULL DEFAULT 'activa',
  result_note TEXT
);

-- Checklist items associated with a work session
CREATE TABLE IF NOT EXISTS checklist_items (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  checked     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

-- Session notes (one per session, upserted)
CREATE TABLE IF NOT EXISTS session_notes (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

-- Snapshot of the GitHub issue state when a session is closed
CREATE TABLE IF NOT EXISTS issue_snapshots (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
  issue_state TEXT NOT NULL,
  labels      TEXT,
  snapshot_at TEXT NOT NULL
);

-- Reusable checklist templates
CREATE TABLE IF NOT EXISTS checklist_templates (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

-- Items belonging to a checklist template
CREATE TABLE IF NOT EXISTS checklist_template_items (
  id          TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES checklist_templates(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

-- Cached GitHub repository metadata
CREATE TABLE IF NOT EXISTS repo_cache (
  full_name   TEXT PRIMARY KEY,
  data        TEXT NOT NULL,
  cached_at   TEXT NOT NULL
);

-- Cached GitHub issue data per repository
CREATE TABLE IF NOT EXISTS issue_cache (
  id          TEXT PRIMARY KEY,
  repo_name   TEXT NOT NULL,
  data        TEXT NOT NULL,
  cached_at   TEXT NOT NULL
);

-- Ensures only one active session can exist at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_single_active_session
  ON work_sessions(status)
  WHERE status = 'activa';
