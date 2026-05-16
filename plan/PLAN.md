<ORIGINAL_PLAN>

# REFACTOR — Sesión de refactorización profunda
> Prompt universal para Mimi (Claude Sonnet 4.6).
> Reutilizable en cualquier proyecto. Sin referencias a tecnologías específicas.

---

## Objetivo

Refactorizar el proyecto completo para que quede:
- **Más simple** — menos líneas, misma funcionalidad
- **Más legible** — cualquiera (o yo en 3 meses) lo entiende sin explicación
- **Más mantenible** — fácil de modificar sin miedo a romper todo
- **Más reutilizable** — sin duplicación, sin código paralelo que hace lo mismo

No se trata de reescribir todo. Se trata de eliminar ruido, consolidar lo duplicado
y dejar cada archivo con una sola responsabilidad clara.

---

## Reglas de operación

### Antes de tocar cualquier cosa:
1. Leer el árbol completo del proyecto — **UNA sola vez**
2. Identificar todos los problemas encontrados y listarlos agrupados por categoría (ver Sección 3)
3. Proponer el orden de intervención
4. **Esperar confirmación antes de modificar cualquier archivo**
5. No modificar más de un archivo por mensaje — cambio a cambio, confirmando

### Durante el refactor:
- Nunca eliminar funcionalidad — si algo parece sin usar pero no estás seguro, preguntar
- Si encuentras un bug durante el refactor, reportarlo pero **no corregirlo aquí** — eso va en otro task separado
- Si un cambio en un archivo obliga a modificar otro, avisarlo antes de tocarlo

### Al terminar cada archivo:
- Confirmar qué se eliminó, qué se movió, qué se consolidó
- Indicar si el cambio requiere actualizar imports o referencias en otros archivos

---

## Categorías de problemas a buscar

### 🗑️ Código basura — eliminar sin dudar
- Imports declarados pero no usados
- Variables declaradas pero nunca leídas
- Funciones definidas pero nunca llamadas
- `console.log`, `print`, `debugger` o equivalentes olvidados
- Código comentado que lleva tiempo sin usarse
- Archivos enteros sin ninguna referencia en el proyecto
- Comentarios `TODO` o `FIXME` que llevan tiempo sin atenderse

### 🔁 Código duplicado — consolidar
- Lógica idéntica o casi idéntica en más de un archivo
- Helpers o utilidades copiadas entre archivos en lugar de importarse de un lugar central
- Constantes con el mismo valor definidas en múltiples lugares
- Llamadas repetidas a la misma fuente de datos en distintos módulos
- Fragmentos de UI o estilos repetidos que deberían ser un componente o clase reutilizable

### 📦 Responsabilidades mal ubicadas — mover
- Lógica de negocio dentro de componentes de vista
- Tipos o interfaces definidos inline en lugar de en archivos de tipos centralizados
- Constantes hardcodeadas dentro de módulos que deberían estar en archivos de configuración
- Funciones utilitarias dentro de archivos que no son de utilidades

### 🧹 Archivos inflados — dividir o simplificar
- Archivos de más de 200 líneas que mezclan múltiples responsabilidades
- Módulos que hacen demasiadas cosas y deberían dividirse
- Funciones demasiado largas que pueden extraerse en funciones más pequeñas y nombradas

### 📝 Documentación — estandarizar en español
- Todo comentario en inglés debe traducirse al español
- Cada archivo debe iniciar con una cabecera que explique su responsabilidad:
  ```
  /**
   * nombre-del-archivo
   *
   * [Qué hace este archivo en una o dos oraciones.]
   * [Con qué otros módulos se relaciona.]
   */
  ```
- Las funciones públicas deben tener documentación en español explicando qué hacen,
  qué reciben y qué regresan
- Los bloques de lógica no obvia deben tener comentario inline en español
- Si un archivo ya tiene buena documentación en español, no tocarlo

---

## Estándares a aplicar

```
✅ Sin código muerto — si no se usa, no existe
✅ Un archivo = una responsabilidad clara
✅ Sin duplicación — si algo se repite dos veces, se extrae
✅ Sin lógica de negocio en capas de presentación
✅ Sin valores hardcodeados fuera de archivos de configuración o constantes
✅ Todo manejo de errores explícito con mensajes descriptivos en español
✅ Tipos e interfaces centralizados, no dispersos
✅ Imports ordenados: dependencias externas → módulos internos → tipos → estilos
```

---

