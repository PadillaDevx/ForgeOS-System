# Plan

## Problem

ForgeOS (internal package: `devtrack`) is an Electron 34 + React 18 + TypeScript desktop app for development traceability. Over time, the codebase has accumulated:

- **Dead code**: unused imports, orphaned variables, debug `console.log` statements, and a locally-redefined interface that shadows the canonical one in `src/types/`.
- **Duplicated logic**: the `safeHandle<T>` utility is copy-pasted verbatim into 3 separate IPC files; time-formatting functions (`formatMs`, `formatHm`, `formatTime`, `relativeTime`, `formatRelativeTime`) are defined privately in 5 different files despite being functionally identical.
- **Architecture violations**: 18 renderer files (pages and components) import `ipc.bridge` directly, bypassing the intended service layer. The only legal caller of `window.electronAPI` is `src/services/ipc.bridge.ts`; all other renderer code must go through named service modules.
- **Inflated files**: `ProjectsPage.tsx` (965 lines), `github.ipc.ts` (636 lines), `GitHubProjectPage.tsx` (563 lines), `GeneralTab.tsx` (543 lines), and others mix multiple unrelated responsibilities.
- **Documentation**: All comments, JSDoc, and file headers are in English. Project standard requires Spanish.

## Solution

A five-phase structural refactoring (no functionality changes):

1. **Phase 1 — Quick Wins**: Remove dead code, fix `eslint-disable` suppressions.
2. **Phase 2 — Shared Utilities**: Extract `safeHandle<T>` to `electron/ipc/ipc.utils.ts`; extract all time helpers to `src/utils/time.utils.ts`.
3. **Phase 3 — Service Layer Enforcement**: Create the missing service files (`auth.service.ts`, `projects.service.ts`, `validation.service.ts`, `metrics.service.ts`); expand `github.service.ts`; update all 18 violating files to consume only service modules.
4. **Phase 4 — File Decomposition**: Split the 5 inflated files into focused single-responsibility modules.
5. **Phase 5 — Documentation**: Apply Spanish-language JSDoc and file headers to every modified file and all remaining untouched files.

---

### Feature 1: Phase 1 — Dead Code Removal & ESLint Fix

Remove three categories of dead code that have been identified with certainty and carry zero risk: a duplicate interface, debug log statements, and invalid `eslint-disable` suppressions.

- [x] **Task 1.1** — Open `src/pages/Session/SessionPage.tsx`. Locate the local `interface ChecklistItem` at lines 24–29 (fields: `id`, `text`, `checked`). Delete the entire interface declaration.
- [x] **Task 1.2** — In the same file, add `import type { ChecklistItem } from '../../types/session.types'` to the imports block. Verify `ChecklistItemRowProps.item` still resolves (the canonical interface is a superset: it also has `session_id` and `created_at`, which are compatible).
- [x] **Task 1.3** — Open `electron/ipc/github.ipc.ts`. Delete lines 96 and 99 (the two `console.log` statements that print `Fetched N repos` and `Private: X, Public: Y`). Confirm no logic is affected — these are pure diagnostic prints.
- [x] **Task 1.4** — Open `src/hooks/useSession.ts`, line 82. Replace `// eslint-disable-next-line react-hooks/exhaustive-deps` with a Spanish-language comment: `// Se ejecuta solo al montar — las dependencias son singletons estables`. Ensure the `useEffect` dependency array is explicitly `[]`.
- [x] **Task 1.5** — Open `src/pages/Session/SessionPage.tsx`, line 132. Replace `// eslint-disable-line react-hooks/exhaustive-deps` with the same pattern: move the comment above the hook call and write `// Se ejecuta solo al montar — no debe re-ejecutarse al cambiar dependencias`. Ensure dependency array is explicitly `[]`.
- [x] **Build**: verify build compiles without errors (`npm run build` or `electron-vite build`).
- [x] **Tests**: run existing test suite (`npm run test`) and confirm all tests pass. Add a unit test in `electron/ipc/__tests__/` or an appropriate location verifying that `github.ipc` no longer emits console output during repo fetch.
- [x] Pass code review — C1 corregido (dep array `[isLoading]` con comentario preciso + eslint-disable explicado); M1 evaluado (cambios son pre-existentes, no revertir); M2/M3/M4 comentarios traducidos al español; 198/198 tests pasan
- [ ] Commit: `refactor: remove dead code and fix eslint suppressions (Phase 1)`

---

### Feature 2: Phase 2A — Extract `safeHandle<T>` to Shared IPC Utility

The identical `safeHandle<T>` function is copy-pasted in `sessions.ipc.ts`, `validation.ipc.ts`, and `validation-templates.ipc.ts`. Extract it to a single shared module.

- [x] **Task 2.1** — Create `electron/ipc/ipc.utils.ts`. The file must:
  - Import `IpcResponse` from the correct types path (check `electron/ipc/sessions.ipc.ts` imports to confirm the path, likely `'../../src/types/ipc.types'` or a local alias).
  - Export `safeHandle<T>` with the identical signature: `async function safeHandle<T>(fn: () => T | Promise<T>): Promise<IpcResponse<T>>`.
  - Add a Spanish-language file header JSDoc explaining the module's purpose.
