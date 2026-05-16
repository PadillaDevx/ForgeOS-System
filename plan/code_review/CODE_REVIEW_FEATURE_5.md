# Code Review — Feature 5: Phase 3B — Create `projects.service.ts`

**Date:** 2026-05-16
**Reviewer:** GitHub Copilot
**Branch:** `feat/projects-db-layer` (uncommitted working tree)
**Files reviewed:**
- `src/services/projects.service.ts` _(new)_
- `src/services/__tests__/projects.service.test.ts` _(new)_
- `src/pages/Projects/ProjectsPage.tsx` _(modified)_
- `src/pages/Projects/ProjectDetailPage.tsx` _(modified)_
- `src/pages/Projects/tabs/GeneralTab.tsx` _(modified)_
- `src/pages/Session/NewSessionModal.tsx` _(modified)_

---

## Summary

Feature 5 creates `src/services/projects.service.ts` as the single legal caller for all project-related IPC bridge functions (`listProjects`, `getProjectById`, `createProject`, `updateProject`, `archiveProject`, `deleteProject`, `getProjectMetrics`), then updates `ProjectsPage.tsx`, `ProjectDetailPage.tsx`, `GeneralTab.tsx`, and `NewSessionModal.tsx` to consume the new service. As a bonus, `listProjects` in `NewSessionModal.tsx` was also migrated ahead of Feature 6.

The service implementation is correct: all 7 functions delegate to the exact IPC bridge counterpart, type signatures match `ipc.bridge.ts` exactly (including `string` IDs, not `number`), and **zero project IPC calls leak into the verified UI components**. The 16 unit tests cover success and error paths for all 7 functions and use the correct plain-text file header format (the lesson from Feature 4 was applied).

The primary concern is **documentation language**: three of the four modified UI files still carry English `@file`/`@description` headers, and `GeneralTab.tsx` — despite having a correct Spanish file header — retains English section separators, English JSDoc on props and handlers, and one English inline comment. This is the same class of violation found in Features 3 and 4.

---

## Critical Issues

### C1 — `ProjectDetailPage.tsx`: English file header

**File:** [src/pages/Projects/ProjectDetailPage.tsx](../../src/pages/Projects/ProjectDetailPage.tsx)

The file was modified in this feature (IPC import swapped) but the header was not translated to Spanish, and it still uses non-standard `@file`/`@description` tags.

**Current:**
```ts
/**
 * @file ProjectDetailPage.tsx
 * @description Project detail page with a 5-tab architecture.
 * Fetches the project by ID from `useParams()` and renders:
 * General | GitHub | Issues | Sessions | Validation (Coming Soon).
 */
```

**Required (Spanish, plain-text format per PLAN.md):**
```ts
/**
 * ProjectDetailPage.tsx
 *
 * Página de detalle de un proyecto con arquitectura de cinco pestañas.
 * Obtiene el proyecto por ID desde `useParams()` y renderiza:
 * General | GitHub | Issues | Sesiones | Validación.
 *
 * Se comunica con el proceso principal exclusivamente a través de projectsService.
 */
```

---

### C2 — `ProjectsPage.tsx`: English file header

**File:** [src/pages/Projects/ProjectsPage.tsx](../../src/pages/Projects/ProjectsPage.tsx)

Same violation: the file was modified and the header was not translated.

**Current:**
```ts
/**
 * @file ProjectsPage.tsx
 * @description Projects list page — rich redesign with status filters, cards, and creation modal.
 */
```

**Required:**
```ts
/**
 * ProjectsPage.tsx
 *
 * Página de lista de proyectos con filtros de estado, vista en tarjeta/lista y modal de creación.
 * Delega las llamadas de proyectos a projectsService; las llamadas de GitHub se migrarán en Feature 7.
 */
```

---

### C3 — `NewSessionModal.tsx`: English file header

**File:** [src/pages/Session/NewSessionModal.tsx](../../src/pages/Session/NewSessionModal.tsx)