## Lo que NO hacer

```
❌ No cambiar funcionalidad — solo estructura y legibilidad
❌ No actualizar dependencias externas
❌ No cambiar esquemas de base de datos ni contratos de API
❌ No crear abstracciones innecesarias — si algo funciona simple, dejarlo simple
❌ No renombrar elementos que forman parte de una API pública o contrato externo
❌ No "mejorar" algo que ya está bien solo por preferencia estética
❌ No corregir bugs encontrados en esta sesión — solo reportarlos
```

---

## Formato del reporte inicial

Antes de modificar cualquier cosa, presentar el análisis completo en este formato
y esperar confirmación:

```
## Análisis de refactor

### 🗑️ Código basura encontrado
- [archivo]: [descripción del problema]

### 🔁 Duplicación encontrada
- [archivo A] y [archivo B]: [qué está duplicado y cómo consolidarlo]

### 📦 Responsabilidades mal ubicadas
- [archivo]: [qué debería moverse y adónde]

### 🧹 Archivos inflados
- [archivo]: [X líneas — descripción del problema]

### 📝 Documentación faltante o en español
- [archivo]: [descripción]

### 🐛 Bugs encontrados (no se corrigen aquí, solo se reportan)
- [archivo]: [descripción del bug]

### Orden de intervención sugerido
1. [archivo — razón por la que va primero]
2. ...

### Archivos que NO requieren intervención
- [lista de archivos que ya están bien]
```

---

*Prompt de refactor universal v1.0*

</ORIGINAL_PLAN>

---

<DETAILED_PLAN>

# ForgeOS — Deep Refactoring Plan

## Project Context

ForgeOS (internal package name `devtrack`) is a personal desktop application built with **Electron 34 + React 18 + TypeScript + Vite** (via `electron-vite`). It serves as a software development traceability tool: tracking work sessions tied to GitHub issues, managing projects with validation checklists, and displaying productivity metrics.

**Layered architecture:**
```
Electron Main Process (electron/)
  ├── db/           — SQLite via better-sqlite3 (schema, migrations, queries)
  ├── ipc/          — IPC handlers registered on ipcMain
  └── main.ts       — BrowserWindow creation, app lifecycle

Electron Renderer Process (src/)
  ├── services/     — ipc.bridge.ts (the only legal window.electronAPI caller)
  ├── store/        — Zustand global state slices
  ├── hooks/        — React custom hooks (session lifecycle, GitHub data, timer, i18n)
  ├── pages/        — Route-level page components
  ├── components/   — Shared UI components and Layout shell
  ├── types/        — Centralized TypeScript interfaces
  └── constants/    — Route, IPC channel, and project constants

Preload (electron/preload.ts)
  — contextBridge — exposes `window.electronAPI` with the typed ElectronAPI interface
```

**Key tech:** `better-sqlite3` (synchronous SQLite), `zustand` (state), `react-router-dom v6`, `tailwindcss`, `lucide-react`, `sweetalert2`, `@octokit/rest` + `@octokit/graphql`.

---

## Complete Problem Analysis

### 🗑️ Dead Code — Remove Without Hesitation

1. **`src/pages/Session/SessionPage.tsx` — Duplicate `ChecklistItem` interface (lines 24–29)**
   A local `interface ChecklistItem { id, text, checked }` is declared inline. The canonical, more complete version already lives in `src/types/session.types.ts` (which also includes `session_id` and `created_at`). The local declaration shadows the canonical one and creates a maintenance split. Fix: remove the local declaration and import `ChecklistItem` from `src/types/session.types`.

2. **`electron/ipc/github.ipc.ts` — Debug `console.log` calls (lines 96 and 99)**
   Two `console.log` statements report fetched repository counts (`Fetched N repos`, `Private: X, Public: Y`). These are developer debugging artifacts that expose internal GitHub API metrics in production logs. They should be removed entirely.

3. **`eslint-disable` suppressions with unfixed root causes:**
   - `src/hooks/useSession.ts:82` — `// eslint-disable-next-line react-hooks/exhaustive-deps` suppresses a hooks warning in the `init` async function inside `useEffect`. The suppression is valid (the function is intentionally run only on mount), but it must be replaced with an explicit empty dependency array (`[]`) comment explaining the intent, or the effect restructured to avoid the lint violation cleanly.
   - `src/pages/Session/SessionPage.tsx:132` — same category, `// eslint-disable-line react-hooks/exhaustive-deps`.

