CREATE TABLE IF NOT EXISTS validation_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS template_phases (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES validation_templates(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS template_items (
  id TEXT PRIMARY KEY,
  phase_id TEXT NOT NULL REFERENCES template_phases(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  criticality TEXT NOT NULL DEFAULT 'normal' CHECK(criticality IN ('critical','high','normal','low')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
