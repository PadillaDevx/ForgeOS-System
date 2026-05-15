# TASKS.md — ForgeOS: Projects & Functional Validation

## Problem
ForgeOS is a fully functional Electron + React + SQLite desktop app. Projects are stored in a flat JSON file, lack rich metadata, and have no connection to validation, sessions, or metrics. The system needs a complete redesign of the project entity as the central organizing unit of the application, with functional validation (phase/item checklists, JSON import, templates) as the core differentiator.

## Solution
Eight sequential features migrate projects to SQLite, rebuild the Projects UI, add a per-project detail view with tabs, implement a validation system with drag & drop phases, JSON import, template storage, session linking, and project metrics. All features use existing IPC/query patterns. New dependencies: `lucide-react`, `@dnd-kit/core`, `@dnd-kit/sortable`.

---

### Feature 1: Projects — Database Layer & Data Migration
Migrate projects from JSON flat file (`userData/projects.json`) to SQLite. Create the `projects` table with full schema (color, icon, tags, status, updated_at). Rewrite `projects.ipc.ts` to use SQLite queries. Update TypeScript types and IPC constants. Add i18n keys.

  - [x] Create `electron/db/migrations/003_projects_table.sql` — defines `projects` table with columns: id, name, description, status (active|paused|completed|archived), color, icon, tags (JSON array as TEXT), repo_name, created_at, updated_at
  - [x] Create `electron/db/queries/projects.queries.ts` — export functions: `listProjects`, `getProjectById`, `createProject`, `updateProject`, `archiveProject`, `deleteProject`, `getProjectWithValidationProgress` using `better-sqlite3` prepared statements
  - [x] Update `electron/db/database.ts` — add `migrateProjectsFromJson(db)` function called after `runMigrations()`: reads `userData/projects.json` if it exists and table is empty, maps old fields to new schema, inserts rows, renames file to `.bak`
  - [x] Rewrite `electron/ipc/projects.ipc.ts` — remove all `fs` JSON I/O, import `getDb()` and all query functions, register handlers for: `projects:list`, `projects:get-by-id`, `projects:create`, `projects:update`, `projects:archive`, `projects:delete`. `list` handler returns `validationProgress: { total, ok }` per project
  - [x] Update `src/constants/ipc.constants.ts` — add `PROJECTS_GET_BY_ID`, `PROJECTS_UPDATE`, `PROJECTS_ARCHIVE` constants under `// Projects` section
  - [x] Update `src/types/project.types.ts` — replace `Project` interface with new shape (add color, icon, tags, status, updatedAt), add `ProjectStatus` union type, add `ProjectWithProgress` type, keep `CreateProjectInput` but extend it
  - [x] Update `src/services/ipc.bridge.ts` — add `getProjectById(id)`, `updateProject(id, patch)`, `archiveProject(id)` bridge functions
  - [x] Add project i18n keys to `src/i18n/translations.ts` — add `projects.*` namespace covering status labels (active, paused, completed, archived), form labels, action buttons in both `en` and `es` locales
  - [x] Run `npm run typecheck` and fix any TypeScript errors (pre-existing errors only, none caused by Feature 1)
  - [x] Run `vitest run --reporter=verbose` — 42 tests pass (16 new project query tests added)
  - [x] Write tests in `electron/db/__tests__/queries.test.ts` — cover `listProjects`, `getProjectById`, `createProject`, `updateProject`, `deleteProject` using in-memory SQLite
  - [x] Pass code review
  - [x] Commit

---

