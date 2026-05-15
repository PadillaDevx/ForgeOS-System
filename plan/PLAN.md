<ORIGINAL_PLAN>

# PLAN.md — Feature: Proyectos & Validación Funcional
> Módulo de mejora para ForgeOS (app ya funcional).
> Leído por Mimi (Claude Sonnet 4.6). Ver Sección 7 para instrucciones de operación.

---

## 1. Contexto

ForgeOS ya está desarrollado y funcional. Esta feature rediseña y expande
únicamente la sección "Proyectos" del sistema.

El cambio conceptual central es:

> La entidad principal del sistema deja de ser el **repositorio GitHub**
> y pasa a ser el **PROYECTO** — una entidad propia que puede o no
> tener un repo conectado.

El centro de un proyecto no es el tiempo trabajado ni los issues:
es el **estado funcional real del software**.

---

## 2. Rediseño de la entidad Proyecto

### 2.1 Estructura de un Proyecto

Un proyecto tiene 5 módulos internos:

```
PROYECTO
├── 1. Información general
├── 2. Integración GitHub       ← opcional
├── 3. Issues / Tareas          ← puede venir de GitHub o ser manual
├── 4. Sesiones de trabajo      ← timer, historial, notas
└── 5. Validación Funcional     ← ALMA del sistema ★
```

### 2.2 Esquema de base de datos — entidades nuevas

```sql
-- Proyecto (entidad central)
CREATE TABLE projects (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  description  TEXT,
  status       TEXT NOT NULL DEFAULT 'activo',
  -- 'activo' | 'pausado' | 'completado' | 'archivado'
  color        TEXT,            -- hex, para identificación visual
  icon         TEXT,            -- emoji o nombre de ícono
  tags         TEXT,            -- JSON array de strings
  repo_name    TEXT,            -- 'owner/repo' — NULL si no tiene GitHub
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

-- Fases de validación funcional (agrupadores)
CREATE TABLE validation_phases (
  id          TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,       -- ej: "Autenticación y sesión"
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

-- Ítems de validación dentro de cada fase
CREATE TABLE validation_items (
  id           TEXT PRIMARY KEY,
  phase_id     TEXT NOT NULL REFERENCES validation_phases(id) ON DELETE CASCADE,
  project_id   TEXT NOT NULL,      -- desnormalizado para queries rápidas
  text         TEXT NOT NULL,      -- ej: "¿El login funciona?"
  status       TEXT NOT NULL DEFAULT 'pendiente',
  -- 'pendiente' | 'ok' | 'roto' | 'parcial' | 'sin_validar'
  criticality  TEXT NOT NULL DEFAULT 'normal',
  -- 'critico' | 'alto' | 'normal' | 'bajo'
  notes        TEXT,               -- observaciones al validar
  validated_at TEXT,               -- cuándo fue marcado por última vez
  order_index  INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL
);
```

> Las tablas existentes (`work_sessions`, `checklist_items`, etc.) NO se modifican.
> Solo se agrega `project_id` como foreign key donde corresponda — ver Sección 4.

---

## 3. Feature: Import de Validaciones por JSON ★ MVP crítico

Esta es la feature diferenciadora del sistema. Permite importar una lista completa
de validaciones funcionales desde un archivo JSON externo.

### Caso de uso real:
El usuario recibe (o genera) un JSON con las fases y validaciones de su proyecto
(ej: generado por Claude). Lo importa en ForgeOS y en segundos tiene su tablero
de validación listo para empezar a probar.

### Formato JSON de import:

```json
{
  "project_name": "HematoScan",
  "version": "1.0",
  "phases": [
    {
      "name": "Autenticación y sesión",
      "description": "Flujo completo de login, roles y sesión activa",
      "items": [
        {
          "text": "¿Login con email + contraseña funciona?",
          "criticality": "critico"
        },
        {
          "text": "¿Error visible si credenciales incorrectas?",
          "criticality": "critico"
        },
        {
          "text": "¿Los 4 roles cargan correctamente tras login?",
          "criticality": "critico"
        },
        {
          "text": "¿Admin ve todos los estudios, usuario solo los suyos?",
          "criticality": "critico"
        }
      ]
    },
    {
      "name": "Dashboard y navegación",
      "items": [
        {
          "text": "¿El dashboard carga sin errores de consola?",
          "criticality": "alto"
        },
        {
          "text": "¿La navegación entre secciones no rompe nada?",
          "criticality": "alto"
        }
      ]
    }
  ]
}
```

