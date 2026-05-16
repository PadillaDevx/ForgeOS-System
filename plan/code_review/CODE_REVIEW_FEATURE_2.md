# Code Review — Feature 2: Phase 2A — Extract safeHandle<T> to Shared IPC Utility

**Reviewed by:** AI Code Review Agent  
**Date:** 2026-05-15  
**Branch:** `develop`  
**Commits reviewed:** `HEAD~1` → `HEAD` (plus prior commits that constitute the full feature)  
**Test result:** ✅ 204/204 tests passed (`npm run test -- --run`)

---

## Feature 2 Scope (as defined)

| # | Task | Status |
|---|------|--------|
| 1 | Create `electron/ipc/ipc.utils.ts` with `safeHandle<T>` exported | ✅ Done |
| 2 | Remove local `safeHandle` from `sessions.ipc.ts` | ✅ Done |
| 3 | Remove local `safeHandle` from `validation.ipc.ts` | ✅ Done |
| 4 | Remove local `safeHandle` from `validation-templates.ipc.ts` | ✅ Done |
| 5 | Add `import { safeHandle } from './ipc.utils'` in all 3 files | ✅ Done |
| 6 | Add test in `electron/ipc/__tests__/ipc.utils.test.ts` | ✅ Done |

---

## Test Suite Results

```
✓ electron/ipc/__tests__/ipc.utils.test.ts  (6 tests)
✓ All other test files
Test Files  12 passed (12)
Tests  204 passed (204)
Duration  1.01s
```

All tests pass. The 6 new tests in `ipc.utils.test.ts` provide solid coverage: synchronous
handler, async handler, `Error` thrown, non-`Error` thrown, `undefined` returned, `null` returned.

---

## 🔴 Critical Issues

### C1 — `ipc.utils.ts` file header and JSDoc are entirely in English

**File:** `electron/ipc/ipc.utils.ts` — lines 1–25

**Problem:**  
`ipc.utils.ts` is a **new file created by Feature 2**. Its file header and the JSDoc block for
`safeHandle<T>` are entirely in English:

```ts
/**
 * @file ipc.utils.ts
 * @description Shared utilities for Electron IPC handlers.
 * Provides a generic try/catch wrapper that normalises handler return values
 * into the canonical IpcResponse<T> shape used throughout the main process.
 *
 * @module electron/ipc/ipc.utils
 * @see src/types/ipc.types.ts — definition of IpcResponse
 */
...
/**
 * Wraps an async IPC handler function in try/catch, returning a normalised
 * IpcResponse<T> in both the success and error cases.
 *
 * @template T - The resolved value type returned by the handler.
 * @param fn - The handler logic to execute. May be synchronous or async.
 * @returns `{ success: true, data }` on success,
 *          `{ success: false, error }` when an exception is thrown.
 */
```

Per PLAN.md: *"Todo comentario en inglés debe traducirse al español"* and *"Cada archivo debe
iniciar con una cabecera que explique su responsabilidad."* Since this file was created by
Feature 2, the English documentation is a direct regression introduced in this feature.

**Expected format per project standard:**
```ts
/**
 * ipc.utils.ts
 *
 * Utilidad compartida para los handlers IPC del proceso principal.
 * Proporciona el wrapper genérico safeHandle<T> que normaliza los valores
 * de retorno al formato IpcResponse<T> usado en todo el proceso principal.
 */
...
/**
 * Envuelve la lógica de un handler IPC en try/catch y devuelve un
 * IpcResponse<T> normalizado en los dos casos: éxito y error.
 *
 * @param fn - Función a ejecutar. Puede ser síncrona o asíncrona.
 * @returns `{ success: true, data }` si fn resuelve con éxito;
 *          `{ success: false, error }` si fn lanza una excepción.
 */
```

---

### C2 — `ipc.utils.test.ts` file header is in English

**File:** `electron/ipc/__tests__/ipc.utils.test.ts` — lines 1–6

**Problem:**  
The new test file created by Feature 2 has its `@file` / `@description` JSDoc block in English:

```ts
/**
 * @file ipc.utils.test.ts
 * @description Unit tests for the shared safeHandle<T> utility in ipc.utils.ts.
 * Verifies that the wrapper correctly normalises successful return values and
 * thrown errors into the IpcResponse<T> shape.
 */
```

Per project standard, the file header comment must be in Spanish.

**Expected:**
```ts
/**
 * ipc.utils.test.ts
 *
 * Pruebas unitarias para la utilidad compartida safeHandle<T> de ipc.utils.ts.
 * Verifica que el wrapper normaliza correctamente los valores de retorno exitosos
 * y los errores lanzados al formato IpcResponse<T>.
 */
```