### Feature 2: Projects List Page — UI Redesign
Rebuild `ProjectsPage.tsx` with rich card design. Install `lucide-react`. Create color palette and icon picker components. Add status filter. Create full project creation form with color, icon, tags, and repo fields.

  - [x] Install `lucide-react` — run `npm install lucide-react` and verify it appears in `package.json` dependencies
  - [x] Create `src/constants/project.constants.ts` — define `PROJECT_COLORS` array (12 objects `{ name, hex }` with dark-friendly palette), define `PROJECT_ICONS` array (~20 Lucide icon name strings: Code, Server, Globe, Database, Cpu, Package, Layers, Rocket, Shield, Zap, GitBranch, Monitor, etc.)
  - [x] Create `src/components/ui/ColorPalette.tsx` — controlled component `<ColorPalette value onChange />` rendering 4×3 grid of circular swatches; selected swatch shows checkmark ring; keyboard-navigable
  - [x] Create `src/components/ui/IconPicker.tsx` — controlled component `<IconPicker value onChange />` rendering scrollable grid of Lucide icons by name; selected icon highlighted with border ring
  - [x] Create `src/components/ProjectCard.tsx` — receives `ProjectWithProgress` prop; renders: colored left border using `project.color`, Lucide icon by name, name + description (line-clamp-2), status badge, validation progress bar `ok/total`, tags (overflow hidden), click navigates to `/projects/:id`
  - [x] Rewrite `src/pages/Projects/ProjectsPage.tsx` — header with title + "New Project" button; status filter tab bar (All | Active | Paused | Completed | Archived); responsive grid (2-col md, 3-col lg) of `<ProjectCard>`; create panel (modal or slide-over) with all new fields; `<EmptyState>` when no projects
  - [x] Run `npm run typecheck` and fix any TypeScript errors
  - [x] Run build check with `npm run preview` or `electron-vite build` and verify no compile errors
  - [x] Write Vitest component tests for `ColorPalette.tsx` and `IconPicker.tsx` — verify selection behavior and rendering
  - [x] Pass code review
  - [x] Commit

---

### Feature 3: Project Detail View — Tabs Architecture
Create the `/projects/:id` route with a tabbed layout. Implement General, GitHub, Issues, and Sessions tabs (stub or functional). Add routing.

  - [x] Update `src/constants/routes.constants.ts` — add `PROJECT_DETAIL: '/projects/:id'` and `PROJECT_DETAIL_TAB: '/projects/:id/:tab'`
  - [x] Create `src/pages/Projects/ProjectDetailPage.tsx` — reads `projectId` from `useParams()`; fetches project via `ipc.getProjectById()`; renders accent bar with project color; icon + name header; tab bar: General | GitHub | Issues | Sessions | Validation; uses `:tab` URL param to persist active tab; shows 404-style state if project not found
  - [x] Create `src/pages/Projects/tabs/GeneralTab.tsx` — editable metadata (name, description, color, icon, status, tags, repo_name); local edit mode state; Save / Cancel buttons; "Archive project" danger action; displays creation date
  - [x] Create `src/pages/Projects/tabs/GitHubTab.tsx` — if no `repo_name`: empty state with "Link a repo" CTA; if set: calls existing GitHub IPC to fetch real-time repo data (description, stars, open issues count, last push); `shell.openExternal` link; graceful error state for API failures
  - [x] Create `src/pages/Projects/tabs/IssuesTab.tsx` — if `repo_name` set: fetches issues via existing `github:get-issues` IPC filtered by repo; reuses existing issues list UI pattern; if no repo: empty state
  - [x] Create `src/pages/Projects/tabs/SessionsTab.tsx` — fetches sessions via `sessions:get-by-project` IPC (added in Feature 7); for now use placeholder with `sessions:get-all` filtered client-side; shows `SessionCard` list + total time; empty state
  - [x] Update `src/App.tsx` — add `<Route path="/projects/:id" element={<ProjectDetailPage />} />` and `<Route path="/projects/:id/:tab" element={<ProjectDetailPage />} />` nested correctly in the router
  - [x] Run `npm run typecheck` and fix any TypeScript errors
  - [x] Run build check and verify routing works end to end
  - [x] Write Vitest tests for route constants and `ProjectDetailPage` mount (mock IPC)
  - [x] Pass code review
  - [x] Commit

---

