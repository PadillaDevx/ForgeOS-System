-- Migration 008: Enhance project notes with status and checklist.
-- Adds the ability to track each note as a workflow item (pending / in_progress /
-- completed / cancelled) and to attach a JSON checklist of sub-steps for
-- progress tracking within the note.

ALTER TABLE project_notes
    ADD COLUMN status    TEXT    NOT NULL DEFAULT 'pending';

ALTER TABLE project_notes
    ADD COLUMN checklist TEXT    NOT NULL DEFAULT '[]';

CREATE INDEX IF NOT EXISTS idx_project_notes_status ON project_notes(status);