### Comportamiento del import:
- Drag & drop del archivo JSON sobre la sección de validación, O botón "Importar JSON"
- Previsualización antes de confirmar (mostrar cuántas fases e ítems se van a crear)
- Si el proyecto ya tiene fases: preguntar si reemplaza o agrega
- Todos los ítems importados inician con `status: 'pendiente'`
- Import inválido muestra error descriptivo, no rompe nada

---

## 4. Relaciones entre entidades existentes y nuevas

```
projects (nueva)
  ├── validation_phases (nueva)
  │     └── validation_items (nueva)
  ├── work_sessions (existente) ← agregar project_id nullable
  └── repo conectado via projects.repo_name → GitHub API
```

Migración necesaria en tabla existente:
```sql
-- Migración: 002_add_project_id.sql
ALTER TABLE work_sessions ADD COLUMN project_id TEXT
  REFERENCES projects(id) ON DELETE SET NULL;
```

---

## 5. UX — Pantallas a construir

### 5.1 Lista de Proyectos (`/projects`)
- Grid de tarjetas, una por proyecto
- Cada tarjeta muestra: nombre, color/ícono, estado, progreso de validación (% de ítems OK), tiempo total invertido
- Botón "Nuevo proyecto" + botón "Importar JSON" en el header
- Filtros: por estado, por tag

### 5.2 Vista de Proyecto (`/projects/:id`)
Tabs internos:
```
[ General ] [ GitHub ] [ Issues ] [ Sesiones ] [ Validación ★ ]
```

### 5.3 Tab: Validación Funcional (`/projects/:id/validation`)

Esta es la pantalla más importante. Debe sentirse como las capturas de referencia:

**Header de la pantalla:**
```
┌─────────────────────────────────────────────────────┐
│  58 total   1 completados   2% avance   31 críticos  │
│  Total items  Completados    Avance     pendientes    │
└─────────────────────────────────────────────────────┘
```

**Lista de fases (colapsables):**
```
┌─────────────────────────────────────────┐
│ 1  Autenticación y sesión        1/7  › │
├─────────────────────────────────────────┤
│ 2  Dashboard y navegación        0/6  › │
├─────────────────────────────────────────┤
│ 3  Creación de estudios          0/8  › │
└─────────────────────────────────────────┘
```

**Dentro de una fase expandida:**
- Cada ítem con: checkbox de estado, texto, badge de criticidad
- Estados visuales: ✅ ok (verde) | ❌ roto (rojo) | ⚠️ parcial (amarillo) | ⬜ pendiente
- Campo de notas inline al marcar un ítem (opcional, aparece al hacer clic)
- Botón "+" para agregar ítem manualmente dentro de la fase

**Principios de diseño para esta pantalla:**
- Fondo oscuro, tipografía limpia, mucho espacio respirable
- Badges de criticidad con color suave (no agresivo)
- Transiciones suaves al expandir/colapsar fases
- Sin modales innecesarios — todo inline
- Sensación: "dashboard de salud del proyecto", no "lista de tareas"

---

## 6. Features del MVP — orden estricto

### FEATURE A — Entidad Proyecto base
- Migración SQL: tabla `projects`
- CRUD completo de proyectos (crear, editar, archivar)
- Página lista de proyectos con tarjetas
- Conexión opcional a repo GitHub (campo `repo_name`)

### FEATURE B — Validación Funcional: estructura
- Migraciones SQL: `validation_phases` + `validation_items`
- CRUD de fases dentro de un proyecto (crear, renombrar, reordenar, eliminar)
- CRUD de ítems dentro de una fase
- Tab "Validación" en la vista de proyecto

### FEATURE C — Import JSON ★
- Parser y validador del formato JSON definido en Sección 3
- UI de drag & drop + botón de importar
- Pantalla de previsualización antes de confirmar
- Manejo de errores descriptivo

### FEATURE D — Dashboard de validación
- Header con métricas: total, completados, % avance, críticos pendientes
- Lista de fases colapsables con progreso `X/Y`
- Vista expandida de ítems con estados y badges
- Notas inline al validar un ítem

### FEATURE E — Conectar sesiones con proyectos
- Migración: agregar `project_id` a `work_sessions`
- Al iniciar una sesión, asociarla al proyecto activo
- Tab "Sesiones" en la vista de proyecto muestra historial filtrado