Same violation. The file was modified (bonus migration of `listProjects`) and the header was not translated.

**Current:**
```ts
/**
 * @file NewSessionModal.tsx
 * @description Two-step modal for starting a new work session.
 * Step 1: Select a GitHub repository.
 * Step 2: Select an existing issue or provide a custom title.
 * Optional: Associate the session with a project.
 */
```

**Required:**
```ts
/**
 * NewSessionModal.tsx
 *
 * Modal de dos pasos para iniciar una nueva sesión de trabajo.
 * Paso 1: seleccionar un repositorio de GitHub.
 * Paso 2: seleccionar un issue existente o ingresar un título personalizado.
 * Opcional: asociar la sesión a un proyecto local.
 *
 * Las llamadas a GitHub (getRepos, getIssues) se migrarán a githubService en Feature 7.
 */
```

---

## Major Issues

### M1 — `GeneralTab.tsx`: English section separators, props JSDoc, and handler JSDoc

**File:** [src/pages/Projects/tabs/GeneralTab.tsx](../../src/pages/Projects/tabs/GeneralTab.tsx)

`GeneralTab.tsx` already has a correct Spanish file-level header (inherited from Feature 3), but all internal documentation is still in English. Since this file was modified in Feature 5 (three IPC calls replaced), Spanish documentation is now mandatory for the entire file.

**English section separators (all must be translated):**

| Current | Required |
|---------|----------|
| `// ─── Constants ───` | `// ─── Constantes ───` |
| `// ─── Props ───` | `// ─── Props ───` *(identifier, keep as-is)* |
| `// ─── Helpers ───` | `// ─── Utilidades ───` |
| `// ─── Component ───` | `// ─── Componente ───` |
| `// ── Edit form state ───` | `// ── Estado del formulario de edición ───` |
| `// ── Archive confirmation state ───` | `// ── Estado de confirmación de archivado ───` |
| `// ── Metrics state ───` | `// ── Estado de métricas ───` |
| `// ── Handlers ───` | `// ── Manejadores de eventos ───` |
| `// ── Edit mode ───` | `// ── Modo edición ───` |
| `// ── View mode ───` | `// ── Modo lectura ───` |

**English JSDoc in `GeneralTabProps` interface (lines 43–45):**
```ts
/** Current project data. */
project: Project
/** Called when the project is updated or archived so the parent can refresh. */
onProjectUpdate: (updated: Project) => void
```
**Required:**
```ts
/** Datos actuales del proyecto. */
project: Project
/** Se invoca cuando el proyecto es actualizado o archivado para que el padre recargue. */
onProjectUpdate: (updated: Project) => void
```

**English component JSDoc (line 62):**
```ts
/**
 * GeneralTab — view/edit project metadata with inline archive confirmation.
 */
```
**Required:**
```ts
/**
 * GeneralTab — muestra y edita los metadatos del proyecto con confirmación de archivado inline.
 */
```

**English handler JSDoc (line 103):**
```ts
/** Opens edit mode and resets form to current project values. */
```
**Required:**
```ts
/** Activa el modo edición y reinicia el formulario con los valores actuales del proyecto. */
```

**English inline comment in `useEffect` (metrics effect):**
```ts
.catch(() => { /* metrics are non-critical; ignore errors */ })
```
**Required:**
```ts
.catch(() => { /* las métricas no son críticas; se ignoran los errores */ })
```

---

### M2 — `ProjectDetailPage.tsx`: English section separators and handler JSDoc

**File:** [src/pages/Projects/ProjectDetailPage.tsx](../../src/pages/Projects/ProjectDetailPage.tsx)

All internal section separators and one handler JSDoc remain in English.

**Section separators to translate:**