### Feature 4: Validation — Database Schema & IPC Layer
Create `validation_phases`, `validation_items`, and `validation_item_phases` tables (many-to-many). Build all query functions and IPC handlers. Add TypeScript types and IPC constants. Register in `main.ts`.

  - [x] Create `electron/db/migrations/004_validation_schema.sql` — creates tables: `validation_phases` (id, project_id FK→projects, name, description, order_index, created_at), `validation_items` (id, project_id FK→projects, text, status DEFAULT 'pending', criticality DEFAULT 'normal', notes, validated_at, created_at), `validation_item_phases` (item_id FK→items, phase_id FK→phases, order_index, PRIMARY KEY(item_id, phase_id))
  - [x] Create `electron/db/queries/validation.queries.ts` — export: `getPhasesWithProgress`, `getPhaseWithItems`, `createPhase`, `updatePhase`, `deletePhase`, `reorderPhases` (transaction), `createItem`, `addItemToPhase`, `updateItemStatus`, `updateItem`, `removeItemFromPhase`, `deleteItem`, `getValidationSummary`; all use prepared statements and handle FK cascade correctly
  - [x] Create `electron/ipc/validation.ipc.ts` — register all IPC handlers for channels: `validation:get-phases`, `validation:get-phase-items`, `validation:create-phase`, `validation:update-phase`, `validation:delete-phase`, `validation:reorder-phases`, `validation:create-item`, `validation:update-item-status`, `validation:update-item`, `validation:remove-item-from-phase`, `validation:delete-item`, `validation:get-summary`, `validation:import-json`; all follow `IpcResponse<T>` pattern
  - [x] Update `electron/main.ts` — import `registerValidationIpc` and call it after existing IPC registrations
  - [x] Add `src/constants/ipc.constants.ts` — add all `validation:*` channel constants under `// Validation` section
  - [x] Create `src/types/validation.types.ts` — define: `ValidationStatus` union, `ValidationCriticality` union, `ValidationPhase`, `ValidationPhaseWithProgress`, `ValidationItem`, `ValidationSummary`, `ImportPhase`, `ImportItem`, `ParsedImport` interfaces
  - [x] Update `src/services/ipc.bridge.ts` — add all validation IPC bridge functions
  - [x] Run `npm run typecheck` and fix any TypeScript errors
  - [x] Write tests in `electron/db/__tests__/queries.test.ts` — cover validation query functions: createPhase, createItem, addItemToPhase, updateItemStatus, getValidationSummary, reorderPhases; use in-memory SQLite with both 003 and 004 migrations applied
  - [x] Pass code review
  - [x] Commit

---

### Feature 5: Validation Tab UI
Build the full validation UI: summary metrics header, collapsible phase cards with drag & drop reordering via dnd-kit, item rows with status cycling and inline notes, criticality badges. Install dnd-kit.

  - [x] Install `@dnd-kit/core` and `@dnd-kit/sortable` — run `npm install @dnd-kit/core @dnd-kit/sortable` and verify in `package.json`
  - [x] Create `src/components/validation/CriticalityBadge.tsx` — small badge component; prop: `criticality: ValidationCriticality`; background/text color map: critical=red-900/red-300, high=orange-900/orange-300, normal=zinc-700/zinc-400, low=zinc-800/zinc-500
  - [x] Create `src/components/validation/StatusIcon.tsx` — renders Lucide icon for each status: ok=CheckCircle2 (green-400), broken=XCircle (red-400), partial=AlertCircle (yellow-400), pending=Circle (zinc-500), unvalidated=MinusCircle (zinc-600); prop: `status: ValidationStatus`
  - [x] Create `src/components/validation/ValidationItemRow.tsx` — renders one validation item: status cycle button (click cycles pending→ok→broken→partial→unvalidated→pending), item text (click to edit inline with input, saves on Enter/blur), `<CriticalityBadge>`, notes toggle button; notes textarea appears inline below and saves on blur; delete button; calls IPC on each action
  - [x] Create `src/components/validation/PhaseCard.tsx` — collapsible card; header: drag handle (useSortable from dnd-kit), order number, phase name, `X/Y` progress fraction, up-arrow button, down-arrow button, collapse/expand chevron, delete button; body (when expanded): list of `<ValidationItemRow>` + "Add item" inline form; uses `useSortable` hook for dnd integration
  - [x] Create `src/components/validation/ValidationSummaryHeader.tsx` — 4 metric stat cards in a row: Total items (zinc), Completed ok (green), Progress % (blue), Critical pending (red); receives `ValidationSummary` prop; updates when summary changes
  - [x] Create `src/pages/Projects/tabs/ValidationTab.tsx` — fetches summary + phases on mount; renders `<ValidationSummaryHeader>` then `<DndContext onDragEnd={handleReorder}>` wrapping `<SortableContext items={phaseIds}>` with list of `<PhaseCard>`; optimistic phase reorder: update local state first, then IPC `validation:reorder-phases`; if IPC fails, revert; "Add phase" button at bottom
  - [x] Wire `ValidationTab` into `ProjectDetailPage.tsx` — import and render when active tab is 'validation'
  - [x] Run `npm run typecheck` and fix any TypeScript errors
  - [x] Run build check and verify drag & drop renders without errors
  - [x] Write Vitest tests for `CriticalityBadge`, `StatusIcon`, and `validation-import.service` (created next feature); mock IPC calls in `ValidationTab` test
  - [x] Pass code review
  - [x] Commit

