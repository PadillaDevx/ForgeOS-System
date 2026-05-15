-- 003_projects_table.sql
-- Adds the projects table with full schema including color, icon, tags,
-- status workflow, and repo association.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS projects (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'paused', 'completed', 'archived')),
  color       TEXT NOT NULL DEFAULT '#6366f1',
  icon        TEXT NOT NULL DEFAULT 'Code',
  tags        TEXT NOT NULL DEFAULT '[]',
  repo_name   TEXT,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