| Current | Required |
|---------|----------|
| `// ─── Tab IDs ───` | `// ─── IDs de pestañas ───` |
| `// ─── Component ───` | `// ─── Componente ───` |
| `// ── Data fetching ───` | `// ── Carga de datos ───` |
| `// ── Handlers ───` | `// ── Manejadores de eventos ───` |
| `// ── Loading state ───` | `// ── Estado de carga ───` |
| `// ── 404 state ───` | `// ── Estado 404 ───` |
| `// ── Tab definitions ───` | `// ── Definición de pestañas ───` |
| `// ── Full detail view ───` | `// ── Vista de detalle completa ───` |

**English handler JSDoc (line 88):**
```ts
/** Updates local project state after a successful edit or archive. */
const handleProjectUpdate = (updated: Project): void => {
```
**Required:**
```ts
/** Actualiza el estado local del proyecto tras una edición o archivado exitoso. */
const handleProjectUpdate = (updated: Project): void => {
```

---

### M3 — `ProjectsPage.tsx`: English section separators

**File:** [src/pages/Projects/ProjectsPage.tsx](../../src/pages/Projects/ProjectsPage.tsx)

All section separator comments remain in English.

**Section separators to translate:**

| Current | Required |
|---------|----------|
| `// ─── Types ───` | `// ─── Tipos ───` |
| `// ─── Project List Item (compact row for list view) ───` | `// ─── Ítem de lista de proyectos (fila compacta) ───` |
| `// ─── Import from GitHub Modal ───` | `// ─── Modal de importación desde GitHub ───` |
| `// ─── Page Tab ───` | `// ─── Pestaña de página ───` |
| `// ─── GitHub Projects Section ───` | `// ─── Sección de GitHub Projects ───` |
| `// ─── Create Modal ───` | `// ─── Modal de creación ───` |
| `// ─── Page ───` | `// ─── Página ───` |
| `// ─── Filtered list ───` | `// ─── Lista filtrada ───` |

---

### M4 — `NewSessionModal.tsx`: English inline comments

**File:** [src/pages/Session/NewSessionModal.tsx](../../src/pages/Session/NewSessionModal.tsx)

Several inline comments remain in English after the feature modification.

**Comments to translate:**

| Current | Required |
|---------|----------|
| `// Custom title for sessions without a linked issue (step 1)` | `// Título personalizado para sesiones sin issue vinculado (paso 1)` |
| `// Load repos on mount` | `// Carga los repositorios al montar el componente` |
| `// Load projects on mount for the optional project selector` | `// Carga los proyectos al montar, para el selector opcional de proyecto` |
| `// Clicking a repo immediately advances to the issue step` | `// Al seleccionar un repo se avanza directamente al paso de issues` |
| `// Non-critical — project association is optional` | `// No es crítico — la asociación a un proyecto es opcional` |

---

## What Is Done Well

### ✅ `projects.service.ts` — Correct implementation and Spanish documentation

The service file is well-structured: correct Spanish file header (plain-text format, no `@file`/`@description` tags), Spanish JSDoc on every exported function with proper `@param` and `@returns` tags, and type signatures that match `ipc.bridge.ts` exactly. The discovery that IDs are `string` (not `number` as stated in the original TASKS.md) was correctly applied.

### ✅ `projects.service.test.ts` — Correct header format (lesson from Feature 4 applied)

The test file uses plain-text header format without non-standard `@file`/`@description` tags — the exact issue that was C1 in Feature 4 (`auth.service.test.ts`). Section separators use the established Spanish pattern (`// ─── listProjects ───`), and all test descriptions are in Spanish.

### ✅ 16 tests covering all 7 service functions with success and error paths

Every exported function has at least one success test and one error-path test. `getProjectById` and `updateProject` additionally cover the `null` return case (project not found). All test names are descriptive and in Spanish.

### ✅ `ProjectDetailPage.tsx` — `ipc.bridge` import fully eliminated

After replacing `ipc.getProjectById` with `projectsService.getProjectById`, the file has zero remaining `ipc.bridge` imports. This is the correct outcome per Task 5.3.

### ✅ `GeneralTab.tsx` — `ipc.bridge` import fully eliminated

