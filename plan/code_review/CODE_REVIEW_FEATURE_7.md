# Code Review — Feature 7: Phase 3D — Expand `github.service.ts`

**Date:** 2026-05-16  
**Branch:** `feat/projects-db-layer`  
**Reviewer:** GitHub Copilot  
**Test result:** ✅ 315 / 315 tests pass

---

## Summary

Feature 7 expanded `src/services/github.service.ts` from 2 stub functions to a full 9-function service covering all GitHub-related IPC calls. The previous function names (`fetchUserRepos`, `fetchRepoIssues`) were renamed to `getRepos` and `getIssues` for consistency with the IPC bridge naming. Eight consumer files were migrated from direct `ipc.bridge` calls to the new service, and 18 new unit tests were added.

**Scope:** 12 files changed (excluding the build artifact).

---

## Critical Issues

### C1 — `useGitHub.ts`: English `@file/@description` header (not updated)

**File:** `src/hooks/useGitHub.ts` (lines 1–5)

The file header still uses the old English format with `@file` and `@description` tags — the same pattern corrected in previous features (4, 5, 6):

```ts
// current — English, @file/@description format
/**
 * @file useGitHub.ts
 * @description Custom hook for managing GitHub data (repos and issues).
 * Handles fetching, loading, and error states with local caching awareness.
 */
```

Expected format:

```ts
/**
 * useGitHub.ts
 *
 * Hook personalizado para gestionar repositorios e issues de GitHub.
 * Consume github.service para obtener los datos y expone estados de carga y error.
 */
```

---

### C2 — `GitHubProjectPage.tsx`: English `@file/@description` header (not updated)

**File:** `src/pages/GitHubProject/GitHubProjectPage.tsx` (lines 1–7)

Same pattern as C1 — the file header is English with `@file/@description` tags:

```ts
// current — English, @file/@description format
/**
 * @file GitHubProjectPage.tsx
 * @description In-app Kanban board for a GitHub Project v2.
 * Fetches items grouped by the project's "Status" single-select field
 * and renders them as a horizontally scrollable board, mirroring the
 * GitHub Projects board view but styled with the app's design tokens.
 */
```

Expected format (Spanish, no `@file/@description`):

```ts
/**
 * GitHubProjectPage.tsx
 *
 * Tablero Kanban integrado para un GitHub Project v2.
 * Obtiene los ítems agrupados por el campo "Status" y los renderiza como
 * columnas desplazables, con soporte drag-and-drop y cambio de estado.
 */
```

---

### C3 — `GitHubTab.tsx`: English `@file/@description` header (not updated)

**File:** `src/pages/Projects/tabs/GitHubTab.tsx` (lines 1–6)

```ts
// current — English, @file/@description format
/**
 * @file GitHubTab.tsx
 * @description GitHub tab for the project detail view. Shows linked repository
 * information fetched in real-time. Displays an empty state when no repo is linked.
 */
```

Expected format:

```ts
/**
 * GitHubTab.tsx
 *
 * Pestaña de GitHub en la vista de detalle de proyecto.
 * Muestra información del repositorio vinculado, obtenida en tiempo real vía githubService.
 */
```

---

### C4 — `IssuesTab.tsx`: English `@file/@description` header (not updated)

**File:** `src/pages/Projects/tabs/IssuesTab.tsx` (lines 1–6)

```ts
// current — English, @file/@description format
/**
 * @file IssuesTab.tsx
 * @description Issues tab for the project detail view. Fetches open GitHub issues
 * for the linked repository. Shows an empty state when no repo is linked.
 * Reuses the label badge pattern from IssuesPage.
 */
```

Expected format:

```ts
/**
 * IssuesTab.tsx
 *
 * Pestaña de issues en la vista de detalle de proyecto.
 * Obtiene los issues abiertos del repositorio vinculado vía githubService.
 */
```

---

## Major Issues

### M1 — `openExternal` missing error-path test

**File:** `src/services/__tests__/github.service.test.ts`

Every other function in the test file has both a success test and an error-propagation test. `openExternal` has only the success case. Since `ipc.openExternal` returns `Promise<void>` (not `IpcResponse`), no error can be propagated from the IPC response — but the test should at minimum verify that a thrown rejection propagates:

```ts
it('openExternal propaga un rechazo del IPC', async () => {
    vi.mocked(ipc.openExternal).mockRejectedValue(new Error('shell_error'))

    await expect(githubService.openExternal('https://example.com')).rejects.toThrow('shell_error')
})
```

This keeps the pattern consistent and exercises the thin wrapper for regressions.

---

### M2 — Stale forward-reference comment in `ProjectsPage.tsx` header

**File:** `src/pages/Projects/ProjectsPage.tsx` (line 5)