### FEATURE F — Métricas por proyecto
- Tiempo total invertido por proyecto
- Progreso de validación a lo largo del tiempo
- Módulos más inestables (más ítems rotos o parciales)
- Integración en el tab "General" del proyecto

---

## 7. Instrucciones para Mimi

### Al leer este PLAN.md:
1. Leerlo completo UNA sola vez
2. Leer los archivos clave del proyecto existente para entender contexto:
   - `electron/db/database.ts` — entender cómo están las migraciones
   - `electron/db/migrations/` — ver última migración para numerar la siguiente
   - `src/types/` — entender tipos existentes antes de crear nuevos
   - `src/pages/` — ver estructura de páginas existentes para ser consistente
   **No leer más archivos que estos 4 puntos al inicio.**
3. Hacer TODAS las preguntas de una sola vez si hay ambigüedad
4. Generar `CUSTOM_PLAN.md` con decisiones tomadas
5. Generar `TASKS.md` con tasks atómicos por feature

### Al generar TASKS.md:
- Cada task: un solo archivo o una responsabilidad clara
- Formato obligatorio:

```markdown
## TASK-[N] — [Nombre]
**Feature:** [A/B/C/D/E/F]
**Archivos a crear:** lista
**Archivos a modificar:** lista
**Archivos a NO tocar:** lista
**Descripción:** qué hacer exactamente
**Criterio de completitud:** cómo saber que está listo
```

### Optimización de tokens:
- Leer cada archivo del repo MÁXIMO una vez
- Implementar un task completo antes de pasar al siguiente
- No generar código especulativo ni scaffolding adelantado
- Reutilizar patrones ya existentes en el proyecto (mismos nombres de función, misma estructura de IPC, mismas convenciones de queries)

### Estado de tasks:
```
[ ] pendiente  [~] en progreso  [x] completado  [!] bloqueado
```

---

## 8. Preguntas que Mimi DEBE hacer antes de generar CUSTOM_PLAN.md

1. ¿Las fases de validación pueden reordenarse con drag & drop o solo con flechas arriba/abajo?
2. ¿Un ítem de validación puede pertenecer a múltiples fases o solo a una?
3. ¿El import JSON debe soportar actualizar ítems existentes (upsert) o solo crear nuevos?
4. ¿Quieres plantillas de validación guardadas (reutilizar el mismo JSON en otro proyecto)?
5. ¿El tab GitHub dentro del proyecto debe mostrar datos en tiempo real de la API o solo los cacheados?

---

*PLAN.md v1.0 — Feature: Proyectos & Validación Funcional — ForgeOS*

</ORIGINAL_PLAN>

---

<CUSTOM_PLAN>

# Custom Plan — Decisions & Technical Context

## User Decisions (answered 2026-05-15)

| Question | Decision |
|---|---|
| Phase reordering | **Both** — drag & drop (dnd-kit) + up/down arrows |
| Item ↔ Phase relationship | **Many-to-many** — a validation item can belong to multiple phases |
| JSON import mode | **Ask user** — modal dialog: "Replace all" or "Append" |
| Validation templates | **Yes** — save templates to DB for reuse across projects |
| GitHub tab data | **Real-time API** — live data via existing `@octokit/rest` integration |
| Existing projects | **Migrate** — move from JSON file (`projects.json`) to SQLite |
| Project colors | **Predefined palette** — 12 curated colors |
| i18n | **Yes** — all new text via `src/i18n/translations.ts` |
| Project icon | **Lucide React icons** — must install `lucide-react` |
| Code review | **Yes** — after each Feature |
| Tests | **Yes** — per Feature, coverage >= 80% |
| Documentation | **docs/ markdown** + **JSDoc comments** in code |

## Critical Technical Discoveries

### Projects are NOT in SQLite
- Current `electron/ipc/projects.ipc.ts` reads/writes a JSON flat file at `userData/projects.json`
- No `projects` table exists in the DB
- Migration plan must include: create table + one-time JSON→SQLite data migration

### Dependencies to Install
- `lucide-react` — for project icons (not in package.json)
- `@dnd-kit/core` + `@dnd-kit/sortable` — for drag & drop phase reordering

### Schema Change: Many-to-Many Items ↔ Phases
The original plan had `phase_id` directly on `validation_items` (one-to-many).
Since items can belong to multiple phases, the correct schema uses a junction table:
- `validation_item_phases (item_id, phase_id, order_index)` — links items to phases