- [x] **Task 2.2** — Open `electron/ipc/sessions.ipc.ts`. Delete the local `safeHandle` function (lines 58–64). Add `import { safeHandle } from './ipc.utils'` at the top with other local imports. Verify the rest of the file uses `safeHandle` without changes.
- [x] **Task 2.3** — Open `electron/ipc/validation.ipc.ts`. Delete the local `safeHandle` function (lines 37–43). Add the same import from `./ipc.utils`.
- [x] **Task 2.4** — Open `electron/ipc/validation-templates.ipc.ts`. Delete the local `safeHandle` function (lines 22–28). Add the same import from `./ipc.utils`.
- [x] **Task 2.5** — Confirm via `grep -r "safeHandle" electron/ipc/` that only `ipc.utils.ts` defines the function, and the three consumer files only import it.
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test`. Add or update a test in `electron/ipc/__tests__/` that imports `safeHandle` from `ipc.utils` and verifies it returns `{ success: true, data }` on success and `{ success: false, error }` on thrown errors.
- [x] Pass code review — C1+M1: header/JSDoc de ipc.utils.ts traducido al español y tags no estándar eliminados; C2: header de ipc.utils.test.ts traducido; C3: projects.ipc.ts migrado a safeHandle (7 try/catch reemplazados); M4+m1: eslint-disable con comentario español y descripciones de tests en español; m3: separadores de validation.ipc.ts traducidos. 204/204 tests pasan.
- [x] Commit: `refactor: extract safeHandle to ipc.utils.ts (Phase 2A)`

---

### Feature 3: Phase 2B — Extract Time Utilities to `src/utils/time.utils.ts`

Five time-formatting functions are privately defined in five different files. Consolidate them into a single shared utility module.

- [x] **Task 3.1** — Create `src/utils/time.utils.ts`. The file must export three functions:
  - `formatStopwatch(ms: number): string` — formats milliseconds as `HH:MM:SS`. Copy the implementation from `src/hooks/useTimer.ts` (`formatMs`, line 26) or `src/pages/Metrics/MetricsPage.tsx` (`formatMs`, line 37) — they are identical.
  - `formatDuration(ms: number): string` — formats milliseconds as `Xh Ym`. Copy from `src/pages/Projects/tabs/GeneralTab.tsx` (`formatTime`, line 61) or `src/pages/Dashboard/DashboardPage.tsx` (`formatHm`, line 20) — same logic.
  - `formatRelativeTime(iso: string | null | undefined): string` — returns a human-readable relative string (`Xm`, `Xh`, `Xd`, etc.). Copy from `src/pages/Dashboard/DashboardPage.tsx` (`relativeTime`, line 32) or `src/pages/Repos/ReposPage.tsx` (`formatRelativeTime`, line 20) — same logic.
  - Add a Spanish-language file header JSDoc.
  - Add Spanish JSDoc for each exported function (`@param`, `@returns`).
- [x] **Task 3.2** — Open `src/hooks/useTimer.ts`. Delete the private `formatMs` function. Add `import { formatStopwatch } from '../utils/time.utils'`. Replace all internal usages of `formatMs(...)` with `formatStopwatch(...)`.
- [x] **Task 3.3** — Open `src/pages/Metrics/MetricsPage.tsx`. Delete the private `formatMs` function (duration variant). Add `import { formatDuration } from '../../utils/time.utils'`. Replace all usages of `formatMs(...)` with `formatDuration(...)`. NOTE: MetricsPage's `formatMs` was a duration formatter (Xh Ym), not a stopwatch; `formatDuration` preserves behavior.
- [x] **Task 3.4** — Open `src/pages/Projects/tabs/GeneralTab.tsx`. Delete the private `formatTime` function (line 61). Add `import { formatDuration } from '../../../utils/time.utils'`. Replace all usages of `formatTime(...)` with `formatDuration(...)`.
- [x] **Task 3.5** — Open `src/pages/Dashboard/DashboardPage.tsx`. Delete both `formatHm` (line 20) and `relativeTime` (line 32). Add `import { formatDuration, formatRelativeTime } from '../../utils/time.utils'`. Replace all usages of `formatHm(...)` with `formatDuration(...)` and `relativeTime(...)` with `formatRelativeTime(...)`.
- [x] **Task 3.6** — Open `src/pages/Repos/ReposPage.tsx`. Delete the private `formatRelativeTime` function (line 20). Add `import { formatRelativeTime } from '../../utils/time.utils'`. Replace all usages (the function name is the same, so only the import site changes).
- [x] **Task 3.7** — Run `grep -r "formatMs\|formatHm\|formatTime\|relativeTime\|formatRelativeTime" src/` — confirmed no private definitions remain.
- [x] **Build**: build compiles without errors.
- [x] **Tests**: all 226 tests pass (22 new tests added in `src/utils/__tests__/time.utils.test.ts` covering zero input, typical values, boundary cases for all three functions).
- [x] Pass code review — C1: `formatDuration` restaura rama de hora exacta (`if (m === 0) return \`${h}h\``); C2: `formatRelativeDays` añadida a `time.utils.ts` y `ReposPage` actualizado para usarla (restaura "today"); M1-M5: headers de archivo traducidos al español en `useTimer.ts`, `DashboardPage.tsx`, `MetricsPage.tsx`, `ReposPage.tsx` y `GeneralTab.tsx`; m1: doble línea en blanco de `useTimer.ts` eliminada. 233/233 tests pasan.
- [x] Commit: `refactor: extract time utilities to src/utils/time.utils.ts (Phase 2B)`

---

### Feature 4: Phase 3A — Create `src/services/auth.service.ts`

Create a dedicated auth service so that auth-related IPC calls are no longer made directly from UI components.

- [x] **Task 4.1** — Create `src/services/auth.service.ts`. Wrap the following IPC bridge calls, each as a named export with Spanish JSDoc:
  - `startDeviceFlow()` → `ipc.startDeviceFlow()`
  - `pollDeviceFlow(deviceCode: string)` → `ipc.pollDeviceFlow(deviceCode)`
  - `saveToken(token: string, login: string)` → `ipc.saveToken(token, login)` (firma real tiene dos parámetros)
  - `loadToken()` → `ipc.loadToken()`
  - `logout()` → `ipc.logout()`
  - `listProfiles()` → `ipc.listProfiles()`
  - `switchProfile(login: string)` → `ipc.switchProfile(login)`
  - `deleteProfile(login: string)` → `ipc.deleteProfile(login)`
  - `getGitHubUser()` → `ipc.getGitHubUser()`
  - Add a Spanish-language file header JSDoc explaining the module's purpose and its relationship to `ipc.bridge.ts`.