The file header still contains a future-tense note from before the migration was done:

```ts
// current — stale
 * Delega las llamadas de proyectos a projectsService; las llamadas de GitHub se migrarán en Feature 7.
```

Feature 7 is now complete. The comment should be updated to reflect the current state:

```ts
// corrected
 * Delega las llamadas de proyectos a projectsService y las llamadas de GitHub a githubService.
```

---

### M3 — Stale forward-reference comment in `NewSessionModal.tsx` header

**File:** `src/pages/Session/NewSessionModal.tsx` (line 9)

The header contains:

```ts
// current — stale
 * Las llamadas a GitHub (getRepos, getIssues) se migrarán a githubService en Feature 7.
```

The migration is complete. Remove the stale note:

```ts
// corrected — remove this line entirely
```

---

## Minor Notes

### m1 — `openExternal` section separator label is semantically off

**File:** `src/services/github.service.ts` (line 39)

The section is labeled `// ─── Shell ───`. The function opens a URL in the system browser — this is an OS-level action but it's consumed exclusively by GitHub-domain code in this service. The label `// ─── Apertura externa ───` would be more descriptive within the GitHub service context. Low-priority cosmetic.

---

## What Was Done Correctly

| Area | Status |
|---|---|
| `github.service.ts` — Spanish file header (no `@file/@description`) | ✅ |
| `github.service.ts` — Spanish JSDoc (`@param`, `@returns`) on all 9 functions | ✅ |
| `github.service.ts` — Section separators in Spanish | ✅ |
| `github.service.test.ts` — Spanish file header | ✅ |
| `github.service.test.ts` — 18 tests covering success + error paths (except `openExternal`) | ✅ |
| All GitHub IPC calls removed from consumer UI files | ✅ |
| No new direct `ipc.bridge` imports introduced in UI files | ✅ |
| `ReposPage.tsx` header in correct Spanish format (no `@file/@description`) | ✅ |
| `DashboardPage.tsx` header in correct Spanish format | ✅ |
| `NewSessionModal.tsx` header in correct Spanish format | ✅ |
| `ProjectsPage.tsx` header in correct Spanish format | ✅ |
| `openExternal` return type matches `ipc.bridge` definition (`Promise<void>`) | ✅ |
| `createGitHubProject` optional `description` parameter correctly forwarded | ✅ |
| `updateGitHubProjectItemStatus` accepts `null` for `optionId` | ✅ |
| Remaining `ipc.bridge` imports in `DashboardPage`, `MetricsPage`, `HistoryPage`, `SessionsTab` are legitimately deferred to Feature 8 | ✅ |
| Build: compiles without errors | ✅ |
| Tests: 315/315 pass | ✅ |

---

## Verification Commands

```bash
# Confirm zero direct GitHub IPC calls outside the service
grep -rn "ipc\.getRepos\|ipc\.getIssues\|ipc\.openExternal\|ipc\.getGitHubProjects\|ipc\.createGitHubProject\|ipc\.closeGitHubProject\|ipc\.reopenGitHubProject\|ipc\.getGitHubProjectItems\|ipc\.updateGitHubProjectItemStatus\|fetchUserRepos\|fetchRepoIssues" src/ --include="*.ts" --include="*.tsx"
# Expected: only matches inside github.service.ts and github.service.test.ts

# Remaining ipc.bridge consumers (Feature 8 scope — not a Feature 7 issue)
grep -rn "from.*ipc\.bridge\|import.*ipc\.bridge" src/ --include="*.ts" --include="*.tsx" | grep -v "\.service\." | grep -v "__tests__"
# Expected: DashboardPage.tsx, MetricsPage.tsx, HistoryPage.tsx, SessionsTab.tsx
```

---

## Action Items Before Closing

| # | Priority | File | Action |
|---|---|---|---|
| C1 | Critical | `src/hooks/useGitHub.ts` | Translate header to Spanish, remove `@file/@description` |
| C2 | Critical | `src/pages/GitHubProject/GitHubProjectPage.tsx` | Translate header to Spanish, remove `@file/@description` |
| C3 | Critical | `src/pages/Projects/tabs/GitHubTab.tsx` | Translate header to Spanish, remove `@file/@description` |
| C4 | Critical | `src/pages/Projects/tabs/IssuesTab.tsx` | Translate header to Spanish, remove `@file/@description` |
| M1 | Major | `github.service.test.ts` | Add rejection test for `openExternal` |
| M2 | Major | `src/pages/Projects/ProjectsPage.tsx` | Update stale header comment |
| M3 | Major | `src/pages/Session/NewSessionModal.tsx` | Remove stale header comment |
| m1 | Minor | `src/services/github.service.ts` | Rename `// ─── Shell ───` to `// ─── Apertura externa ───` |