### Existing IPC Channels for Projects
```
projects:list   → PROJECTS_LIST
projects:create → PROJECTS_CREATE
projects:delete → PROJECTS_DELETE
```
New channels to add: `projects:get-by-id`, `projects:update`, `projects:archive`

### Migration Numbering
Last migration: `002_add_github_login.sql`
New migrations sequence:
- `003_projects_table.sql`
- `004_validation_schema.sql`
- `005_validation_templates.sql`
- `006_work_sessions_project_id.sql`

</CUSTOM_PLAN>

---

<DETAILED_PLAN>

# Detailed Technical Plan — ForgeOS Projects & Functional Validation

## Problem Statement

ForgeOS is a fully functional Electron + React + SQLite desktop app. The current "Projects" section is rudimentary: projects are stored in a JSON flat file, have no rich metadata (color, icon, status, tags), and have no connection to validation, sessions, or metrics. The system needs a complete redesign of the project entity as the **central organizing unit** of the application, with functional validation as its core feature.

## Solution Overview

Eight sequential features are implemented in strict dependency order. Each feature is independently testable. The validation system (Features 4–6) is the primary differentiator: it allows developers to track the functional health of their software through structured checklists organized in phases, importable via JSON.

---

## Feature 1: Projects — Database Layer & Data Migration

### Problem
`projects.ipc.ts` stores projects in `userData/projects.json` via raw `fs.readFileSync/writeFileSync`. There is no SQLite table for projects. The existing `Project` TypeScript interface lacks: `color`, `icon`, `tags`, `status`, `updatedAt`. IPC channels are limited to list/create/delete.

### Solution

**Migration `003_projects_table.sql`:**
Create table `projects` with all new columns matching the planned schema: `id TEXT PRIMARY KEY`, `name TEXT NOT NULL`, `description TEXT`, `status TEXT NOT NULL DEFAULT 'active'` (values: `active|paused|completed|archived`), `color TEXT` (one of 12 predefined hex values), `icon TEXT` (Lucide icon name string), `tags TEXT` (JSON array serialized), `repo_name TEXT` (format `owner/repo`, nullable), `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL`.

**One-time JSON→SQLite migration:**
In `electron/db/database.ts`, after `runMigrations()`, add `migrateProjectsFromJson(database)` function. This function checks if `userData/projects.json` exists and if the `projects` table is empty. If both conditions are true, it reads the JSON, maps old fields (`type`, `repoFullName`, `repoHtmlUrl`, `createdAt`) to new schema fields, inserts rows using `db.prepare().run()`, and renames the JSON file to `projects.json.bak` to avoid re-migration on restart.

**`electron/db/queries/projects.queries.ts`** (new file):
Export functions using `better-sqlite3` prepared statements:
- `listProjects(db)` — SELECT all, ORDER BY created_at DESC
- `getProjectById(db, id)` — SELECT by primary key
- `createProject(db, input)` — INSERT with `crypto.randomUUID()`
- `updateProject(db, id, patch)` — UPDATE with `updated_at = NOW`
- `archiveProject(db, id)` — UPDATE status = 'archived'
- `deleteProject(db, id)` — DELETE by id
- `getProjectWithValidationProgress(db, id)` — JOIN with `validation_items` to compute total/ok counts

**`electron/ipc/projects.ipc.ts`** (full rewrite):
Remove all JSON file I/O. Import `getDb()` from `database.ts`. Import all functions from `projects.queries.ts`. Register handlers for new IPC channels. The `handleListProjects` now also returns `validationProgress: { total, ok }` per project.

**`src/constants/ipc.constants.ts`:**
Add new channels under `// Projects` section:
- `PROJECTS_GET_BY_ID: 'projects:get-by-id'`
- `PROJECTS_UPDATE: 'projects:update'`
- `PROJECTS_ARCHIVE: 'projects:archive'`

**`src/types/project.types.ts`:**
Replace existing `Project` interface with new shape. Keep `CreateProjectInput` but extend it. New `ProjectStatus` union type: `'active' | 'paused' | 'completed' | 'archived'`. Add `ProjectWithProgress` type that extends `Project` with `validationProgress`.

**`src/services/ipc.bridge.ts`:**
Add new functions: `getProjectById(id)`, `updateProject(id, patch)`, `archiveProject(id)`.