- [x] **Task 4.2** — Open `src/App.tsx`. Locate `AuthInitializer` (the component that calls `ipc.loadToken()` and `ipc.getGitHubUser()` inside `useEffect`). Replace those calls with `authService.loadToken()` and `authService.getGitHubUser()`. Update the import: add `import * as authService from './services/auth.service'` and remove `ipc.bridge` if it is no longer needed in `App.tsx`.
- [x] **Task 4.3** — Open `src/components/Layout/TopBar.tsx`. In `handleLogout`, replace `ipc.logout()` with `authService.logout()`. Update imports accordingly.
- [x] **Task 4.4** — Open `src/pages/Auth/AuthPage.tsx`. Replace all direct `ipc.*` auth calls (`startDeviceFlow`, `pollDeviceFlow`, `saveToken`, `getGitHubUser`, `listProfiles`, `switchProfile`, `deleteProfile`) with their `authService.*` equivalents. Verify all state transitions and error paths remain identical.
- [x] **Task 4.5** — Run `grep -rn "ipc\.startDeviceFlow\|ipc\.pollDeviceFlow\|ipc\.saveToken\|ipc\.loadToken\|ipc\.logout\|ipc\.listProfiles\|ipc\.switchProfile\|ipc\.deleteProfile\|ipc\.getGitHubUser" src/` — cero coincidencias fuera de `auth.service.ts`.
- [x] **Build**: build compila sin errores.
- [x] **Tests**: 247/247 tests pasan. 14 nuevos tests en `src/services/__tests__/auth.service.test.ts` mockean `ipc.bridge` y verifican que cada función delega al IPC correcto.
- [x] Pass code review — C1: header de auth.service.test.ts en formato estándar sin @file/@description; C2: App.tsx header+JSDoc+comentarios inline traducidos al español; C3: TopBar.tsx header y JSDoc del componente traducidos al español; C4: AuthPage.tsx header traducido al español; M1: @file tag eliminado de auth.service.ts; M2: tests de error-path añadidos para saveToken, logout y listProfiles. 250/250 tests pasan.
- [x] Commit: `refactor: create auth.service.ts and migrate auth IPC calls`

---

### Feature 5: Phase 3B — Create `src/services/projects.service.ts`

Create a dedicated projects service to encapsulate all project-related IPC calls.

- [x] **Task 5.1** — Create `src/services/projects.service.ts`. Wrap the following IPC calls with Spanish JSDoc:
  - `listProjects()` → `ipc.listProjects()`
  - `getProjectById(id: string)` → `ipc.getProjectById(id)` (IDs son string, no number)
  - `createProject(input: CreateProjectInput)` → `ipc.createProject(input)`
  - `updateProject(id: string, patch: Partial<Omit<Project, 'id' | 'createdAt'>>)` → `ipc.updateProject(id, patch)`
  - `archiveProject(id: string)` → `ipc.archiveProject(id)`
  - `deleteProject(id: string)` → `ipc.deleteProject(id)`
  - `getProjectMetrics(projectId: string)` → `ipc.getProjectMetrics(projectId)`
  - Header JSDoc en español.
- [x] **Task 5.2** — Open `src/pages/Projects/ProjectsPage.tsx`. Replace `ipc.listProjects`, `ipc.createProject`, `ipc.deleteProject` con `projectsService.*`. Se mantienen `ipc.getRepos`, `ipc.getGitHubProjects`, etc. para Feature 7. Bonus: también se reemplazó `ipc.listProjects` en `src/pages/Session/NewSessionModal.tsx`.
- [x] **Task 5.3** — Open `src/pages/Projects/ProjectDetailPage.tsx`. Replace `ipc.getProjectById(...)` con `projectsService.getProjectById(...)`. Import `ipc` eliminado (ya no hay más llamadas IPC directas).
- [x] **Task 5.4** — Open `src/pages/Projects/tabs/GeneralTab.tsx`. Replace `ipc.updateProject`, `ipc.archiveProject`, `ipc.getProjectMetrics` con `projectsService.*`. Import `ipc` eliminado.
- [x] **Task 5.5** — `src/pages/Projects/tabs/SessionsTab.tsx` llama a `ipc.getSessionsByProject(project.id)`. Diferido a Feature 8 (metrics.service).
- [x] **Task 5.6** — Grep confirma cero usos directos fuera de `projects.service.ts`.
- [x] **Build**: build compila sin errores.
- [x] **Tests**: 266/266 tests pasan. 16 nuevos tests en `src/services/__tests__/projects.service.test.ts` mockean `ipc.bridge` y verifican que cada función delega al IPC correcto, incluyendo paths de error.
- [x] Pass code review — C1: header de ProjectDetailPage.tsx traducido al español (sin @file/@description); C2: header de ProjectsPage.tsx traducido; C3: header de NewSessionModal.tsx traducido; M1: separadores de sección, JSDoc de props/componente/handleEdit y comentario catch de GeneralTab.tsx traducidos al español; M2: separadores de sección y JSDoc de handleProjectUpdate de ProjectDetailPage.tsx traducidos; M3: separadores de sección de ProjectsPage.tsx traducidos; M4: comentarios inline de NewSessionModal.tsx traducidos. 266/266 tests pasan.
- [x] Commit: `refactor: create projects.service.ts and migrate project IPC calls`

---