---

### 🔁 Duplicated Code — Consolidate

#### A. `safeHandle<T>` utility — defined 3 times in the main process

The same generic error-wrapping utility is copy-pasted identically into three IPC handler files:

- `electron/ipc/sessions.ipc.ts` (line 58)
- `electron/ipc/validation.ipc.ts` (line 37)
- `electron/ipc/validation-templates.ipc.ts` (line 22)

All three implementations are byte-for-byte identical:
```ts
async function safeHandle<T>(fn: () => T | Promise<T>): Promise<IpcResponse<T>> {
  try { return { success: true, data: await fn() } }
  catch (error) { return { success: false, error: error instanceof Error ? error.message : 'Unknown error' } }
}
```

**Action:** Create `electron/ipc/ipc.utils.ts`, export `safeHandle` from it, and replace the three local declarations with a single import.

#### B. Time-formatting utilities — 4 variants scattered across 5 files

The following functions all format millisecond durations or ISO timestamps, but each is defined privately in a component file:

| Function | File | Logic |
|---|---|---|
| `formatMs(ms)` | `src/hooks/useTimer.ts:26` | `HH:MM:SS` |
| `formatMs(ms)` | `src/pages/Metrics/MetricsPage.tsx:37` | `HH:MM:SS` (identical) |
| `formatTime(ms)` | `src/pages/Projects/tabs/GeneralTab.tsx:61` | `Xh Ym` (same as formatHm) |
| `formatHm(ms)` | `src/pages/Dashboard/DashboardPage.tsx:20` | `Xh Ym` (same as formatTime) |
| `relativeTime(iso)` | `src/pages/Dashboard/DashboardPage.tsx:32` | relative timestamp string |
| `formatRelativeTime(isoDate)` | `src/pages/Repos/ReposPage.tsx:20` | relative timestamp string (same logic) |

`formatTime` in `GeneralTab.tsx` and `formatHm` in `DashboardPage.tsx` produce the same `Xh Ym` format. `relativeTime` in `Dashboard` and `formatRelativeTime` in `ReposPage` produce the same relative-time string (`Xm`, `Xh`, `Xd`).

**Action:** Create `src/utils/time.utils.ts` exporting:
- `formatStopwatch(ms: number): string` — `HH:MM:SS` (replaces both `formatMs`)
- `formatDuration(ms: number): string` — `Xh Ym` (replaces `formatTime` and `formatHm`)
- `formatRelativeTime(iso: string | null | undefined): string` — relative string (replaces both `relativeTime` and `formatRelativeTime`)

Then update all import sites to use the shared module.

#### C. `github.service.ts` — pure pass-through with no added value

`src/services/github.service.ts` exports exactly two functions:
- `fetchUserRepos()` → calls `ipc.getRepos()` verbatim
- `fetchRepoIssues(owner, repo)` → calls `ipc.getIssues(owner, repo)` verbatim

Neither function adds any logic, error handling, or transformation. The file was presumably created to create a service layer for GitHub calls, but it remains a zero-value wrapper. This is addressed under the **Service Layer Enforcement** section below.

---

### 📦 Misplaced Responsibilities — Move

#### A. Architecture violation — pages and components import `ipc.bridge` directly [CRITICAL]

The intended architecture is that `src/services/ipc.bridge.ts` is the **sole renderer-side caller of `window.electronAPI`**, and all other renderer code communicates with the main process exclusively through service files (`session.service.ts`, `github.service.ts`, etc.). This design enforces separation of concerns and keeps IPC details out of UI code.

**In practice, 18 renderer files bypass this boundary:**