**`src/i18n/translations.ts`:**
Add keys for project status labels, form labels, and action buttons under `projects.*` namespace in both `en` and `es` locales.

---

## Feature 2: Projects List Page — UI Redesign

### Problem
`src/pages/Projects/ProjectsPage.tsx` has a basic card layout. It does not show color, icon, status badge, validation progress, or tags. There is no status filter. Project creation form is minimal.

### Solution

**Install `lucide-react`:**
Run `npm install lucide-react` and use it for project icons throughout the app.

**`src/constants/project.constants.ts`** (new file):
Define `PROJECT_COLORS` array of 12 objects `{ name: string, hex: string }` with curated dark-friendly palette. Define `PROJECT_ICONS` array of ~20 Lucide icon names (strings) commonly useful for dev projects: `'Code', 'Server', 'Globe', 'Database', 'Cpu', 'Package', 'Layers', 'Rocket', 'Shield', 'Zap', 'GitBranch', 'Monitor'`.

**`src/components/ui/ColorPalette.tsx`** (new file):
A controlled component `<ColorPalette value onChange />` that renders a 4×3 grid of circular swatches. Selected swatch shows a checkmark ring. Accessible with keyboard navigation.

**`src/components/ui/IconPicker.tsx`** (new file):
A controlled component `<IconPicker value onChange />` that renders a scrollable grid of Lucide icons. Each cell renders the dynamic icon by name using `lucide-react`'s dynamic import pattern. Selected icon highlighted with a ring.

**`src/components/ProjectCard.tsx`** (new file):
Card component that receives a `ProjectWithProgress` prop. Renders: colored left border/header using `project.color`, Lucide icon by name, project name + description (truncated), status badge (`Badge` UI component), validation progress bar `(ok/total)%`, tags list (overflow hidden), time invested (placeholder for Feature 8). Click navigates to `/projects/:id`.

**`src/pages/Projects/ProjectsPage.tsx`** (full rewrite):
- Header: title + `New Project` button + status filter tabs (`All | Active | Paused | Completed | Archived`)
- Body: responsive grid (2-col on medium, 3-col on large) of `<ProjectCard>`
- "Create Project" panel: inline slide-over or modal with: name input, description textarea, `<ColorPalette>`, `<IconPicker>`, status select, tags input (comma-separated), optional repo_name input with GitHub link validation
- Empty state: `<EmptyState>` component with CTA to create first project

**`src/pages/Projects/ProjectsPage.tsx` routing:**
Each card click uses `useNavigate('/projects/:id')`. This requires the route to exist — route is added in Feature 3.

---

## Feature 3: Project Detail View — Tabs Architecture

### Problem
No single-project detail page exists. The app routes (`src/App.tsx` or router config) have no `/projects/:id` route.

### Solution

**`src/constants/routes.constants.ts`:**
Add `ROUTES.PROJECT_DETAIL = '/projects/:id'` and `ROUTES.PROJECT_DETAIL_TAB = '/projects/:id/:tab'`.

**`src/pages/Projects/ProjectDetailPage.tsx`** (new file):
Top-level page that reads `projectId` from `useParams()`. Fetches project via `ipc.getProjectById()`. Renders a tab bar with 5 tabs: `General | GitHub | Issues | Sessions | Validation`. Uses `useNavigate` with the `:tab` param to persist active tab in URL. Shows project color as a top accent bar and project icon + name in the header.

**`src/pages/Projects/tabs/GeneralTab.tsx`** (new file):
Displays editable project metadata inline. Uses `react-hook-form`-style local state for edit mode. Shows: name, description, color/icon (editable), status, tags, repo_name, creation date. Has `Save changes` / `Cancel` buttons. Has `Archive project` danger action at bottom.

**`src/pages/Projects/tabs/GitHubTab.tsx`** (new file):
If `project.repo_name` is null, shows an empty state with option to link a repo. If `repo_name` is set, calls `ipc.getRepoInfo(repo_name)` (existing GitHub IPC channel `github:get-repos` or extend) to fetch real-time repo data: description, stars, open issues count, last push date. Shows link to open in browser via `shell.openExternal`. If API fails (no token, 404), shows error state gracefully.

**`src/pages/Projects/tabs/IssuesTab.tsx`** (new file):
If `project.repo_name` is set: fetches open issues via existing `github:get-issues` IPC channel filtered by repo. Reuses the existing issues list UI pattern from `src/pages/Issues/`. If no repo: shows empty state "Link a GitHub repo to see issues".