After replacing `ipc.updateProject`, `ipc.archiveProject`, and `ipc.getProjectMetrics`, the file has zero remaining `ipc.bridge` imports. This is the correct outcome per Task 5.4.

### ✅ GitHub calls correctly deferred in `ProjectsPage.tsx` and `NewSessionModal.tsx`

`ProjectsPage.tsx` retains `ipc` only for: `getRepos`, `getGitHubProjects`, `createGitHubProject`, `closeGitHubProject`, `reopenGitHubProject`, `openExternal`. All are GitHub-domain calls scheduled for Feature 7.

`NewSessionModal.tsx` retains `ipc` only for: `getRepos`, `getIssues`. Both are GitHub-domain calls scheduled for Feature 7.

### ✅ Bonus: `listProjects` migrated in `NewSessionModal.tsx`

Task 5.2 noted that `ipc.listProjects` was also replaced in `NewSessionModal.tsx` as a bonus. This is correct and reduces the scope of a future feature.

---

## Issues by File

| File | Critical | Major | Minor |
|------|----------|-------|-------|
| `projects.service.ts` | — | — | — |
| `projects.service.test.ts` | — | — | — |
| `ProjectDetailPage.tsx` | C1 (English header) | M2 (English section separators + handler JSDoc) | — |
| `ProjectsPage.tsx` | C2 (English header) | M3 (English section separators) | — |
| `NewSessionModal.tsx` | C3 (English header) | M4 (English inline comments) | — |
| `GeneralTab.tsx` | — | M1 (English sections, props JSDoc, handler JSDoc, inline comment) | — |

---

## Required Fixes Before Passing

1. **C1** — Translate `ProjectDetailPage.tsx` file header to Spanish; remove `@file`/`@description` tags.
2. **C2** — Translate `ProjectsPage.tsx` file header to Spanish; remove `@file`/`@description` tags.
3. **C3** — Translate `NewSessionModal.tsx` file header to Spanish; remove `@file`/`@description` tags.
4. **M1** — Translate all section separators, props JSDoc, component JSDoc, handler JSDoc, and inline comment in `GeneralTab.tsx` to Spanish.
5. **M2** — Translate all section separators and handler JSDoc in `ProjectDetailPage.tsx` to Spanish.
6. **M3** — Translate all section separators in `ProjectsPage.tsx` to Spanish.
7. **M4** — Translate all inline comments in `NewSessionModal.tsx` to Spanish.

---

## Test Results

```
npx vitest run
```

```
 ✓ src/store/__tests__/auth.store.test.ts (6 tests)
 ✓ electron/db/__tests__/metrics.test.ts (13 tests)
 ✓ electron/ipc/__tests__/github.ipc.test.ts (2 tests)
 ✓ src/components/validation/__tests__/validation.test.tsx (21 tests)
 ✓ electron/ipc/__tests__/ipc.test.ts (12 tests)
 ✓ electron/db/__tests__/templates.test.ts (19 tests)
 ✓ src/utils/__tests__/time.utils.test.ts (29 tests)
 ✓ electron/db/__tests__/queries.test.ts (75 tests)
 ✓ src/services/__tests__/projects.service.test.ts (16 tests)
 ✓ src/services/__tests__/auth.service.test.ts (17 tests)
 ✓ src/services/__tests__/validation-import.test.ts (24 tests)
 ✓ electron/ipc/__tests__/ipc.utils.test.ts (6 tests)
 ✓ src/components/ui/__tests__/IconPicker.test.ts (6 tests)
 ✓ src/components/ui/__tests__/ColorPalette.test.ts (6 tests)
 ✓ src/pages/Projects/__tests__/ProjectDetailPage.test.ts (14 tests)

 Test Files  15 passed (15)
      Tests  266 passed (266)
   Duration  1.41s
```

**All 266 tests pass.** Feature 5 added 16 new tests (`projects.service.test.ts`) on top of the previous baseline of 250. No regressions introduced by the import swaps in any of the four modified UI files.