UI layer files importing `ipc.bridge` directly:
- `src/App.tsx` — calls `ipc.loadToken()` and `ipc.getGitHubUser()` inside `AuthInitializer`
- `src/components/Layout/TopBar.tsx` — calls `ipc.logout()` in `handleLogout`
- `src/components/validation/TemplatesModal.tsx` — calls ipc directly for all template CRUD
- `src/components/validation/PhaseCard.tsx` — calls ipc directly for phase/item CRUD
- `src/pages/Auth/AuthPage.tsx` — calls ipc for the full device flow: `startDeviceFlow`, `pollDeviceFlow`, `saveToken`, `getGitHubUser`, `listProfiles`, `switchProfile`, `deleteProfile`
- `src/pages/Repos/ReposPage.tsx` — calls `ipc.openExternal()` for the GitHub link button
- `src/pages/Projects/ProjectsPage.tsx` — calls `ipc.listProjects`, `ipc.createProject`, `ipc.deleteProject`, `ipc.getRepos`, `ipc.getGitHubProjects`, etc.
- `src/pages/Projects/ProjectDetailPage.tsx` — calls `ipc.getProjectById`
- `src/pages/Projects/tabs/GeneralTab.tsx` — calls `ipc.updateProject`, `ipc.archiveProject`, `ipc.getProjectMetrics`
- `src/pages/Projects/tabs/ValidationTab.tsx` — calls validation ipc calls directly
- `src/pages/Projects/tabs/GitHubTab.tsx` — calls `ipc.getGitHubProjectItems`, `ipc.updateGitHubProjectItemStatus`
- `src/pages/Projects/tabs/SessionsTab.tsx` — calls `ipc.getSessionsByProject`
- `src/pages/Projects/tabs/IssuesTab.tsx` — calls `ipc.getIssues`
- `src/pages/Dashboard/DashboardPage.tsx` — calls `ipc.getAllMetrics` directly (also calls `github.service.fetchRepoIssues`)
- `src/pages/History/HistoryPage.tsx` — calls `ipc.getAllSessions`
- `src/pages/Metrics/MetricsPage.tsx` — calls `ipc.getAllMetrics` directly
- `src/pages/GitHubProject/GitHubProjectPage.tsx` — calls multiple `ipc.*` functions
- `src/pages/Session/NewSessionModal.tsx` — calls `ipc.getRepos`, `ipc.getIssues`, `ipc.getTemplates`, `ipc.getTemplateItems`, `ipc.addChecklistItem`

**Action:** Create the missing service files so that each domain has a corresponding service module. Pages and components must import only from service files:

- `src/services/auth.service.ts` — wraps all auth IPC calls: `startDeviceFlow`, `pollDeviceFlow`, `saveToken`, `loadToken`, `logout`, `listProfiles`, `switchProfile`, `deleteProfile`, `getGitHubUser`
- `src/services/projects.service.ts` — wraps all project IPC calls: `listProjects`, `getProjectById`, `createProject`, `updateProject`, `archiveProject`, `deleteProject`, `getProjectMetrics`
- `src/services/validation.service.ts` — wraps all validation IPC calls: phases CRUD, items CRUD, reorder, summary, JSON import, templates CRUD
- `src/services/metrics.service.ts` — wraps `getAllMetrics` and `getAllSessions` (or fold into session.service.ts if preferred)
- Expand `src/services/github.service.ts` — add `openExternal`, `getGitHubUser`, `getGitHubProjects`, `createGitHubProject`, `closeGitHubProject`, `reopenGitHubProject`, `getGitHubProjectItems`, `updateGitHubProjectItemStatus`

Then update all 18 violating files to import from their corresponding service.

#### B. Auth initialization logic embedded in a React component (`App.tsx`)

`AuthInitializer` in `src/App.tsx` contains the application boot sequence (load stored token → validate via GitHub user fetch → hydrate auth store). This is business logic that does not belong in a React component tree. It should live in `src/services/auth.service.ts` as an `initializeAuth()` function, and `App.tsx` should simply call it inside `useEffect`.

#### C. `ChecklistItem` interface redefined locally in `SessionPage.tsx`

As noted under dead code: the local interface at lines 24–29 must be deleted. The import must come from `src/types/session.types.ts`.

---

### 🧹 Inflated Files — Decompose

Files exceeding 200 lines with mixed responsibilities (ordered by severity):

1. **`src/pages/Projects/ProjectsPage.tsx` — 965 lines**
   Contains at least 5 distinct concerns mixed together:
   - `ProjectListItem` — a self-contained list-row component (lines ~35–100)
   - `ImportGitHubModal` — a self-contained modal for importing a GitHub repo as a project (lines ~105–200)
   - `GitHubProjectsSection` — a full sub-section rendering GitHub Projects v2 boards (lines ~200–350)
   - `CreateProjectModal` (implicit inline) — the project creation form with color/icon pickers
   - The actual `ProjectsPage` component (tab switcher, filter, list rendering)

   **Action:** Extract into:
   - `src/pages/Projects/ProjectListItem.tsx`
   - `src/pages/Projects/ImportGitHubModal.tsx`
   - `src/pages/Projects/GitHubProjectsSection.tsx`
   - `src/pages/Projects/CreateProjectModal.tsx`
   The `ProjectsPage.tsx` itself should only orchestrate these components.

