# Projects Module — Architecture

## Overview

The Projects module is the central organizing unit of ForgeOS. A project represents
a software product or work initiative and acts as the parent entity that ties together
sessions, validation checklists, issues, and metrics.

Before Feature 1, projects were stored in a flat JSON file (`userData/projects.json`).
They are now persisted in SQLite with a richer schema and migrated automatically on
first launch via `migrateProjectsFromJson()`.

---

## Database Schema

### `projects`

| Column       | Type  | Constraints                                           | Description                              |
|--------------|-------|-------------------------------------------------------|------------------------------------------|
| `id`         | TEXT  | PRIMARY KEY                                           | UUID v4 generated at creation time       |
| `name`       | TEXT  | NOT NULL                                              | Display name (max 200 chars)             |
| `description`| TEXT  | NOT NULL DEFAULT `''`                                 | Free-text description                    |
| `status`     | TEXT  | NOT NULL DEFAULT `'active'`, CHECK IN set             | Lifecycle status (see below)             |
| `color`      | TEXT  | NOT NULL DEFAULT `'#6366f1'`                          | Hex color for visual identification      |
| `icon`       | TEXT  | NOT NULL DEFAULT `'Code'`                             | Lucide icon name                         |
| `tags`       | TEXT  | NOT NULL DEFAULT `'[]'`                               | JSON-serialized `string[]`               |
| `repo_name`  | TEXT  | nullable                                              | `'owner/repo'` — `NULL` if no GitHub link|
| `created_at` | TEXT  | NOT NULL                                              | ISO 8601 timestamp                       |
| `updated_at` | TEXT  | NOT NULL                                              | ISO 8601 timestamp                       |

**Status values:** `active` | `paused` | `completed` | `archived`

```sql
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
```

### Entity Relationship (Mermaid)

```mermaid
erDiagram
    projects {
        TEXT id PK
        TEXT name
        TEXT description
        TEXT status
        TEXT color
        TEXT icon
        TEXT tags
        TEXT repo_name
        TEXT created_at
        TEXT updated_at
    }
    work_sessions {
        TEXT id PK
        TEXT project_id FK
        INTEGER duration_ms
        TEXT status
    }
    validation_phases {
        TEXT id PK
        TEXT project_id FK
        TEXT name
        INTEGER order_index
    }
    validation_items {
        TEXT id PK
        TEXT project_id FK
        TEXT status
        TEXT validated_at
    }
    projects ||--o{ work_sessions : "has"
    projects ||--o{ validation_phases : "owns"
    projects ||--o{ validation_items : "owns"
```

---

## IPC Channels

| Channel                  | Handler                   | Description                                              |
|--------------------------|---------------------------|----------------------------------------------------------|
| `projects:list`          | `handleListProjects`      | Returns all projects with validation progress counters   |
| `projects:get-by-id`     | `handleGetProjectById`    | Returns a single project by ID                           |
| `projects:create`        | `handleCreateProject`     | Creates a new project                                    |
| `projects:update`        | `handleUpdateProject`     | Partially updates project fields                         |
| `projects:archive`       | `handleArchiveProject`    | Sets status to `archived`                                |
| `projects:delete`        | `handleDeleteProject`     | Permanently deletes project and all cascaded data        |
| `projects:get-metrics`   | `handleGetProjectMetrics` | Returns aggregated metrics (time, daily progress, unstable modules) |

All handlers return `IpcResponse<T>` with `{ success: boolean, data?, error? }`.

---

## Key Types

### `Project`

```typescript
interface Project {
    id: string
    name: string
    description: string
    status: ProjectStatus          // 'active' | 'paused' | 'completed' | 'archived'
    color: string                  // hex e.g. '#6366f1'
    icon: string                   // Lucide icon name
    tags: string[]
    repoName: string | null
    createdAt: string
    updatedAt: string
}
```

### `ProjectWithProgress`

Extends `Project` with aggregated validation counts fetched via a LEFT JOIN:

```typescript
interface ProjectWithProgress extends Project {
    validationProgress: {
        total: number   // total validation items
        ok: number      // items with status 'ok'
    }
}
```

### `ProjectMetrics`

Returned by `projects:get-metrics`:

```typescript
interface ProjectMetrics {
    totalMs: number               // sum of duration_ms for finished sessions
    sessionCount: number          // count of sessions with non-null duration_ms
    dailyProgress: DailyProgress[]  // per-day validated item counts (last 30 days, ascending)
    unstableModules: UnstableModule[] // top 5 phases by broken+partial item count
}
```

---

## Data Migration from JSON

`migrateProjectsFromJson(db)` in `electron/db/database.ts` runs after all SQL migrations
if `userData/projects.json` exists and the `projects` table is empty.

- Old fields are mapped to new schema (defaults applied for missing fields)
- After successful import, the file is renamed to `projects.json.bak`
- If the table is non-empty (app already migrated), the function is a no-op
