# Validation Module — Architecture

## Overview

The Validation module implements per-project functional validation: a system of
named **phases** containing **items** (checkpoints). Each item tracks whether a
specific feature or behavior is working (`ok`, `broken`, `partial`, `pending`,
`unvalidated`). Phases and items are many-to-many via a junction table so an item
can belong to multiple phases (e.g. a shared auth check referenced in both
"Login flow" and "Session management" phases).

---

## Database Schema

### `validation_phases`

| Column       | Type    | Constraints                         | Description                            |
|--------------|---------|-------------------------------------|----------------------------------------|
| `id`         | TEXT    | PRIMARY KEY                         | UUID v4                                |
| `project_id` | TEXT    | NOT NULL REFERENCES projects(id) CASCADE | Owning project                    |
| `name`       | TEXT    | NOT NULL                            | Display name (e.g. "Authentication")   |
| `description`| TEXT    | nullable                            | Optional extended description          |
| `order_index`| INTEGER | NOT NULL DEFAULT 0                  | Sort order within the project          |
| `created_at` | TEXT    | NOT NULL                            | ISO 8601 timestamp                     |

### `validation_items`

| Column        | Type  | Constraints                               | Description                           |
|---------------|-------|-------------------------------------------|---------------------------------------|
| `id`          | TEXT  | PRIMARY KEY                               | UUID v4                               |
| `project_id`  | TEXT  | NOT NULL REFERENCES projects(id) CASCADE  | Owning project (denormalized)         |
| `text`        | TEXT  | NOT NULL                                  | Checkpoint description                |
| `status`      | TEXT  | NOT NULL DEFAULT `'pending'`, CHECK IN set| Current validation status             |
| `criticality` | TEXT  | NOT NULL DEFAULT `'normal'`, CHECK IN set | Importance level                      |
| `notes`       | TEXT  | nullable                                  | Free-text notes added when validating |
| `validated_at`| TEXT  | nullable                                  | Timestamp of last status change       |
| `created_at`  | TEXT  | NOT NULL                                  | ISO 8601 timestamp                    |

**Status values:** `pending` | `ok` | `broken` | `partial` | `unvalidated`

**Criticality values:** `critical` | `high` | `normal` | `low`

### `validation_item_phases` (junction table)

| Column       | Type    | Constraints                                        |
|--------------|---------|----------------------------------------------------|
| `item_id`    | TEXT    | NOT NULL REFERENCES validation_items(id) CASCADE   |
| `phase_id`   | TEXT    | NOT NULL REFERENCES validation_phases(id) CASCADE  |
| `order_index`| INTEGER | NOT NULL DEFAULT 0 — sort order within the phase   |
|              |         | PRIMARY KEY (item_id, phase_id)                    |

```sql
CREATE TABLE IF NOT EXISTS validation_phases (
  id          TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS validation_items (
  id           TEXT PRIMARY KEY,
  project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  text         TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','ok','broken','partial','unvalidated')),
  criticality  TEXT NOT NULL DEFAULT 'normal'
                 CHECK (criticality IN ('critical','high','normal','low')),
  notes        TEXT,
  validated_at TEXT,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS validation_item_phases (
  item_id     TEXT NOT NULL REFERENCES validation_items(id) ON DELETE CASCADE,
  phase_id    TEXT NOT NULL REFERENCES validation_phases(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (item_id, phase_id)
);
```

### Entity Relationship (Mermaid)

```mermaid
erDiagram
    validation_phases {
        TEXT id PK
        TEXT project_id FK
        TEXT name
        INTEGER order_index
    }
    validation_items {
        TEXT id PK
        TEXT project_id FK
        TEXT text
        TEXT status
        TEXT criticality
        TEXT validated_at
    }
    validation_item_phases {
        TEXT item_id FK
        TEXT phase_id FK
        INTEGER order_index
    }
    validation_phases ||--o{ validation_item_phases : "contains"
    validation_items  ||--o{ validation_item_phases : "belongs to"
```

---

## Many-to-Many Relationship

An item is created scoped to a project (`project_id` on `validation_items`), then linked
to one or more phases via the `validation_item_phases` junction table. Deleting a phase
only removes the junction rows (CASCADE on `phase_id`); the item remains. Deleting the
item removes all junction rows (CASCADE on `item_id`).