2. **`electron/ipc/github.ipc.ts` — 636 lines**
   Handles two unrelated domains: (a) REST API for repos, issues, and user, and (b) GraphQL API for GitHub Projects v2 boards. The cache helpers (`upsertRepoCache`, `getRepoCache`, `upsertIssueCache`, `getIssueCache`) are also embedded here.

   **Action:** Split into:
   - `electron/ipc/github.ipc.ts` — REST handlers only (repos, issues, user, cache helpers)
   - `electron/ipc/github-projects.ipc.ts` — GraphQL handlers for GitHub Projects v2 (`getGitHubProjects`, `createGitHubProject`, `closeGitHubProject`, `reopenGitHubProject`, `getGitHubProjectItems`, `updateGitHubProjectItemStatus`)
   - Register both in `electron/main.ts`

3. **`src/pages/GitHubProject/GitHubProjectPage.tsx` — 563 lines**
   Renders a GitHub Projects v2 board with Kanban-style item columns. Contains inline sub-components for item cards, status selectors, and column groups. These inline components should be extracted to separate files within `src/pages/GitHubProject/`.

4. **`src/pages/Projects/tabs/GeneralTab.tsx` — 543 lines**
   Mixes: view mode metadata display, edit form with 8+ state variables, archive confirmation UI, and a `recharts`-based metrics chart. The archive confirmation block (lines ~300–380) and the metrics/chart section (lines ~400–543) are candidates for extraction as separate components within the `tabs/` directory.

5. **`src/services/ipc.bridge.ts` — 541 lines**
   This file is architecturally correct (it is the single boundary layer), but its size will decrease naturally as service files are created and individual function groups are consumed only from service modules. No structural split is needed here beyond the service layer enforcement above.

6. **`src/pages/Repos/ReposPage.tsx` — 501 lines**
   Contains two full view-mode components inline: `RepoListItem` (list row) and `RepoCard` (grid card). These are self-contained and should be extracted to `src/pages/Repos/RepoListItem.tsx` and `src/pages/Repos/RepoCard.tsx`.

7. **`src/pages/Projects/tabs/ValidationTab.tsx` — 467 lines**
   Complex CRUD view that calls multiple validation IPC functions directly (covered by service enforcement above). Its size is partly inherent to the feature complexity, but it should be audited for any extractable sub-components (e.g., the import modal trigger and summary header are already componentized in `src/components/validation/`).

8. **`src/pages/Session/SessionPage.tsx` — 461 lines**
   Mixes the timer display, checklist management section, and notes textarea. The `ChecklistItemRow` component (lines 37–72) is already a local sub-component, which is fine. The `NewSessionModal` is already extracted. Main page logic is inherently complex but should be audited once the duplicate `ChecklistItem` interface is removed.

9. **`src/pages/Session/NewSessionModal.tsx` — 390 lines**
   Two-step modal (repo selection → issue selection) with checklist template application. The template application section could be extracted, but this is lower priority.

---

### 📝 Documentation — Standardize to Spanish

All source files currently use English for file headers, JSDoc, and inline comments. Per the project standard, all documentation must be translated to Spanish.

**Standard file header format (to apply to every file):**
```
/**
 * nombre-del-archivo
 *
 * [Qué hace en una o dos oraciones.]
 * [Con qué módulos se relaciona.]
 */
```

**Files requiring documentation updates (all of them — none currently uses Spanish):**

Renderer (`src/`):
- `src/App.tsx`, `src/main.tsx`
- All files in `src/store/` (5 files)
- All files in `src/hooks/` (4 files)
- All files in `src/services/` (5 files + new ones)
- All files in `src/types/` (5 files)
- All files in `src/constants/` (4 files)
- All files in `src/pages/**/*.tsx` (17+ files)
- All files in `src/components/**/*.tsx` (14+ files)

Main process (`electron/`):
- `electron/main.ts`, `electron/preload.ts`
- `electron/db/database.ts`
- All files in `electron/db/queries/` (8 files)
- All files in `electron/ipc/` (8 files + new ones)

**Translation rule:** File-level `@file`/`@description` JSDoc, function-level JSDoc (`@param`, `@returns`, inline descriptions), and section separator comments (`// ─── Auth ───`) must all be in Spanish. Variable names, TypeScript identifiers, and IPC channel strings must NOT be changed (they are part of the public API surface).