**`src/pages/Projects/tabs/SessionsTab.tsx`** (new file):
Fetches sessions filtered by `project_id` via new IPC channel `sessions:get-by-project`. Shows session history cards (reusing `SessionCard` component). Shows total time invested. Empty state if no sessions yet.

**`src/App.tsx`:**
Add route `<Route path="/projects/:id" element={<ProjectDetailPage />} />` and `<Route path="/projects/:id/:tab" element={<ProjectDetailPage />} />` nested under the existing projects section.

---

## Feature 4: Validation — Database Schema & IPC Layer

### Problem
No validation entities exist in the database. The many-to-many relationship between items and phases requires a junction table, which deviates from the original plan schema and must be designed carefully to avoid N+1 query issues.

### Solution

**Migration `004_validation_schema.sql`:**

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
  status       TEXT NOT NULL DEFAULT 'pending',
  criticality  TEXT NOT NULL DEFAULT 'normal',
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

Status values: `'pending' | 'ok' | 'broken' | 'partial' | 'unvalidated'`
Criticality values: `'critical' | 'high' | 'normal' | 'low'`

**`electron/db/queries/validation.queries.ts`** (new file):
- `getPhasesWithProgress(db, projectId)` — SELECT phases + COUNT(items) + COUNT(ok items) via LEFT JOIN, ORDER BY order_index
- `getPhaseWithItems(db, phaseId)` — SELECT phase + all items in that phase via JOIN, ORDER BY order_index
- `createPhase(db, input)` — INSERT with UUID
- `updatePhase(db, id, patch)` — UPDATE name/description/order_index
- `deletePhase(db, id)` — DELETE (CASCADE handles junction and items)
- `reorderPhases(db, projectId, orderedIds)` — transaction that updates order_index for each id
- `createItem(db, projectId, text, criticality)` — INSERT item, returns id
- `addItemToPhase(db, itemId, phaseId, orderIndex)` — INSERT into junction
- `updateItemStatus(db, id, status, notes)` — UPDATE status, notes, validated_at
- `updateItem(db, id, patch)` — UPDATE text, criticality
- `removeItemFromPhase(db, itemId, phaseId)` — DELETE from junction
- `deleteItem(db, id)` — DELETE item (CASCADE removes junction rows)
- `getValidationSummary(db, projectId)` — aggregate: total, ok, broken, partial, critical pending

**`electron/ipc/validation.ipc.ts`** (new file):
Registers IPC handlers for all validation operations. All handlers follow the `IpcResponse<T>` pattern with try/catch. Channels:
- `validation:get-phases` — getPhasesWithProgress
- `validation:get-phase-items` — getPhaseWithItems
- `validation:create-phase` — createPhase
- `validation:update-phase` — updatePhase
- `validation:delete-phase` — deletePhase
- `validation:reorder-phases` — reorderPhases
- `validation:create-item` — createItem + addItemToPhase
- `validation:update-item-status` — updateItemStatus
- `validation:update-item` — updateItem
- `validation:remove-item-from-phase` — removeItemFromPhase
- `validation:delete-item` — deleteItem
- `validation:get-summary` — getValidationSummary

**`electron/main.ts`:**
Import and call `registerValidationIpc(ipcMain, getDb())` analogously to how other IPC modules are registered.

**`src/constants/ipc.constants.ts`:**
Add all `validation:*` channel constants.

**`src/types/`** — add `validation.types.ts` (new file):
- `ValidationStatus` union type
- `ValidationCriticality` union type
- `ValidationPhase` interface
- `ValidationPhaseWithProgress` interface
- `ValidationItem` interface
- `ValidationSummary` interface

**`src/services/ipc.bridge.ts`:**
Add all validation IPC bridge functions.

---

## Feature 5: Validation Tab UI

### Problem
The validation tab is the most complex UI in the system. It needs: collapsible phases with drag & drop reordering and up/down arrows, items with status cycling, inline notes, criticality badges, and a summary metrics header. dnd-kit is not installed.

### Solution

**Install `@dnd-kit/core` and `@dnd-kit/sortable`:**
Run `npm install @dnd-kit/core @dnd-kit/sortable`.

