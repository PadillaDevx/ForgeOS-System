-- Migration 007: Project notes
-- Each project can have multiple developer notes (bugs, ideas, reminders, etc.)
-- Notes belong to the project, not to a specific session.

CREATE TABLE IF NOT EXISTS project_notes (
    id          TEXT    PRIMARY KEY,
    project_id  TEXT    NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title       TEXT    NOT NULL DEFAULT '',
    content     TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL,
    updated_at  TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_project_notes_project_id ON project_notes(project_id);