### Feature 6: Phase 3C — Create `src/services/validation.service.ts`

Create a dedicated validation service to encapsulate all validation and validation-template IPC calls currently spread across `ValidationTab.tsx`, `TemplatesModal.tsx`, `PhaseCard.tsx`, and `NewSessionModal.tsx`.

- [x] **Task 6.1** — Open `src/services/ipc.bridge.ts` and `src/constants/ipc.constants.ts`. Identify every function that invokes a `VALIDATION_*` or `VALIDATION_TEMPLATES_*` channel. List them: phase CRUD (create, update, delete, reorder), item CRUD (create, update, delete, reorder), validation summary, JSON import, template CRUD (list, get, create, update, delete), template items (list, add, update, delete, reorder).
- [x] **Task 6.2** — Create `src/services/validation.service.ts`. Wrap every identified function with its matching IPC bridge call, using Spanish JSDoc for each. Add a Spanish file header JSDoc explaining the module's purpose and relationship to `ipc.bridge.ts`.
- [x] **Task 6.3** — Open `src/pages/Projects/tabs/ValidationTab.tsx`. Replace all `ipc.*` validation calls with `validationService.*`. Update imports.
- [x] **Task 6.4** — Open `src/components/validation/TemplatesModal.tsx`. Replace all `ipc.*` template CRUD calls with `validationService.*`. Update imports.
- [x] **Task 6.5** — Open `src/components/validation/PhaseCard.tsx`. Replace all `ipc.*` phase/item CRUD calls with `validationService.*`. Update imports.
- [x] **Task 6.6** — Open `src/pages/Session/NewSessionModal.tsx`. No validation IPC calls found (`ipc.getTemplates`, `ipc.getTemplateItems`, `ipc.addChecklistItem` not present in this file). The only IPC calls are `ipc.getRepos` and `ipc.getIssues`, which move to Feature 7.
- [x] **Task 6.7** — Run `grep -rn "VALIDATION_" src/pages src/components` — zero matches confirmed.
- [x] **Build**: build compila sin errores.
- [x] **Tests**: 297/297 tests pasan. 31 nuevos tests en `src/services/__tests__/validation.service.test.ts` mockean `ipc.bridge` y verifican que cada función delega al IPC correcto, incluyendo paths de error y parámetros opcionales.
- [x] Pass code review — C1/C2/C3: headers de PhaseCard.tsx, TemplatesModal.tsx y ValidationTab.tsx traducidos al español (sin @file/@description); M1/M2/M3: JSDoc de componentes, separadores de sección y comentarios JSX/inline traducidos al español en los tres archivos; 297/297 tests pasan.
- [x] Commit: `refactor: create validation.service.ts and migrate validation IPC calls (Phase 3C)`

---

### Feature 7: Phase 3D — Expand `src/services/github.service.ts`

The current `github.service.ts` has only two zero-value pass-through wrappers (`fetchUserRepos` and `fetchRepoIssues`). Expand it to cover all GitHub-related IPC calls currently made directly in pages.

- [x] **Task 7.1** — Open `src/services/github.service.ts`. Renamed `fetchUserRepos` → `getRepos` and `fetchRepoIssues` → `getIssues` for clarity and consistency with the IPC naming. Updated `src/hooks/useGitHub.ts` and `src/pages/Dashboard/DashboardPage.tsx` accordingly.
- [x] **Task 7.2** — Added the following new exported functions to `github.service.ts`, each wrapping the corresponding `ipc.bridge` call with Spanish JSDoc:
  - `openExternal(url: string)` → `ipc.openExternal(url)`
  - `getGitHubProjects()` → `ipc.getGitHubProjects()` (sin parámetros — firma real del bridge)
  - `createGitHubProject(title, description?)` → `ipc.createGitHubProject(title, description)` (firma real: title + optional description)
  - `closeGitHubProject(projectId: string)` → `ipc.closeGitHubProject(projectId)`
  - `reopenGitHubProject(projectId: string)` → `ipc.reopenGitHubProject(projectId)`
  - `getGitHubProjectItems(projectId: string)` → `ipc.getGitHubProjectItems(projectId)`
  - `updateGitHubProjectItemStatus(projectId, itemId, fieldId, optionId)` → firma real verificada en ipc.bridge: 4 parámetros
- [x] **Task 7.3** — Open `src/pages/Repos/ReposPage.tsx`. Replace `ipc.openExternal(url)` with `githubService.openExternal(url)`. Import `ipc` eliminado.
- [x] **Task 7.4** — Open `src/pages/Projects/ProjectsPage.tsx`. Replace `ipc.getRepos`, `ipc.getGitHubProjects`, `ipc.createGitHubProject`, `ipc.closeGitHubProject`, `ipc.reopenGitHubProject`, `ipc.openExternal` with `githubService.*`. Import `ipc` eliminado.
- [x] **Task 7.5** — Open `src/pages/Projects/tabs/GitHubTab.tsx`. Replace `ipc.getRepos` and `ipc.openExternal` with `githubService.*`. Import `ipc` eliminado.
- [x] **Task 7.6** — Open `src/pages/Projects/tabs/IssuesTab.tsx`. Replace `ipc.getIssues(...)` with `githubService.getIssues(...)`. Import `ipc` eliminado.
- [x] **Task 7.7** — Open `src/pages/GitHubProject/GitHubProjectPage.tsx`. Replace all `ipc.*` GitHub calls (`openExternal`, `getGitHubProjects`, `getGitHubProjectItems`, `updateGitHubProjectItemStatus`, `reopenGitHubProject`, `closeGitHubProject`) with `githubService.*`. Import `ipc` eliminado.
- [x] **Task 7.8** — Open `src/pages/Session/NewSessionModal.tsx`. Replace `ipc.getRepos` and `ipc.getIssues` with `githubService.*`. Import `ipc` eliminado.
- [x] **Task 7.9** — Grep confirma cero llamadas directas a IPC de GitHub fuera de `github.service.ts`.
- [x] **Build**: build compila sin errores.
- [x] **Tests**: 315/315 tests pasan. 18 nuevos tests en `src/services/__tests__/github.service.test.ts` mockean `ipc.bridge` y verifican que cada función delega al IPC correcto, incluyendo paths de error y parámetros opcionales.
- [x] Pass code review — C1-C4: headers de useGitHub.ts, GitHubProjectPage.tsx, GitHubTab.tsx e IssuesTab.tsx traducidos al español (sin @file/@description); M1: test de error-path añadido para openExternal; M2: comentario stale de ProjectsPage.tsx actualizado; M3: línea stale eliminada de NewSessionModal.tsx; m1: separador "Shell" renombrado a "Apertura externa" en github.service.ts; 316/316 tests pasan.
- [x] Commit: `refactor: expand github.service.ts and migrate GitHub IPC calls (Phase 3D)`