---

### C3 — `projects.ipc.ts` uses identical try/catch boilerplate that `safeHandle` was designed to eliminate

**File:** `electron/ipc/projects.ipc.ts` — lines 33–42, 51–59, 84–90, 123–130, 141–148, 160–167, 182–190

**Problem:**  
`projects.ipc.ts` contains **7 inline try/catch blocks** with the exact same pattern that
`safeHandle<T>` was designed to consolidate:

```ts
function handleListProjects(): IpcResponse<ProjectWithProgress[]> {
    try {
        const projects = listProjectsWithProgress()
        return { success: true, data: projects }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error listing projects',
        }
    }
}
```

This is structurally identical to:
```ts
return safeHandle(() => listProjectsWithProgress())
```

While `projects.ipc.ts` was not listed in the Feature 2 scope (the PLAN only identified 3 files
with local `safeHandle` copies), the fact that Feature 2's stated goal was to *"consolidate duplicated
error-handling boilerplate"* and `projects.ipc.ts` uses the same pattern means the refactoring is
**incomplete**. The utility was extracted but not consistently applied to all files where it is
immediately applicable.

Note: `auth.ipc.ts` also has 9 `try/catch` blocks, but its auth-flow logic is more complex
(additional catch-path side effects) and may not be directly replaceable with `safeHandle` without
behavioral analysis. `projects.ipc.ts`, however, is a straightforward candidate.

---

## 🟡 Medium Issues

### M1 — `ipc.utils.ts` uses non-standard JSDoc structure

**File:** `electron/ipc/ipc.utils.ts` — lines 1–9

**Problem:**  
The file uses `@module`, `@see`, and `@template` JSDoc tags, which are not part of the
PLAN.md documentation standard. The PLAN specifies a fixed format using plain prose:

```
/**
 * nombre-del-archivo
 *
 * [Qué hace en una o dos oraciones.]
 * [Con qué módulos se relaciona.]
 */
```

The `@module electron/ipc/ipc.utils` tag is redundant (file location implies the module path)
and the `@see src/types/ipc.types.ts — definition of IpcResponse` uses a path format that is
not a valid JSDoc `@see` value (which expects a type expression or URL).

**Required action:** Replace the non-standard JSDoc header with the plain-prose format specified
in PLAN.md.

---

### M2 — Inconsistent handler registration API across all three files touched by Feature 2

**Files:** `sessions.ipc.ts`, `validation.ipc.ts`, `validation-templates.ipc.ts`

**Problem:**  
Feature 2 modified all three IPC handler files but did not address — and may have preserved —
an inconsistency in how handlers are registered:

| File | Registration function | `ipcMain` source |
|---|---|---|
| `sessions.ipc.ts` | `registerSessionHandlers()` | Imported directly at top of file |
| `validation.ipc.ts` | `registerValidationIpc(ipcMainInstance: typeof ipcMain)` | Injected as argument |
| `validation-templates.ipc.ts` | `registerValidationTemplatesIpc(ipcMainInstance: typeof ipcMain)` | Injected as argument |

One file imports `ipcMain` at module scope and uses it directly; the other two accept `ipcMain`
as a dependency-injected argument. Passing `ipcMain` as a parameter is more testable (it can
be mocked), but `sessions.ipc.ts` bypasses this pattern. Per PLAN.md: *"Sin duplicación —
si algo se repite dos veces, se extrae."* The asymmetry should be standardized when touching
all three files.

**Note:** This inconsistency may have pre-existed Feature 2. However, Feature 2 was the first
opportunity to standardize it since all three files were being modified.

---

### M3 — Git history is confusing and inconsistent with the final implemented state

**Commits:** `36340f1` (HEAD), `bb0f590`, `dbec80d`

**Problem:**  
The `git diff HEAD~1` output shows the last commit (`36340f1 — refactor: rename internal and
handle for better clarity`) renaming `IpcHandler → ARestHandler` and
`registerIpcHandlers → registerIpcMainHandlers` in `ipc.utils.ts`, and updating the test to
verify `registerIpcMainHandlers`. However:

- The **current `ipc.utils.ts`** contains neither `ARestHandler` nor `registerIpcMainHandlers`
  — it only exports `safeHandle<T>`.
- The **current `ipc.utils.test.ts`** tests `safeHandle<T>`, not `registerIpcMainHandlers`.
- The commit message "rename internal and handle for better clarity" does not accurately
  describe the final state of the file.

