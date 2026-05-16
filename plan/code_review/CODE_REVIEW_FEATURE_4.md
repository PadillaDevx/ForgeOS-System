# Code Review — Feature 4: Phase 3A — Create `auth.service.ts`

**Date:** 2026-05-15
**Reviewer:** GitHub Copilot
**Branch:** `feat/projects-db-layer` (uncommitted working tree)
**Files reviewed:**
- `src/services/auth.service.ts` _(new)_
- `src/services/__tests__/auth.service.test.ts` _(new)_
- `src/App.tsx` _(modified)_
- `src/components/Layout/TopBar.tsx` _(modified)_
- `src/pages/Auth/AuthPage.tsx` _(modified)_

---

## Summary

Feature 4 creates `src/services/auth.service.ts` as the single legal caller of all auth-related IPC bridge functions, then updates `App.tsx`, `TopBar.tsx`, and `AuthPage.tsx` to consume the new service. The delegation pattern is correct, all 9 IPC functions are wrapped, the 14 unit tests cover the required paths, and **zero auth IPC calls leak into UI components**. The service layer boundary is enforced for auth.

The primary concern is **documentation language**: all three modified UI files retained their English file headers and English JSDoc/inline comments. This violates the project standard established in previous features. Additionally, the test file header uses non-standard `@file` + `@description` JSDoc tags instead of the plain-text format required by the plan.

---

## Critical Issues

### C1 — `auth.service.test.ts`: Non-standard JSDoc tags in file header

**File:** [src/services/__tests__/auth.service.test.ts](../../src/services/__tests__/auth.service.test.ts)

**Current:**
```ts
/**
 * @file auth.service.test.ts
 * @description Tests unitarios del servicio de autenticación.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente.
 */
```

**Required** (project standard from PLAN.md — plain text, no tags):
```ts
/**
 * auth.service.test.ts
 *
 * Tests unitarios del servicio de autenticación.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente.
 */
```

**Reason:** The `@file` and `@description` tags are non-standard per the project documentation format. This was previously caught and corrected in Feature 2 (C1+M1 for `ipc.utils.ts`). The same rule applies here.

---

### C2 — `App.tsx`: File header and all JSDoc remain in English

**File:** [src/App.tsx](../../src/App.tsx)

Feature 4 modifies `App.tsx` but leaves the entire file's documentation in English. The project standard requires Spanish on every touched file.

**Current file header (English):**
```ts
/**
 * @file App.tsx
 * @description Root application component. Sets up React Router v6 routing
 * with protected routes and the main AppShell layout.
 */
```

**Required (Spanish, no tags):**
```ts
/**
 * App.tsx
 *
 * Componente raíz de la aplicación. Configura el enrutamiento de React Router v6
 * con rutas protegidas y el layout principal AppShell.
 */
```

**Current `AuthInitializer` JSDoc (English):**
```ts
/**
 * Restores the auth session from the stored token on app mount.
 */
```
**Required (Spanish):**
```ts
/**
 * Restaura la sesión de autenticación a partir del token almacenado al montar la app.
 */
```

**Current `ProtectedRoute` JSDoc (English):**
```ts
/**
 * Redirects to auth page if the user is not authenticated.
 */
```
**Required (Spanish):**
```ts
/**
 * Redirige a la página de autenticación si el usuario no está autenticado.
 */
```

**Also applies to two inline comments inside `AuthInitializer` (English):**
```ts
// Token exists — validate it by fetching user
// Token invalid or network error — stay on auth page
```
**Required (Spanish):**
```ts
// Token existe — validarlo obteniendo el perfil del usuario
// Token inválido o error de red — permanecer en la página de autenticación
```

---

### C3 — `TopBar.tsx`: File header and component JSDoc remain in English

**File:** [src/components/Layout/TopBar.tsx](../../src/components/Layout/TopBar.tsx)