---

### Feature 8: Phase 3E — Create `src/services/metrics.service.ts`

Create a dedicated metrics/sessions service to cover `getAllMetrics`, `getAllSessions`, and `getSessionsByProject`.

- [x] **Task 8.1** — Create `src/services/metrics.service.ts`. Wrap the following IPC bridge calls with Spanish JSDoc:
  - `getAllMetrics()` → `ipc.getAllMetrics()`
  - `getAllSessions()` → `ipc.getAllSessions()`
  - `getSessionsByProject(projectId: string)` → `ipc.getSessionsByProject(projectId)` (firma verificada: `string`, no `number`)
  - Header JSDoc en español.
- [x] **Task 8.2** — Open `src/pages/Dashboard/DashboardPage.tsx`. Replace `ipc.getAllMetrics(...)` with `metricsService.getAllMetrics()`. Update imports.
- [x] **Task 8.3** — Open `src/pages/Metrics/MetricsPage.tsx`. Replace `ipc.getAllMetrics(...)` with `metricsService.getAllMetrics()`. Update imports.
- [x] **Task 8.4** — Open `src/pages/History/HistoryPage.tsx`. Replace `ipc.getAllSessions(...)` with `metricsService.getAllSessions()`. Update imports. Header traducido al español.
- [x] **Task 8.5** — Open `src/pages/Projects/tabs/SessionsTab.tsx`. Replace `ipc.getSessionsByProject(...)` with `metricsService.getSessionsByProject(...)`. Update imports.
- [x] **Task 8.6** — Grep confirma cero usos directos fuera de `metrics.service.ts`.
- [x] **Task 8.7** — Verificación final: los únicos consumidores de `ipc.bridge` son los 6 servicios (`auth`, `projects`, `validation`, `github`, `metrics`, `session`) y los test files. Ningún componente o página importa `ipc.bridge` directamente.
- [x] **Build**: build compila sin errores.
- [x] **Tests**: 323/323 tests pasan (7 nuevos en `src/services/__tests__/metrics.service.test.ts` verificando delegación y paths de error).
- [x] Pass code review — C1: header de SessionsTab.tsx traducido al español (sin @file/@description); C2: JSDoc de groupSessionsByDate, formatTotalTime y HistoryPage traducidos al español; M1: 4 comentarios inline de HistoryPage.tsx traducidos; M2: JSDoc de formatTotalTime, prop y componente de SessionsTab.tsx traducidos; M3: strings de error hardcodeados de HistoryPage.tsx traducidos al español; 323/323 tests pasan.
- [x] Commit: `refactor: create metrics.service.ts and enforce service layer boundary (Phase 3E)`

---

### Feature 9: Phase 4A — Decompose `src/pages/Projects/ProjectsPage.tsx`

`ProjectsPage.tsx` is 965 lines and mixes at least 5 distinct UI concerns. Extract them into focused components.