---

### 🐛 Bugs Found — Report Only, Do Not Fix Here

1. **`src/hooks/useTimer.ts` — `resume()` unnecessarily clears a potentially-null interval**
   At the start of `resume()`, `clearInterval(intervalRef.current)` is called unconditionally even when `intervalRef.current` is `null`. While this is a no-op in browsers (clearInterval on null/undefined is silently ignored), it is semantically incorrect and may mask a state inconsistency if `resume()` is called on an already-running timer.

2. **`electron/ipc/github.ipc.ts` — Production `console.log` leaking internal data**
   Lines 96 and 99 log repository counts to the console in production. This is treated as dead debug code (listed above) but is also a minor information-disclosure issue: an attacker with access to Electron DevTools or log files can enumerate the user's repository visibility distribution.

3. **`src/hooks/useSession.ts:82` — Stale closure risk from suppressed exhaustive-deps**
   The `init` function captures `store`, `sessionService`, and timer refs from the closure. The `eslint-disable` suppression prevents React from warning that the dependencies might be stale. If any of those references change after mount (e.g., a store selector changes identity), the effect will not re-run and the session will not reload. This is currently safe because the referenced modules are stable singletons, but the suppression is fragile.

---

## Intervention Order

The following sequence minimizes cross-file conflicts. Each step is independent unless noted.

### Phase 1 — Quick Wins (no dependency changes)

**Step 1.1 — `src/pages/Session/SessionPage.tsx`**
Remove the local `interface ChecklistItem` (lines 24–29). Add `import type { ChecklistItem } from '../../types/session.types'`. Verify the `ChecklistItemRowProps.item` type still resolves correctly (the centralized interface has more fields but is a superset, so it is compatible).

**Step 1.2 — `electron/ipc/github.ipc.ts`**
Delete lines 96 and 99 (`console.log` repository count statements). No logic changes.

**Step 1.3 — `src/hooks/useSession.ts` and `src/pages/Session/SessionPage.tsx`**
Replace `eslint-disable` suppressions with explicit empty dependency arrays where the intent is "run on mount only". Add a brief Spanish comment explaining the decision (e.g., `// Se ejecuta solo al montar — no debe re-ejecutarse`).

### Phase 2 — Shared Utility Extraction

**Step 2.1 — Create `electron/ipc/ipc.utils.ts`**
Create a new file exporting `safeHandle<T>`. It will have zero imports beyond the `IpcResponse` type. Then, in the following order, update each IPC file to import from it and remove their local declarations:
1. `electron/ipc/sessions.ipc.ts` — remove lines 58–64, add import
2. `electron/ipc/validation.ipc.ts` — remove lines 37–43, add import
3. `electron/ipc/validation-templates.ipc.ts` — remove lines 22–28, add import

**Step 2.2 — Create `src/utils/time.utils.ts`**
Create a new file exporting `formatStopwatch`, `formatDuration`, and `formatRelativeTime`. Then update each consumer:
1. `src/hooks/useTimer.ts` — replace `formatMs` with `formatStopwatch` from utils
2. `src/pages/Metrics/MetricsPage.tsx` — replace `formatMs` with `formatStopwatch` from utils
3. `src/pages/Projects/tabs/GeneralTab.tsx` — replace `formatTime` with `formatDuration` from utils
4. `src/pages/Dashboard/DashboardPage.tsx` — replace `formatHm` with `formatDuration` and `relativeTime` with `formatRelativeTime` from utils
5. `src/pages/Repos/ReposPage.tsx` — replace `formatRelativeTime` with the one from utils

### Phase 3 — Service Layer Enforcement

**Step 3.1 — Create `src/services/auth.service.ts`**
Wrap all authentication-related IPC bridge calls: `startDeviceFlow`, `pollDeviceFlow`, `saveToken`, `loadToken`, `logout`, `listProfiles`, `switchProfile`, `deleteProfile`, `getGitHubUser`. Each function must have Spanish JSDoc.

**Step 3.2 — Update `src/App.tsx`**
Replace `import * as ipc from './services/ipc.bridge'` with `import * as authService from './services/auth.service'`. Update `AuthInitializer` to use `authService.loadToken()` and `authService.getGitHubUser()`.

**Step 3.3 — Create `src/services/projects.service.ts`**
Wrap: `listProjects`, `getProjectById`, `createProject`, `updateProject`, `archiveProject`, `deleteProject`, `getProjectMetrics`. Each function must have Spanish JSDoc.