---

### Feature 6: JSON Import + Validation Templates
Implement the JSON import pipeline: file drop zone, parser/validator service, preview modal with replace/append choice. Add validation template storage and apply functionality.

  - [ ] Create `src/services/validation-import.service.ts` — pure renderer-side service; export: `parseImportJson(raw: string): ImportParseResult` — parses JSON, validates structure (phases array, each phase has name, each item has text, criticality defaults to 'normal' if missing/invalid), returns `{ valid, error?, data?: ParsedImport }`; export `ImportParseResult` type
  - [ ] Create `src/components/validation/ImportPreviewModal.tsx` — receives `ParsedImport` and `hasExistingPhases: boolean` props; shows summary (X phases, Y items total), lists phase names with item counts; if `hasExistingPhases`: radio choice "Append to existing" / "Replace all existing"; "Confirm import" button calls `validation:import-json` IPC; "Cancel" closes; loading state during import; error display on failure
  - [ ] Create `src/components/validation/ImportJsonButton.tsx` — hidden `<input type="file" accept=".json" />`; styled trigger button "Import JSON"; drag-drop zone overlay on `ValidationTab` (dragover event); on file selected/dropped: `FileReader` reads content, calls `parseImportJson`, if valid opens `<ImportPreviewModal>`, if invalid shows inline error message with specific validation failure reason
  - [ ] Update `electron/ipc/validation.ipc.ts` — implement `validation:import-json` handler: receives `{ projectId, phases: ParsedImport['phases'], mode: 'append' | 'replace' }`; if mode='replace': DELETE all phases for project in transaction; then for each phase: INSERT phase, INSERT items, INSERT junction rows; entire operation in `db.transaction()`; return summary of created counts
  - [ ] Create `electron/db/migrations/005_validation_templates.sql` — creates tables: `validation_templates` (id, name, description, created_at), `template_phases` (id, template_id FK→templates CASCADE, name, description, order_index), `template_items` (id, phase_id FK→template_phases CASCADE, text, criticality, order_index)
  - [ ] Create `electron/db/queries/validation-templates.queries.ts` — export: `listTemplates`, `getTemplateWithPhases`, `saveAsTemplate` (reads all project phases/items, inserts into template tables in transaction), `applyTemplate` (reads template, calls import logic), `deleteTemplate`
  - [ ] Create `electron/ipc/validation-templates.ipc.ts` — register: `templates:validation:list`, `templates:validation:save`, `templates:validation:apply`, `templates:validation:delete`; register in `electron/main.ts`
  - [ ] Update `src/constants/ipc.constants.ts` — add `templates:validation:*` channel constants
  - [ ] Update `src/services/ipc.bridge.ts` — add template IPC bridge functions
  - [ ] Update `src/pages/Projects/tabs/ValidationTab.tsx` — add "Save as template" button in header (opens name input popover, calls `templates:validation:save`); add "Load template" button (opens `<TemplatePickerModal>` listing templates with apply action)
  - [ ] Create `src/components/validation/TemplatePickerModal.tsx` — lists saved templates with name, description, phase count; "Apply" button calls `templates:validation:apply` with mode choice; "Delete template" button; empty state
  - [ ] Add `templates.*` and `validation.*` i18n keys to `src/i18n/translations.ts` for both `en` and `es`
  - [ ] Run `npm run typecheck` and fix any TypeScript errors
  - [ ] Run build check
  - [ ] Write Vitest tests for `validation-import.service.ts` — cover valid JSON, missing phases, missing item text, invalid criticality (should default), empty phases array, malformed JSON
  - [ ] Write tests for `validation-templates.queries.ts` — cover saveAsTemplate and listTemplates
  - [x] Pass code review
  - [x] Commit