This design allows the same checkpoint to appear in multiple phases without duplicating
the item record, keeping `validated_at` and `status` in a single source of truth.

---

## IPC Channels

| Channel                           | Description                                                 |
|-----------------------------------|-------------------------------------------------------------|
| `validation:get-phases`           | All phases for a project with progress counters             |
| `validation:get-phase-items`      | Items assigned to a specific phase                          |
| `validation:create-phase`         | Create a new phase                                          |
| `validation:update-phase`         | Update phase name/description                               |
| `validation:delete-phase`         | Delete phase (junction rows cascade)                        |
| `validation:reorder-phases`       | Reorder all phases given an ordered ID array (transaction)  |
| `validation:create-item`          | Create item and add to a phase in one call                  |
| `validation:update-item-status`   | Change status (and optionally notes) of an item             |
| `validation:update-item`          | Change text or criticality of an item                       |
| `validation:remove-item-from-phase` | Remove item from one phase (keeps item in DB)             |
| `validation:delete-item`          | Permanently delete item (all junction rows cascade)         |
| `validation:get-summary`          | Aggregated counts: total, ok, broken, partial, criticalPending |
| `validation:import-json`          | Bulk import from parsed JSON (append or replace mode)       |

---

## Key Types

```typescript
type ValidationStatus     = 'pending' | 'ok' | 'broken' | 'partial' | 'unvalidated'
type ValidationCriticality = 'critical' | 'high' | 'normal' | 'low'

interface ValidationPhase {
    id: string
    projectId: string
    name: string
    description: string | null
    orderIndex: number
    createdAt: string
}

interface ValidationPhaseWithProgress extends ValidationPhase {
    total: number   // items in this phase
    ok: number      // items with status 'ok'
}

interface ValidationItem {
    id: string
    projectId: string
    text: string
    status: ValidationStatus
    criticality: ValidationCriticality
    notes: string | null
    validatedAt: string | null
    createdAt: string
}

interface ValidationSummary {
    total: number
    ok: number
    broken: number
    partial: number
    criticalPending: number
}
```

---

## Import / Export Format (JSON)

The JSON import expects an array of phases at the top level:

```json
[
  {
    "name": "Authentication",
    "description": "Optional phase description",
    "items": [
      {
        "text": "Login with valid credentials works",
        "criticality": "critical"
      },
      {
        "text": "Logout clears the session",
        "criticality": "high"
      }
    ]
  }
]
```

**Rules:**
- Each phase object must have a `name` (non-empty string).
- Each item must have a `text` (non-empty string).
- `criticality` defaults to `'normal'` if omitted or invalid.
- Import mode `'replace'`: all existing phases for the project are deleted before import.
- Import mode `'append'`: new phases/items are added alongside existing ones.

The parser (`src/services/validation-import.service.ts`) validates the structure before
the import reaches the IPC layer.

---

## Templates System

Validation templates (`005_validation_templates.sql`) let users save the current
phase/item configuration of a project and reapply it to other projects.

| Table             | Description                                             |
|-------------------|---------------------------------------------------------|
| `validation_templates` | Named template records with optional description   |
| `template_phases`      | Phase records scoped to a template                 |
| `template_items`       | Item records scoped to a template phase            |

### IPC channels for templates

| Channel                                  | Description                             |
|------------------------------------------|-----------------------------------------|
| `validation-templates:list`              | List all saved templates                |
| `validation-templates:get`              | Get a template with all phases/items    |
| `validation-templates:create`            | Create an empty template                |
| `validation-templates:delete`            | Delete a template                       |
| `validation-templates:save-from-project` | Save current project phases as template |
| `validation-templates:apply`             | Apply template to a project             |

---

## Phase Reordering Mechanism

`reorderPhases(projectId, orderedIds)` uses a `better-sqlite3` transaction:

1. Validate that `orderedIds` contains the same IDs as the existing phases for the project.
2. For each ID in `orderedIds`, `UPDATE validation_phases SET order_index = i WHERE id = ?`.
3. If any step fails, the transaction rolls back automatically.

The UI applies an optimistic update (local state reorder) before calling the IPC,
then reverts if the call returns an error.
