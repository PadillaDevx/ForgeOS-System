-- Migration 006: Add project_id to work_sessions
-- Links sessions to projects for per-project session filtering.

ALTER TABLE work_sessions ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;
