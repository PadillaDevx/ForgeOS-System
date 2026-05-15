-- 004_validation_schema.sql
-- Adds validation_phases, validation_items, and validation_item_phases tables
-- for the per-project functional validation system (many-to-many architecture).

PRAGMA foreign_keys = ON;

-- validation_phases: named phases/stages within a project's validation workflow
CREATE TABLE IF NOT EXISTS validation_phases (
  id          TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

-- validation_items: individual validation checkpoints scoped to a project
CREATE TABLE IF NOT EXISTS validation_items (
  id           TEXT PRIMARY KEY,
  project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  text         TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ok','broken','partial','unvalidated')),
  criticality  TEXT NOT NULL DEFAULT 'normal' CHECK (criticality IN ('critical','high','normal','low')),
  notes        TEXT,
  validated_at TEXT,
  created_at   TEXT NOT NULL
);

-- validation_item_phases: junction table linking items to phases (many-to-many)
CREATE TABLE IF NOT EXISTS validation_item_phases (
  item_id     TEXT NOT NULL REFERENCES validation_items(id) ON DELETE CASCADE,
  phase_id    TEXT NOT NULL REFERENCES validation_phases(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (item_id, phase_id)
);