**Current file header (English):**
```ts
/**
 * @file TopBar.tsx
 * @description Global top bar — search, language toggle, theme toggle,
 * notifications and user avatar. Sits above every authenticated route.
 */
```
**Required (Spanish, no tags):**
```ts
/**
 * TopBar.tsx
 *
 * Barra superior global — búsqueda, cambio de idioma, cambio de tema,
 * notificaciones y avatar de usuario. Se muestra sobre todas las rutas autenticadas.
 */
```

**Current component JSDoc (English):**
```ts
/**
 * TopBar — fixed application top bar used by AppShell.
 */
```
**Required (Spanish):**
```ts
/**
 * TopBar — barra superior fija de la aplicación, utilizada por AppShell.
 */
```

---

### C4 — `AuthPage.tsx`: File header remains in English

**File:** [src/pages/Auth/AuthPage.tsx](../../src/pages/Auth/AuthPage.tsx)

**Current file header (English):**
```ts
/**
 * @file AuthPage.tsx
 * @description GitHub OAuth device flow authentication page.
 * Guides the user through the device authorization process:
 * 1. Request device code from GitHub
 * 2. Display user code for entry at github.com/login/device
 * 3. Poll for token completion
 * 4. On success, fetch user profile and redirect to app
 */
```
**Required (Spanish, no tags):**
```ts
/**
 * AuthPage.tsx
 *
 * Página de autenticación mediante el flujo OAuth de dispositivo de GitHub.
 * Guía al usuario a través del proceso de autorización:
 * 1. Solicitar el código de dispositivo a GitHub
 * 2. Mostrar el código de usuario para introducirlo en github.com/login/device
 * 3. Consultar el token hasta que el usuario complete la autorización
 * 4. Al completar, obtener el perfil de usuario y redirigir a la app
 */
```

---

## Major Issues

### M1 — `auth.service.ts`: `@file` tag is non-standard

**File:** [src/services/auth.service.ts](../../src/services/auth.service.ts)

The service file header uses `@file` but not `@description`, which is an inconsistent middle ground. The project format uses no JSDoc tags in file headers.

**Current:**
```ts
/**
 * @file auth.service.ts
 *
 * Servicio de autenticación para la capa de renderizado.
 * ...
 */
```

**Required:**
```ts
/**
 * auth.service.ts
 *
 * Servicio de autenticación para la capa de renderizado.
 * ...
 */
```

Only the `@file` line needs to be removed; the Spanish prose is correct.

---

### M2 — Test coverage asymmetry: 5 of 9 functions have no error path test

**File:** [src/services/__tests__/auth.service.test.ts](../../src/services/__tests__/auth.service.test.ts)

Functions with both happy and error path tests: `startDeviceFlow`, `pollDeviceFlow`, `switchProfile`, `getGitHubUser` (4/9).

Functions with **only** a happy path test: `saveToken`, `loadToken` (only null case), `logout`, `listProfiles`, `deleteProfile` (5/9).

For a delegation-only service, the error path is the most important path to test — it verifies that failures are not swallowed. At minimum, `saveToken`, `logout`, and `listProfiles` should have a corresponding `fail('...')` case.

**Example fix for `saveToken`:**
```ts
it('saveToken propaga el error del IPC', async () => {
    vi.mocked(ipc.saveToken).mockResolvedValue(fail('storage_error'))

    const result = await authService.saveToken('token', 'login')

    expect(result.success).toBe(false)
})
```

---

## Minor Issues

### m1 — 11 files with direct `ipc.bridge` imports remain in the codebase

**Out of scope for Feature 4** — will be addressed in Features 5–8. Documented here for awareness.