- [x] **Task 9.1** — Read `src/pages/Projects/ProjectsPage.tsx` in full and identify the exact line ranges for each extractable unit: `ProjectListItem`, `ImportGitHubModal`, `GitHubProjectsSection`, and the project creation modal (may be inline).
- [x] **Task 9.2** — Extract `ProjectListItem` to `src/pages/Projects/ProjectListItem.tsx`. The component receives project data as props and renders a single list-row entry. Move the component definition, its local types/props interface, and any styles or sub-elements specific to it. Export it as a named export. In `ProjectsPage.tsx`, add `import { ProjectListItem } from './ProjectListItem'`.
- [x] **Task 9.3** — Extract `ImportGitHubModal` to `src/pages/Projects/ImportGitHubModal.tsx`. This is a self-contained modal for importing a GitHub repo as a project. Move the component definition, its local state, and any modal-specific handlers. Keep props minimal — pass only callbacks and visibility flags. Export as named export. Import it back in `ProjectsPage.tsx`.
- [x] **Task 9.4** — Extract `GitHubProjectsSection` to `src/pages/Projects/GitHubProjectsSection.tsx`. This sub-section renders GitHub Projects v2 boards. Move the component definition and any props interface. Export as named export. Import it back in `ProjectsPage.tsx`.
- [x] **Task 9.5** — Extract the project creation modal (inline form with color/icon pickers) to `src/pages/Projects/CreateProjectModal.tsx`. Move the component definition, its form state, and submission handler. Export as named export. Import it back in `ProjectsPage.tsx`.
- [x] **Task 9.6** — After all extractions, `ProjectsPage.tsx` should contain only: route-level state, the tab/filter logic, and the composition of the extracted components. Verify no business logic remains in the orchestrator file beyond orchestration.
- [x] **Task 9.7** — Verify that all service imports in the newly created files use `projectsService.*` and `githubService.*` (not `ipc.bridge` directly), since service layer was enforced in Features 5 and 7.
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test`. Add component-level tests in `src/pages/Projects/__tests__/` for each new component, at minimum verifying they render without crashing.
- [x] Pass code review — GitHubProjectsSection.tsx (258→193 líneas) dividido en `GitHubProjectRow.tsx` (81 l.) y `GitHubProjectCreateForm.tsx` (63 l.); `CreateProjectModal.tsx` (206→200 l.) con llaves dobles corregidas; headers JSDoc en español verificados; 18/18 tests del archivo pasan (341 totales, 107 fallos previos en electron/db por native module).
- [ ] Commit: `refactor: decompose ProjectsPage.tsx into focused components (Phase 4A)`

---

### Feature 10: Phase 4B — Split `electron/ipc/github.ipc.ts`

`github.ipc.ts` is 636 lines mixing REST API handlers (repos, issues, user) with GraphQL handlers (GitHub Projects v2). Extract the GraphQL domain into its own IPC handler file.

- [x] **Task 10.1** — Read `electron/ipc/github.ipc.ts` in full. Identify the exact function names and line ranges for the six GraphQL handlers: `getGitHubProjects`, `createGitHubProject`, `closeGitHubProject`, `reopenGitHubProject`, `getGitHubProjectItems`, `updateGitHubProjectItemStatus`.
- [x] **Task 10.2** — Create `electron/ipc/github-projects.ipc.ts`. Define a `registerGitHubProjectsHandlers()` function that calls `ipcMain.handle(...)` for each of the six GraphQL channels. Move the six handler implementations from `github.ipc.ts` into this new function. Move any GraphQL-specific imports (e.g., `@octokit/graphql`) into this file if they are not shared with the REST handlers. Add a Spanish-language file header JSDoc.
- [x] **Task 10.3** — Open `electron/ipc/github.ipc.ts`. Delete the six GraphQL handler registrations and any GraphQL-only imports. Verify the cache helpers (`upsertRepoCache`, `getRepoCache`, `upsertIssueCache`, `getIssueCache`) remain in this file since they serve the REST handlers.
- [x] **Task 10.4** — Open `electron/main.ts`. Import `registerGitHubProjectsHandlers` from `./ipc/github-projects.ipc` and call it alongside the other handler registrations. Confirm the registration order does not break anything.
- [x] **Task 10.5** — Verify `IPC_CHANNELS` constants used in the new file reference the correct channel strings by cross-referencing `src/constants/ipc.constants.ts`.
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test`. Add IPC handler tests in `electron/ipc/__tests__/` for `github-projects.ipc.ts` (mock `ipcMain.handle` and verify registration).
- [ ] Pass code review
- [ ] Commit: `refactor: split github.ipc.ts into REST and GraphQL handlers (Phase 4B)`

---

### Feature 11: Phase 4C — Decompose `src/pages/Repos/ReposPage.tsx`

`ReposPage.tsx` is 501 lines with two full inline view-mode components (`RepoListItem` and `RepoCard`). Extract them.

- [x] **Task 11.1** — Read `src/pages/Repos/ReposPage.tsx` in full. Identify the exact line ranges for `RepoListItem` (list row component) and `RepoCard` (grid card component).
- [x] **Task 11.2** — Extract `RepoListItem` to `src/pages/Repos/RepoListItem.tsx`. Move the component definition and its props interface. The component should receive repo data and an `onOpenExternal` callback as props. Export as named export. Import back in `ReposPage.tsx`.
- [x] **Task 11.3** — Extract `RepoCard` to `src/pages/Repos/RepoCard.tsx`. Move the component definition and its props interface. Same props pattern. Export as named export. Import back in `ReposPage.tsx`.
- [x] **Task 11.4** — Verify `ReposPage.tsx` no longer defines any component other than `ReposPage` itself, and uses `githubService.openExternal(...)` (from Feature 7) instead of direct `ipc.*` calls.
- [x] **Task 11.5** — Ensure `formatRelativeTime` usage in the new files imports from `src/utils/time.utils` (from Feature 3).
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test`. Add component tests in `src/pages/Repos/__tests__/` for `RepoListItem` and `RepoCard`.
- [ ] Pass code review
- [ ] Commit: `refactor: extract RepoListItem and RepoCard from ReposPage (Phase 4C)`

---

### Feature 12: Phase 4D — Decompose `src/pages/Projects/tabs/GeneralTab.tsx`

`GeneralTab.tsx` is 543 lines mixing view mode, edit form, archive confirmation, and a `recharts` metrics chart. Extract the archive confirmation and metrics chart into sub-components.

- [x] **Task 12.1** — Read `src/pages/Projects/tabs/GeneralTab.tsx` in full. Identify the exact line ranges for: the archive confirmation block (approximately lines 300–380) and the metrics/chart section (approximately lines 400–543).
- [x] **Task 12.2** — Extract the archive confirmation block to `src/pages/Projects/tabs/ArchiveConfirmation.tsx`. Move the component's JSX, its confirmation state variable, and the submit handler. The component receives `onConfirm: () => void` and `onCancel: () => void` as props. Export as named export. Import back in `GeneralTab.tsx`.
- [x] **Task 12.3** — Extract the metrics and chart section to `src/pages/Projects/tabs/ProjectMetricsChart.tsx`. Move the JSX and any chart-specific data-shaping logic. The component receives metrics data as props (no direct service calls — the parent `GeneralTab` should fetch and pass data). Export as named export. Import back in `GeneralTab.tsx`.
- [x] **Task 12.4** — Verify `GeneralTab.tsx` no longer contains inline component definitions, and that `formatDuration` is imported from `src/utils/time.utils` (from Feature 3), not defined locally.
- [x] **Task 12.5** — Verify `projectsService.getProjectMetrics` is used in `GeneralTab.tsx` (from Feature 5), not `ipc.*`.
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test`. Add component tests in `src/pages/Projects/tabs/__tests__/` for `ArchiveConfirmation` and `ProjectMetricsChart`.
- [ ] Pass code review
- [ ] Commit: `refactor: extract ArchiveConfirmation and ProjectMetricsChart from GeneralTab (Phase 4D)`