**`src/pages/Projects/tabs/ValidationTab.tsx`** (new file):
Top-level component. Fetches summary + phases list on mount via IPC. Renders `<ValidationSummaryHeader>` and `<DndContext>` wrapping a list of `<PhaseCard>` components. Manages optimistic UI updates: when user reorders a phase, update local state immediately then call `validation:reorder-phases` IPC. If IPC fails, revert to previous order.

**`src/components/validation/ValidationSummaryHeader.tsx`** (new file):
Displays 4 metric cards in a row: Total items | Completed (ok) | Progress % | Critical pending. Styled as dark cards with colored numbers. Receives `ValidationSummary` prop.

**`src/components/validation/PhaseCard.tsx`** (new file):
Collapsible card for a validation phase. Header shows: drag handle (DndKit `useSortable`), phase number, phase name, `X/Y` progress, up/down arrow buttons, collapse chevron, delete button. Body (when expanded) shows list of `<ValidationItemRow>` + "Add item" button. Uses `useSortable` from `@dnd-kit/sortable` for drag handle integration. Arrow buttons call `validation:reorder-phases` with swapped order_index values.

**`src/components/validation/ValidationItemRow.tsx`** (new file):
Renders one validation item. Shows: status cycle button (click cycles through `pending → ok → broken → partial → unvalidated → pending`), item text (click to edit inline), criticality badge, notes expand button. Notes textarea appears below when toggled — saves on blur. Edit mode for item text saves on Enter or blur.

**`src/components/validation/CriticalityBadge.tsx`** (new file):
Small badge with soft background colors: critical=red-900/red-300, high=orange-900/orange-300, normal=zinc-700/zinc-400, low=zinc-800/zinc-500.

**`src/components/validation/StatusIcon.tsx`** (new file):
Renders the correct Lucide icon for each status: ok=`CheckCircle2` (green), broken=`XCircle` (red), partial=`AlertCircle` (yellow), pending=`Circle` (zinc), unvalidated=`MinusCircle` (zinc-600).

---

## Feature 6: JSON Import + Validation Templates

### Problem
No mechanism to import validation data from JSON. No template storage. The import must handle both "append" and "replace" modes based on user choice.

### Solution

**`src/services/validation-import.service.ts`** (new file):
Pure TypeScript service (renderer process). Exports:
- `parseImportJson(raw: string): ImportParseResult` — Parses and validates JSON against the defined schema. Returns `{ valid: boolean, error?: string, data?: ParsedImport }`. Validates: `phases` array exists, each phase has `name`, each item has `text` and valid `criticality`. Unknown criticality values default to `'normal'`.
- `ParsedImport` type: `{ projectName?: string, phases: Array<{ name, description?, items: Array<{ text, criticality }> }> }`

**`src/components/validation/ImportJsonButton.tsx`** (new file):
Contains: a file input (`accept=".json"`) hidden behind a styled button, and a drag-drop zone. On file drop or selection, reads file with `FileReader`, calls `parseImportJson()`, and if valid, shows `<ImportPreviewModal>`. If invalid, shows inline error toast/message.

**`src/components/validation/ImportPreviewModal.tsx`** (new file):
Shows a summary of what will be imported: "X phases, Y items total". Lists phase names with item counts. If project already has phases, shows a radio choice: "Append to existing" / "Replace all existing". `Confirm import` button calls `validation:import-json` IPC. `Cancel` closes modal.

**`electron/ipc/validation.ipc.ts`** — add handler:
- `validation:import-json` — receives `{ projectId, phases: ParsedImport['phases'], mode: 'append' | 'replace' }`. If mode is `replace`: DELETE all existing phases for project (CASCADE handles items). Then for each phase: INSERT phase, INSERT items, INSERT junction rows. All in a single transaction via `db.transaction()`.

**Validation Templates:**

**Migration `005_validation_templates.sql`:**
```sql
CREATE TABLE IF NOT EXISTS validation_templates (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS template_phases (
  id          TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES validation_templates(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS template_items (
  id           TEXT PRIMARY KEY,
  phase_id     TEXT NOT NULL REFERENCES template_phases(id) ON DELETE CASCADE,
  text         TEXT NOT NULL,
  criticality  TEXT NOT NULL DEFAULT 'normal',
  order_index  INTEGER NOT NULL DEFAULT 0
);
```