**Step 3.4 — Create `src/services/validation.service.ts`**
Wrap all validation and validation-template IPC calls (all `VALIDATION_*` and `VALIDATION_TEMPLATES_*` channels). Each function must have Spanish JSDoc.

**Step 3.5 — Create `src/services/metrics.service.ts`**
Wrap `getAllMetrics` and `getAllSessions`. Consider also exposing `getSessionsByRepo` and `getSessionsByProject` here if they are used outside of the session lifecycle hook.

**Step 3.6 — Expand `src/services/github.service.ts`**
Add the missing functions: `openExternal`, `getGitHubUser` (can delegate to auth.service or ipc.bridge), `getGitHubProjects`, `createGitHubProject`, `closeGitHubProject`, `reopenGitHubProject`, `getGitHubProjectItems`, `updateGitHubProjectItemStatus`. Remove the current pass-through `fetchUserRepos` and `fetchRepoIssues` if they will be folded into methods with cleaner names. Update all import sites.

**Step 3.7 — Refactor all violating pages/components**
After the service files exist, update each of the 18 violating files (listed in the Misplaced Responsibilities section) to import from their corresponding service instead of `ipc.bridge`. Do this one file at a time, verifying functionality after each. Recommended order:
1. `src/components/Layout/TopBar.tsx` — replace `ipc.logout()` with `authService.logout()`
2. `src/pages/Auth/AuthPage.tsx` — replace all ipc auth calls with `authService.*`
3. `src/pages/History/HistoryPage.tsx` — replace `ipc.getAllSessions` with `metricsService.getAllSessions`
4. `src/pages/Metrics/MetricsPage.tsx` — replace `ipc.getAllMetrics` with `metricsService.getAllMetrics`
5. `src/pages/Dashboard/DashboardPage.tsx` — replace `ipc.getAllMetrics` with `metricsService.*`
6. `src/pages/Repos/ReposPage.tsx` — replace `ipc.openExternal` with `githubService.openExternal`
7. `src/pages/Projects/ProjectsPage.tsx` — replace all `ipc.*` with `projectsService.*` and `githubService.*`
8. `src/pages/Projects/ProjectDetailPage.tsx` — replace `ipc.getProjectById` with `projectsService.getProjectById`
9. `src/pages/Projects/tabs/GeneralTab.tsx` — replace ipc calls with `projectsService.*`
10. `src/pages/Projects/tabs/ValidationTab.tsx` — replace ipc calls with `validationService.*`
11. `src/pages/Projects/tabs/GitHubTab.tsx` — replace ipc calls with `githubService.*`
12. `src/pages/Projects/tabs/SessionsTab.tsx` — replace ipc calls with `metricsService.*` or `sessionService.*`
13. `src/pages/Projects/tabs/IssuesTab.tsx` — replace ipc calls with `githubService.getIssues`
14. `src/pages/GitHubProject/GitHubProjectPage.tsx` — replace all ipc calls with `githubService.*`
15. `src/pages/Session/NewSessionModal.tsx` — replace ipc calls with `githubService.*` and `sessionService.*`
16. `src/components/validation/TemplatesModal.tsx` — replace ipc calls with `validationService.*`
17. `src/components/validation/PhaseCard.tsx` — replace ipc calls with `validationService.*`

### Phase 4 — File Decomposition

**Step 4.1 — `src/pages/Projects/ProjectsPage.tsx`**
Extract in this order (each extract → verify compile → continue):
1. `src/pages/Projects/ProjectListItem.tsx` — the `ProjectListItem` component
2. `src/pages/Projects/ImportGitHubModal.tsx` — the `ImportGitHubModal` component
3. `src/pages/Projects/GitHubProjectsSection.tsx` — the `GitHubProjectsSection` component
4. `src/pages/Projects/CreateProjectModal.tsx` — the project creation form modal
5. What remains in `ProjectsPage.tsx` should only be the page-level state and routing logic

**Step 4.2 — `electron/ipc/github.ipc.ts`**
1. Create `electron/ipc/github-projects.ipc.ts` with a `registerGitHubProjectsHandlers()` function containing all six GraphQL handlers
2. Remove those handlers from `github.ipc.ts`
3. In `electron/main.ts`, import and call `registerGitHubProjectsHandlers()`