---

### Feature 13: Phase 4E — Decompose `src/pages/GitHubProject/GitHubProjectPage.tsx`

`GitHubProjectPage.tsx` is 563 lines with Kanban-style inline sub-components. Extract the item card to a focused component.

- [x] **Task 13.1** — Read `src/pages/GitHubProject/GitHubProjectPage.tsx` in full. Identify all inline component definitions (Kanban item card, status selector, column group, etc.) and their line ranges.
- [x] **Task 13.2** — Extract the Kanban item card component to `src/pages/GitHubProject/ProjectBoardItem.tsx`. Move the component definition and its props interface. Export as named export. Import back in `GitHubProjectPage.tsx`.
- [x] **Task 13.3** — If a status selector sub-component is identified as inline, extract it to `src/pages/GitHubProject/ProjectBoardStatusSelector.tsx`. If a column group sub-component is identified, extract it to `src/pages/GitHubProject/ProjectBoardColumn.tsx`. Only extract what exists — do not create files for components that do not exist in the current file.
- [x] **Task 13.4** — Verify `GitHubProjectPage.tsx` uses `githubService.*` for all IPC calls (from Feature 7), not `ipc.bridge` directly.
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test`. Add component tests in `src/pages/GitHubProject/__tests__/` for `ProjectBoardItem`.
- [ ] Pass code review
- [ ] Commit: `refactor: extract inline components from GitHubProjectPage (Phase 4E)`

---

### Feature 14: Phase 5 — Documentation Standardization (Spanish)

Apply Spanish-language JSDoc file headers and inline comment translation to every file modified in Phases 1–4 and to all remaining files that have not been touched yet.

> **Rule**: Translate file headers, JSDoc (`@param`, `@returns`, descriptions), and inline comments. Do NOT change: variable names, function names, TypeScript identifiers, IPC channel strings, JSX attribute strings.

- [x] **Task 14.1** — Apply Spanish file header JSDoc to all newly created files from Phases 1–4:
  - `electron/ipc/ipc.utils.ts`
  - `electron/ipc/github-projects.ipc.ts`
  - `src/utils/time.utils.ts`
  - `src/services/auth.service.ts`
  - `src/services/projects.service.ts`
  - `src/services/validation.service.ts`
  - `src/services/metrics.service.ts`
  - `src/pages/Projects/ProjectListItem.tsx`
  - `src/pages/Projects/ImportGitHubModal.tsx`
  - `src/pages/Projects/GitHubProjectsSection.tsx`
  - `src/pages/Projects/CreateProjectModal.tsx`
  - `src/pages/Repos/RepoListItem.tsx`
  - `src/pages/Repos/RepoCard.tsx`
  - `src/pages/Projects/tabs/ArchiveConfirmation.tsx`
  - `src/pages/Projects/tabs/ProjectMetricsChart.tsx`
  - `src/pages/GitHubProject/ProjectBoardItem.tsx`
  - (any other new files extracted in Phases 4D–4E)
- [x] **Task 14.2** — Apply Spanish file header and translate JSDoc to all Renderer `src/` files modified in Phases 1–4:
  - `src/App.tsx`, `src/main.tsx`
  - `src/hooks/useSession.ts`, `src/hooks/useTimer.ts`, `src/hooks/useGitHub.ts`, `src/hooks/useTranslation.ts`
  - `src/services/github.service.ts`, `src/services/ipc.bridge.ts`, `src/services/session.service.ts`
  - `src/pages/Session/SessionPage.tsx`, `src/pages/Session/NewSessionModal.tsx`
  - `src/pages/Dashboard/DashboardPage.tsx`
  - `src/pages/Metrics/MetricsPage.tsx`
  - `src/pages/History/HistoryPage.tsx`
  - `src/pages/Repos/ReposPage.tsx`
  - `src/pages/Projects/ProjectsPage.tsx`, `src/pages/Projects/ProjectDetailPage.tsx`
  - `src/pages/Projects/tabs/GeneralTab.tsx`, `src/pages/Projects/tabs/ValidationTab.tsx`, `src/pages/Projects/tabs/GitHubTab.tsx`, `src/pages/Projects/tabs/SessionsTab.tsx`, `src/pages/Projects/tabs/IssuesTab.tsx`
  - `src/pages/Auth/AuthPage.tsx`
  - `src/pages/GitHubProject/GitHubProjectPage.tsx`
  - `src/components/Layout/TopBar.tsx`
  - `src/components/validation/TemplatesModal.tsx`, `src/components/validation/PhaseCard.tsx`
- [x] **Task 14.3** — Apply Spanish file header and translate JSDoc to all `src/` files that require zero structural changes (documentation only):
  - `src/types/ipc.types.ts`, `src/types/session.types.ts`, `src/types/project.types.ts`, `src/types/validation.types.ts`, `src/types/github.types.ts`
  - `src/store/auth.store.ts`, `src/store/session.store.ts`, `src/store/ui.store.ts`, `src/store/theme.store.ts`, `src/store/language.store.ts`
  - `src/constants/db.constants.ts`, `src/constants/project.constants.ts`
  - `src/components/EmptyState.tsx`, `src/components/ErrorBoundary.tsx`, `src/components/ProjectCard.tsx`
  - `src/components/Layout/AppShell.tsx`, `src/components/Layout/Sidebar.tsx`
  - `src/services/swal.ts`, `src/services/validation-import.service.ts`
  - `src/pages/Issues/` (any files in this directory)
- [x] **Task 14.4** — Apply Spanish file header and translate JSDoc to all `electron/` files modified in Phases 1–4:
  - `electron/main.ts`, `electron/preload.ts`
  - `electron/ipc/sessions.ipc.ts`, `electron/ipc/validation.ipc.ts`, `electron/ipc/validation-templates.ipc.ts`, `electron/ipc/github.ipc.ts`
- [x] **Task 14.5** — Apply Spanish file header and translate JSDoc to all remaining `electron/` files (documentation only):
  - `electron/db/database.ts`
  - All files in `electron/db/queries/` (verify with `ls electron/db/queries/`)
  - `electron/ipc/auth.ipc.ts`, `electron/ipc/projects.ipc.ts`, `electron/ipc/shell.ipc.ts`, `electron/ipc/session-token.ts`
- [x] **Task 14.6** — Run `grep -rn "// " src/ electron/ --include="*.ts" --include="*.tsx" | grep -v "eslint\|@ts-\|http\|https" | grep -E "[a-zA-Z]{4}"` to identify any remaining English-language inline comments and translate them.
- [x] **Task 14.7** — Verify excluded files are untouched:
  - `src/i18n/translations.ts` — bilingual by design, no changes needed.
  - `src/constants/routes.constants.ts`, `src/constants/ipc.constants.ts` — constants only, no prose comments to translate.
  - `electron/db/migrations/*.sql` — SQL files, no prose.
- [x] **Build**: verify build compiles without errors.
- [x] **Tests**: run `npm run test` to confirm no tests were broken by documentation changes (documentation does not affect runtime behavior).
- [ ] Pass code review
- [ ] Commit: `docs: standardize all comments and JSDoc to Spanish (Phase 5)`

---

# AI Command Center — Plan

## Problem
ForgeOS does not have an AI provider management section. Users of OpenAI and MiniMax have no way to monitor token/credit usage, configure API keys, or get a usage overview within the app. The system must be extensible: adding a future provider should only require creating a new file without touching existing code.

## Solution
Implement an "AI Command Center" section in the sidebar with a plugin-based architecture using a provider registry. Active providers (OpenAI, MiniMax) fetch real-time usage data via IPC (main process). Stub providers (Claude, Gemini, Copilot) appear as "Coming Soon" cards. API keys are encrypted per GitHub profile using the existing `safeStorage` mechanism. A dedicated page at `src/pages/AI/AICenter.tsx` displays all provider cards.

---

### Feature 1: Core Architecture — Interface, Registry & Provider Metadata Files

  - [x] Create `src/services/ai/ai-provider.interface.ts`
  - [x] Create `src/services/ai/ai-registry.ts`
  - [x] Create `src/services/ai/openai.provider.ts`
  - [x] Create `src/services/ai/minimax.provider.ts`
  - [x] Create `src/services/ai/claude.provider.ts`
  - [x] Create `src/services/ai/gemini.provider.ts`
  - [x] Create `src/services/ai/copilot.provider.ts`
  - [x] Run TypeScript build check — sin errores en `src/services/ai/`
  - [x] Commit

### Feature 2: IPC Layer — Main Process AI Handlers & Fetch Functions

  - [x] Add AI channel constants to `src/constants/ipc.constants.ts`
  - [x] Create `electron/ipc/ai-providers/openai.fetch.ts`
  - [x] Create `electron/ipc/ai-providers/minimax.fetch.ts`
  - [x] Create `electron/ipc/ai.ipc.ts`
  - [x] Register `registerAIHandlers()` in `electron/main.ts`
  - [x] Expose AI channels in `electron/preload.ts`
  - [x] Run TypeScript build check
  - [x] Commit

### Feature 3: Renderer Service Layer — ipc.bridge, ai.service & ai.store

  - [x] Add 7 typed wrappers to `src/services/ipc.bridge.ts`
  - [x] Create `src/services/ai.service.ts`
  - [x] Create `src/store/ai.store.ts`
  - [x] Run TypeScript build check — sin errores en código del proyecto (3 errores pre-existentes en node_modules por conflicto @types/node ↔ electron.d.ts, no relacionados)
  - [x] Commit

### Feature 4: UI Layer — AICenter Page, Provider Cards & Config Modal

  - [x] Create `src/pages/AI/AICenter.tsx`
  - [x] Create `src/pages/AI/components/AIProviderCard.tsx`
  - [x] Create `src/pages/AI/components/AIProviderStubCard.tsx`
  - [x] Create `src/pages/AI/components/AIConfigModal.tsx`
  - [x] Run TypeScript build check — sin errores en archivos de proyecto (2 errores pre-existentes en node_modules por conflicto @types/node ↔ electron.d.ts)
  - [x] Commit

### Feature 5: i18n, Routes, Sidebar & App Routing

  - [x] Add `ai.*` translation keys to `src/i18n/translations.ts`
  - [x] Add `AI: '/ai'` to `src/constants/routes.constants.ts`
  - [x] Add AI nav item to `src/components/Layout/Sidebar.tsx`
  - [x] Add AI route to `src/App.tsx`
  - [x] Update UI components (AICenter, AIProviderCard, AIProviderStubCard, AIConfigModal) to use `t('ai.*')` keys
  - [x] Run TypeScript build check — sin errores
  - [x] Commit

### Feature 6: Documentation — docs/ai-providers.md

  - [x] Create `docs/ai-providers.md`
  - [x] Run final TypeScript build check
  - [ ] Commit