Remaining violations (not auth-related):
```
src/components/validation/TemplatesModal.tsx       → Feature 6
src/components/validation/PhaseCard.tsx            → Feature 6
src/pages/Metrics/MetricsPage.tsx                  → Feature 8
src/pages/Repos/ReposPage.tsx                      → Feature 7
src/pages/Projects/tabs/GeneralTab.tsx             → Feature 5
src/pages/Projects/tabs/ValidationTab.tsx          → Feature 6
src/pages/Projects/tabs/GitHubTab.tsx              → Feature 7
src/pages/Projects/tabs/SessionsTab.tsx            → Feature 5/8
src/pages/Projects/tabs/IssuesTab.tsx              → Feature 7
src/pages/Projects/ProjectsPage.tsx                → Feature 5
src/pages/Projects/ProjectDetailPage.tsx           → Feature 5
src/pages/Dashboard/DashboardPage.tsx              → Feature 8
src/pages/History/HistoryPage.tsx                  → Feature 8
src/pages/GitHubProject/GitHubProjectPage.tsx      → Feature 7
src/pages/Session/NewSessionModal.tsx              → Feature 6
```

`src/services/github.service.ts` and `src/services/session.service.ts` are legal callers — services importing `ipc.bridge` is expected.

---

## What Is Correct

- **Architecture:** `auth.service.ts` is the sole caller of all 9 auth IPC functions. Zero auth IPC calls found outside the service (Task 4.5 fully satisfied).
- **Signatures:** All 9 exported functions match the IPC bridge signatures exactly, including the two-parameter `saveToken(token, login)`.
- **Return types:** All return types are fully typed with `IpcResponse<T>` and concrete generic parameters.
- **Spanish JSDoc in `auth.service.ts`:** All 9 function JSDoc blocks are in Spanish with correct `@param` and `@returns` tags. Content is accurate.
- **Consumer updates:** `App.tsx` (2 calls), `TopBar.tsx` (1 call), `AuthPage.tsx` (7 calls) — all 10 call sites replaced correctly, no behavior change.
- **Behavioral equivalence:** The diff confirms a pure import swap — no logic was added or removed at the call sites.
- **Test structure:** Mock setup with `vi.mock` before import is correct for Vitest ESM mocking. `beforeEach(() => vi.clearAllMocks())` ensures test isolation.
- **Test count:** 14 tests covering all 9 functions (14/14 declared in TASKS.md).
- **ipc.bridge not imported by UI components (Feature 4 scope):** `App.tsx`, `TopBar.tsx`, `AuthPage.tsx` no longer import `ipc.bridge` directly.

---

## Issues by File

| File | Critical | Major | Minor |
|------|----------|-------|-------|
| `auth.service.ts` | — | M1 (@file tag) | — |
| `auth.service.test.ts` | C1 (non-standard tags) | M2 (missing error tests) | — |
| `App.tsx` | C2 (English docs) | — | — |
| `TopBar.tsx` | C3 (English docs) | — | — |
| `AuthPage.tsx` | C4 (English docs) | — | — |
| Architecture-wide | — | — | m1 (remaining violations, out of scope) |

---

## Required Fixes Before Passing

1. **C1** — Remove `@file` and `@description` from `auth.service.test.ts` header; use plain text format.
2. **C2** — Translate `App.tsx` file header, `AuthInitializer` JSDoc, `ProtectedRoute` JSDoc, and 2 inline comments to Spanish.
3. **C3** — Translate `TopBar.tsx` file header and `TopBar` component JSDoc to Spanish; remove `@file`/`@description` tags.
4. **C4** — Translate `AuthPage.tsx` file header to Spanish; remove `@file`/`@description` tags.
5. **M1** — Remove `@file` tag from `auth.service.ts` header (content is already correct Spanish).
6. **M2** — Add error path tests for `saveToken`, `logout`, and `listProfiles`.

---

## Test Results

```
npm run test -- --run
```

```
 Test Files  14 passed (14)
      Tests  247 passed (247)
   Duration  1.08s
```

**All 247 tests pass.** Feature 4 added 14 new tests (`auth.service.test.ts`) on top of the previous baseline of 233. No regressions introduced by the import swaps in `App.tsx`, `TopBar.tsx`, or `AuthPage.tsx`.