**Step 4.3 — `src/pages/Repos/ReposPage.tsx`**
1. Extract `src/pages/Repos/RepoListItem.tsx`
2. Extract `src/pages/Repos/RepoCard.tsx`
3. Import them back in `ReposPage.tsx`

**Step 4.4 — `src/pages/Projects/tabs/GeneralTab.tsx`**
1. Extract the archive confirmation block into `src/pages/Projects/tabs/ArchiveConfirmation.tsx`
2. Extract the metrics + chart section into `src/pages/Projects/tabs/ProjectMetricsChart.tsx`

**Step 4.5 — `src/pages/GitHubProject/GitHubProjectPage.tsx`**
Audit the file for inline sub-components that can be extracted. At minimum, extract the Kanban item card into `src/pages/GitHubProject/ProjectBoardItem.tsx`.

### Phase 5 — Documentation Standardization (Spanish)

Apply to every file that was modified in Phases 1–4, and to any remaining file not yet touched. For each file:

1. Replace the `@file` and `@description` JSDoc with a Spanish-language equivalent:
   ```
   /**
    * nombre-del-archivo
    *
    * [Descripción en español en una o dos oraciones.]
    * [Relación con otros módulos.]
    */
   ```
2. Translate all public function JSDoc (parameter descriptions, return descriptions) to Spanish.
3. Translate all section separator comments (e.g., `// ─── Auth ───`) to Spanish.
4. Translate all inline logic comments to Spanish.
5. Do NOT change: variable names, function names, TypeScript type names, IPC channel string values, JSX attribute strings visible to end users (those are governed by `src/i18n/translations.ts`).

**Files that do NOT require documentation changes (already have no English docs to translate):**
- `src/i18n/translations.ts` — content is already bilingual by design
- `electron/db/migrations/*.sql` — SQL files, no prose comments
- `src/constants/routes.constants.ts` — constants only, no prose
- `src/constants/ipc.constants.ts` — constants only, no prose

---

## Files That Require Zero Structural Changes

The following files are well-structured, have the correct single responsibility, and require only documentation translation (Phase 5):

- `src/types/ipc.types.ts` — single `IpcResponse<T>` interface, correctly scoped
- `src/types/session.types.ts` — well-organized type file
- `src/types/project.types.ts` — well-organized type file
- `src/types/validation.types.ts` — well-organized type file
- `src/types/github.types.ts` — well-organized type file
- `src/store/auth.store.ts` — clean Zustand slice, correct responsibility
- `src/store/session.store.ts` — clean Zustand slice
- `src/store/ui.store.ts` — clean Zustand slice
- `src/store/theme.store.ts` — clean Zustand slice with localStorage persistence
- `src/store/language.store.ts` — clean Zustand slice with localStorage persistence
- `src/hooks/useTranslation.ts` — simple, single-purpose hook
- `src/hooks/useGitHub.ts` — well-structured hook, correctly uses `github.service`
- `src/services/validation-import.service.ts` — correctly isolated pure renderer logic, no IPC
- `src/components/Layout/AppShell.tsx` — minimal shell, correct responsibility
- `src/components/Layout/Sidebar.tsx` — clean navigation component, no business logic
- `src/constants/project.constants.ts` — constants + icon resolver, correct scope
- `src/components/EmptyState.tsx` — purely presentational
- `src/components/ErrorBoundary.tsx` — correctly isolated error boundary
- `electron/db/database.ts` — correct singleton pattern, well-structured migration runner
- `electron/ipc/session-token.ts` — clean in-memory token singleton
- `electron/ipc/shell.ipc.ts` — minimal, single-purpose
- `electron/ipc/projects.ipc.ts` — clean, single-domain handler
- `electron/ipc/auth.ipc.ts` — complex but appropriately scoped to auth domain
- All `electron/db/queries/*.ts` files — each is a single-domain query module

---

## Constraints and Non-Goals

- **Do not change functionality** — this is structural refactoring only
- **Do not update external dependencies** (package.json stays as-is)
- **Do not modify SQL migration files** (database schema is frozen)
- **Do not rename IPC channel strings** in `IPC_CHANNELS` — they form a public contract between main and renderer
- **Do not rename TypeScript identifiers** that appear in `ElectronAPI` (preload.ts) — they are part of the contextBridge contract
- **Do not add new abstractions** unless they eliminate actual duplication (e.g., do not wrap service functions in additional hooks unless a hook genuinely orchestrates multiple services)
- **Do not fix bugs** found during the audit — only the structural problems listed above

</DETAILED_PLAN>