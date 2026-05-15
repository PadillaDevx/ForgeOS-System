-- Migration 002: Add github_login column to work_sessions for multi-user support
ALTER TABLE work_sessions ADD COLUMN github_login TEXT NOT NULL DEFAULT '';