---

### Feature 7: Sessions ↔ Projects Integration
Add `project_id` column to `work_sessions`. Update session creation to optionally associate a project. Wire `SessionsTab` to show only project-filtered sessions.

  - [x] Create `electron/db/migrations/006_work_sessions_project_id.sql` — `ALTER TABLE work_sessions ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL`
  - [x] Update `electron/db/queries/sessions.queries.ts` — add `getSessionsByProject(db, projectId)` selecting WHERE project_id = ? ORDER BY started_at DESC
  - [x] Update `electron/ipc/sessions.ipc.ts` — add handler for `sessions:get-by-project` using `getSessionsByProject`; update `sessions:create` handler to accept optional `projectId` field in input and persist it
  - [x] Update `src/constants/ipc.constants.ts` — add `SESSIONS_GET_BY_PROJECT: 'sessions:get-by-project'`
  - [x] Update `src/types/session.types.ts` — add optional `projectId?: string` to `WorkSession` interface and `CreateSessionInput`
  - [x] Update `src/services/ipc.bridge.ts` — add `getSessionsByProject(projectId: string)` bridge function
  - [x] Update `src/pages/Projects/tabs/SessionsTab.tsx` — call `ipc.getSessionsByProject(projectId)` and remove the client-side filter placeholder from Feature 3; display sessions with `SessionCard`; show total time invested sum formatted as Xh Xm
  - [x] Update session start flow in existing `src/pages/Session/` — add optional project selector dropdown populated from `projects:list`; pre-fill `projectId` when launching session from within a project's `SessionsTab`
  - [x] Run `npm run typecheck` and fix any TypeScript errors
  - [x] Run build check
  - [x] Write tests — cover `getSessionsByProject` query and verify sessions:create correctly stores project_id
  - [x] Pass code review
  - [ ] Commit

---

### Feature 8: Project Metrics
Add per-project metrics: total time invested, validation progress over time, unstable modules. Surface in GeneralTab.

  - [ ] Create `electron/db/queries/project-metrics.queries.ts` — export: `getProjectTimeInvested(db, projectId)` (SUM duration_ms WHERE project_id = ?), `getValidationProgressByDay(db, projectId)` (COUNT of validated items grouped by DATE(validated_at) for last 30 days), `getUnstableModules(db, projectId)` (per-phase count of broken+partial items, ORDER BY count DESC LIMIT 5)
  - [ ] Update `electron/ipc/projects.ipc.ts` — add `projects:get-metrics` handler that calls all three metric queries and returns `ProjectMetrics` object
  - [ ] Update `src/constants/ipc.constants.ts` — add `PROJECTS_GET_METRICS: 'projects:get-metrics'`
  - [ ] Add `ProjectMetrics` interface to `src/types/project.types.ts` — `{ timeInvestedMs: number, progressByDay: Array<{ date: string, count: number }>, unstableModules: Array<{ phaseName: string, issues: number }> }`
  - [ ] Update `src/services/ipc.bridge.ts` — add `getProjectMetrics(projectId: string)` bridge function
  - [ ] Update `src/pages/Projects/tabs/GeneralTab.tsx` — after metadata section add "Project Metrics" section: `<MetricCard>` for total time (formatted Xh Xm using existing MetricCard component), bar chart (recharts BarChart) for daily validation progress (last 30 days), ordered list of top unstable modules with issue counts; show skeleton placeholders while loading; graceful empty state if no data
  - [ ] Create `docs/architecture/projects.md` — ERD diagram (Mermaid) of new project-related tables, description of each table's role, data flow diagram for projects module
  - [ ] Create `docs/architecture/validation.md` — data flow: JSON import → parser → IPC → DB → UI; schema description for validation_phases, validation_items, validation_item_phases, templates; phase reordering mechanism
  - [ ] Run `npm run typecheck` and fix any TypeScript errors
  - [ ] Run `npm run test:coverage` and verify overall coverage >= 80% on new files
  - [ ] Run build check — `electron-vite build` must complete without errors
  - [ ] Write tests for `project-metrics.queries.ts` — cover getProjectTimeInvested with known session data, getUnstableModules with mixed item statuses
  - [ ] Pass code review
  - [ ] Commit