This suggests the Feature 2 implementation evolved through intermediate states (a
`registerIpcHandlers`-based design was replaced by the `safeHandle`-based design), but the
commit history retains traces of the abandoned design. The result is a commit log that is
misleading and hard to audit.

Per PLAN.md rules: *"No modificar más de un archivo por mensaje — cambio a cambio, confirmando."*
Exploratory intermediate commits without meaningful history make the code harder to reason
about during future reviews.

---

### M4 — ESLint suppression in test file lacks a Spanish explanatory comment

**File:** `electron/ipc/__tests__/ipc.utils.test.ts` — line 33

**Problem:**  
The test file contains an ESLint suppression without a Spanish explanation:

```ts
// eslint-disable-next-line @typescript-eslint/only-throw-error
throw 'raw string error'
```

Per PLAN.md: eslint-disable comments must be *"replaced with an explicit Spanish comment
explaining the intent."*

**Expected:**
```ts
// Se lanza un string directamente para cubrir la rama de error no-Error de safeHandle
// eslint-disable-next-line @typescript-eslint/only-throw-error
throw 'raw string error'
```

---

## 🔵 Minor Issues

### m1 — Test `it()` description strings are in English

**File:** `electron/ipc/__tests__/ipc.utils.test.ts` — lines 12–52

**Problem:**  
All six `it()` descriptions are in English:

```ts
it('returns { success: true, data } when the handler resolves', ...)
it('returns { success: true, data } for async handlers', ...)
it('returns { success: false, error } when the handler throws an Error', ...)
it('returns { success: false, error: "Unknown error" } when a non-Error is thrown', ...)
it('returns { success: true, data: undefined } when the handler returns undefined', ...)
it('propagates null as a valid data value', ...)
```

While `it()` strings are not code comments, they serve as documentation and are the most
visible output in test failure reports. Per the project's spirit of Spanish-first documentation,
these should be translated.

**Example correction:**
```ts
it('devuelve { success: true, data } cuando el handler resuelve correctamente', ...)
it('devuelve { success: false, error } cuando el handler lanza un Error', ...)
```

---

### m2 — `safeHandle<T>` not covered by tests for `Promise.reject()` (rejected Promise, not throw)

**File:** `electron/ipc/__tests__/ipc.utils.test.ts`

**Problem:**  
The 6 tests cover:
- Sync value return ✅
- Async value return ✅
- `throw new Error(...)` ✅
- `throw 'raw string'` ✅
- Return `undefined` ✅
- Return `null` ✅

Missing: a handler that returns a **rejected Promise** (`async () => { return Promise.reject(new Error('async rejection')) }`) rather than an explicit `throw`. Although `await` inside `safeHandle` will cause the rejection to propagate to the `catch`, this path is logically distinct and worth verifying explicitly.

---

### m3 — `validation.ipc.ts` section separator comments are in English

**File:** `electron/ipc/validation.ipc.ts` — lines 40, 73, 127

```ts
// ─── Phases ─────────────────────────────────────────────────────────────────
// ─── Items ───────────────────────────────────────────────────────────────────
```

These pre-existing section separators are in English and were not updated by Feature 2 when
the file was modified. Per project standard: all inline comments must be in Spanish.

**Expected:**
```ts
// ─── Fases ───────────────────────────────────────────────────────────────────
// ─── Ítems ───────────────────────────────────────────────────────────────────
```

Note: this pre-existed Feature 2 but the file was touched, making it a missed opportunity
to apply the project standard.

---

## Summary

| Severity | Count | Issues |
|---|---|---|
| 🔴 Critical | 3 | C1 (English docs in ipc.utils.ts), C2 (English docs in test), C3 (projects.ipc.ts not migrated) |
| 🟡 Medium | 4 | M1 (non-standard JSDoc), M2 (inconsistent registration API), M3 (confusing git history), M4 (ESLint comment in English) |
| 🔵 Minor | 3 | m1 (English test strings), m2 (rejected Promise not tested), m3 (English separators in validation.ipc.ts) |

**Core implementation quality:** The `safeHandle<T>` function itself is correctly implemented,
well-typed, and handles the `Error` vs. non-`Error` distinction properly. The import consolidation
across the 3 specified files is complete and the tests provide meaningful coverage. The critical
issues are documentation compliance and the incomplete scope of the refactoring (C3).

**Blocking for merge:** C1, C2, and C3 must be resolved before this feature can be considered
complete per the project's own refactoring standards.