**`electron/db/queries/templates.queries.ts`** (new file):
- `listTemplates(db)` — SELECT all templates
- `getTemplateWithPhases(db, templateId)` — SELECT full template tree
- `saveAsTemplate(db, name, description, projectId)` — reads all phases/items for project, inserts into template tables in a transaction
- `deleteTemplate(db, id)` — DELETE
- `applyTemplate(db, projectId, templateId, mode)` — reads template, calls same import logic as JSON import

**`electron/ipc/validation-templates.ipc.ts`** (new file):
Channels: `templates:validation:list`, `templates:validation:save`, `templates:validation:apply`, `templates:validation:delete`.

**UI additions in `ValidationTab.tsx`:**
Add "Save as template" button in tab header. Add "Load template" button that opens a `<TemplatePickerModal>` listing saved templates.

---

## Feature 7: Sessions ↔ Projects Integration

### Problem
`work_sessions` has no `project_id` column. Sessions cannot be filtered by project. The session creation flow does not ask or associate a project.

### Solution

**Migration `006_work_sessions_project_id.sql`:**
```sql
ALTER TABLE work_sessions ADD COLUMN project_id TEXT
  REFERENCES projects(id) ON DELETE SET NULL;
```

**`electron/db/queries/sessions.queries.ts`:**
Add `getSessionsByProject(db, projectId)` — SELECT WHERE project_id = ?, ORDER BY started_at DESC.

**`electron/ipc/sessions.ipc.ts`:**
- Add handler for `sessions:get-by-project`
- Update `sessions:create` handler to accept optional `projectId` in input and store it

**`src/constants/ipc.constants.ts`:**
Add `SESSIONS_GET_BY_PROJECT: 'sessions:get-by-project'`.

**`src/types/session.types.ts`:**
Add optional `projectId?: string` to `WorkSession` type and `CreateSessionInput`.

**`src/pages/Session/`** (existing session page):
If the user is viewing a project detail and starts a session from the Sessions tab, the `projectId` is pre-filled. If started from the global session page, it shows an optional project selector dropdown populated from `projects:list`.

**`src/pages/Projects/tabs/SessionsTab.tsx`:**
Call `ipc.getSessionsByProject(projectId)` instead of `ipc.getAllSessions()`. Display filtered session cards + total time sum.

---

## Feature 8: Project Metrics

### Problem
No per-project metrics exist. The General tab currently has no data-driven content beyond project metadata.

### Solution

**`electron/db/queries/project-metrics.queries.ts`** (new file):
- `getProjectTimeInvested(db, projectId)` — SUM(duration_ms) FROM work_sessions WHERE project_id = ?
- `getValidationProgressOverTime(db, projectId)` — SELECT validated_at, COUNT(*) GROUP BY DATE(validated_at) WHERE project_id = ? — for sparkline chart
- `getUnstableModules(db, projectId)` — SELECT phase.name, COUNT(items with status='broken' OR 'partial') as issues GROUP BY phase, ORDER BY issues DESC LIMIT 5

**`electron/ipc/projects.ipc.ts`:**
Add `projects:get-metrics` handler that returns all three metric objects for a given `projectId`.

**`src/constants/ipc.constants.ts`:**
Add `PROJECTS_GET_METRICS: 'projects:get-metrics'`.

**`src/types/project.types.ts`:**
Add `ProjectMetrics` interface: `{ timeInvestedMs: number, progressByDay: Array<{ date, count }>, unstableModules: Array<{ phase, issues }> }`.

**`src/pages/Projects/tabs/GeneralTab.tsx`:**
After the metadata section, add a "Project Metrics" section showing:
- `<MetricCard>` for total time invested (formatted as Xh Xm)
- Bar chart (using existing `recharts` dependency) for validation progress by day
- List of top 3 unstable modules with issue counts

---

## Cross-Cutting Concerns

### Documentation
- Create `docs/architecture/projects.md` — ERD and module architecture for the new projects system
- Create `docs/architecture/validation.md` — data flow for validation: DB → IPC → renderer → UI
- All new functions get JSDoc with `@param`, `@returns`, `@throws` comments

### Testing Strategy
- `electron/db/__tests__/` — add tests for all new query functions using an in-memory SQLite DB
- `src/` renderer tests — add Vitest tests for `validation-import.service.ts` parser
- Coverage >= 80% on new files

### i18n Additions in `translations.ts`
New key namespaces: `projects.*`, `validation.*`, `templates.*` — covering all labels, empty states, error messages, and action button text for both `en` and `es` locales.

</DETAILED_PLAN>