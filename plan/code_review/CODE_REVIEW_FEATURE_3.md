# Code Review — Feature 3: Phase 2B — Extract Time Utilities

**Date:** 2026-05-15
**Reviewer:** GitHub Copilot (Claude Sonnet 4.6)
**Scope:** `src/utils/time.utils.ts` (new), `src/utils/__tests__/time.utils.test.ts` (new),
`src/hooks/useTimer.ts`, `src/pages/Dashboard/DashboardPage.tsx`,
`src/pages/Metrics/MetricsPage.tsx`, `src/pages/Projects/tabs/GeneralTab.tsx`,
`src/pages/Repos/ReposPage.tsx`

---

## Test Results

```
Test Files  13 passed (13)
     Tests  226 passed (226)       ← 22 new tests in time.utils.test.ts
  Duration  ~1s
```

All tests pass. ✅

---

## Summary

The extraction is structurally correct: the three shared functions (`formatStopwatch`,
`formatDuration`, `formatRelativeTime`) are well-designed, all private copies have been
removed, and the test coverage is thorough. However, two behavioral regressions were
introduced when the consolidated `formatDuration` silently dropped an "exact-hour" branch
that existed in the originals, and when `ReposPage`'s concept of `"today"` was replaced by
minute/hour granularity. Additionally, all five modified files retain English file headers,
which violates the project's Spanish documentation standard.

---

## Critical Issues (C) — Must Fix Before Merge

### C1 — `formatDuration` regresses exact-hour output in DashboardPage and MetricsPage

**Affected files:** `src/utils/time.utils.ts`, `src/pages/Dashboard/DashboardPage.tsx`,
`src/pages/Metrics/MetricsPage.tsx`

**Root cause:** The three original implementations were labelled "same logic" in the task
spec, but they were subtly different:

| Source | Exact-hour branch | Output for `3 600 000 ms` |
|---|---|---|
| `DashboardPage.formatHm` | `if (m === 0) return \`${h}h\`` | `"3h"` |
| `MetricsPage.formatMs` | `if (minutes === 0) return \`${hours}h\`` | `"3h"` |
| `GeneralTab.formatTime` | *(none)* | `"3h 0m"` |
| `time.utils.formatDuration` *(new)* | *(none)* | `"3h 0m"` |

The new `formatDuration` faithfully reproduces `GeneralTab`'s logic, but regresses
`DashboardPage` and `MetricsPage`, where "today time" and "total time" KPI cards now
display `"2h 0m"` instead of `"2h"` for exact-hour values.

The regression was canonized in the test suite — `it('formatea exactamente 1 hora como "1h 0m"')` documents the new behavior rather than the original.

**Fix:** Add the missing branch to `formatDuration`:

```ts
export function formatDuration(ms: number): string {
    if (ms <= 0) return '0m'
    const totalMin = Math.floor(ms / 60000)
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    if (h === 0) return `${m}m`
    if (m === 0) return `${h}h`          // ← restore the suppressed branch
    return `${h}h ${m}m`
}
```

Update the affected test: `expect(formatDuration(3600000)).toBe('1h')`.

---

### C2 — `ReposPage` loses `"today"` label; behavior diverges from original

**Affected file:** `src/pages/Repos/ReposPage.tsx`

The old private `formatRelativeTime` in `ReposPage` used **day** granularity and returned
the string `"today"` for repositories pushed within the current calendar day:

```ts
// old (ReposPage)
const days = Math.floor(diff / (1000 * 60 * 60 * 24))
if (days === 0) return 'today'
if (days === 1) return '1d'
```

The new shared `formatRelativeTime` uses **minute** granularity and has no concept of
"today":

```ts
// new (time.utils)
if (min < 1) return 'now'
if (min < 60) return `${min}m`
const h = Math.floor(min / 60)
if (h < 24) return `${h}h`
```

A repository pushed 4 hours ago previously showed `"today"` in the repo listing; it now
shows `"4h"`. This is a UX regression that violates the plan rule *"No cambiar
funcionalidad — solo estructura y legibilidad"*.

The `DashboardPage`'s old `relativeTime` (which also used minute granularity) is **not**
affected by this issue — its original behavior aligns with the new utility.

**Fix options (choose one):**
1. Keep the shared `formatRelativeTime` and pass an option flag:
   `formatRelativeTime(iso, { granularity: 'days' })` — adds complexity.
2. Restore the day-granularity behavior as the canonical implementation in `time.utils.ts`
   and accept coarser output in `DashboardPage` (hours → days, same day → "today").
3. Keep the fine-granularity shared function and add a second exported helper
   `formatRelativeDays(iso)` for repo-card contexts (simple, zero overhead).

Option 3 is the cleanest split without breaking either caller.

---

## Major Issues (M) — Should Fix

### M1 — `useTimer.ts` file header is in English

**File:** `src/hooks/useTimer.ts`

```ts
/**
 * @file useTimer.ts
 * @description Custom hook for managing a stopwatch timer.
 * Tracks elapsed time with start/pause/resume/reset controls.
 * Timer does NOT persist between app sessions (resets on close).
 */
```

Feature 3 modified this file. Project standard requires Spanish-language file headers and
JSDoc. The header must be rewritten in Spanish before the feature commit.

**Expected form:**

```ts
/**
 * useTimer.ts
 *
 * Hook personalizado para gestionar un cronómetro de sesión de trabajo.
 * Expone controles de inicio, pausa, reanudación y reinicio.
 * El tiempo transcurrido se persiste en el store de sesión; no sobrevive reinicios de la app.
 */
```

---

### M2 — `DashboardPage.tsx` file header is in English

**File:** `src/pages/Dashboard/DashboardPage.tsx`

```ts
/**
 * @file DashboardPage.tsx
 * @description Main dashboard — greeting, KPI cards, active repos & recent issues.
 */
```

Must be translated to Spanish following the project standard.

---

### M3 — `MetricsPage.tsx` file header is in English

**File:** `src/pages/Metrics/MetricsPage.tsx`

```ts
/**
 * @file MetricsPage.tsx
 * @description Analytics dashboard — smooth area chart, repo donut, and
 * weekly productivity heatmap.
 */
```

Must be translated to Spanish.

---

### M4 — `ReposPage.tsx` file header is in English

**File:** `src/pages/Repos/ReposPage.tsx`

```ts
/**
 * @file ReposPage.tsx
 * @description GitHub repositories listing page — Moss Code Studio design.
 * Search, language/last-push/most-recent/stars filters, card grid.
 */
```

Must be translated to Spanish.

---

### M5 — `GeneralTab.tsx` file header is in English

**File:** `src/pages/Projects/tabs/GeneralTab.tsx`

```ts
/**
 * @file GeneralTab.tsx
 * @description General info tab for a project. Shows metadata in view mode
 * and switches to an edit form on demand. Includes an inline archive action
 * without using window.confirm().
 */
```

Must be translated to Spanish.

---

## Minor Issues (m)

### m1 — Orphan double blank line in `useTimer.ts` (lines 23–24)

After removing the `formatMs` function and its JSDoc block, two consecutive blank lines were
left where the function previously ended and the next JSDoc block begins. A single blank
line is the project convention.

```ts
// current (two blank lines between interface and JSDoc):
    formattedTime: string
}


/**
 * useTimer — manages a running stopwatch using setInterval.

// expected (one blank line):
    formattedTime: string
}

/**
 * useTimer — manages a running stopwatch using setInterval.
```

---

### m2 — `formatStopwatch` has no guard for negative input

`formatStopwatch(-1000)` produces `"-1:-1:-1"` because `Math.floor` of negative values
propagates into `pad`. The function is only called with `elapsedMs` from the session store,
which is always ≥ 0, so the practical risk is zero. A guard or a note in the JSDoc
(`@param ms - Tiempo en milisegundos (≥ 0)`) — already present — is sufficient.
No code change required unless a future caller passes arbitrary input.

---

## What Is Done Well ✅

| Area | Assessment |
|---|---|
| `time.utils.ts` — Spanish file header and per-function JSDoc | Excellent |
| `time.utils.ts` — `@param` / `@returns` with inline examples | Excellent |
| Test file header and describe/it blocks in Spanish | Excellent |
| 22 tests — zero input, typical values, boundary cases, null/undefined | Thorough |
| All 226 tests pass | ✅ |
| Private function copies fully removed (grep confirms zero remaining) | ✅ |
| Import paths correct in all 5 consuming files | ✅ |
| `formatRelativeTime` correctly extended with months/years (DashboardPage improvement) | ✅ |
| Task 3.7 (grep verification) documented as completed | ✅ |

---

## Required Actions Before Passing Code Review

1. **Fix C1** — add `if (m === 0) return \`${h}h\`` to `formatDuration`; update the
   `"1h 0m"` test to `"1h"`.
2. **Fix C2** — restore day-granularity / `"today"` behavior for `ReposPage` (preferred:
   add `formatRelativeDays` to `time.utils.ts` and use it in `ReposPage`).
3. **Fix M1–M5** — translate file headers of `useTimer.ts`, `DashboardPage.tsx`,
   `MetricsPage.tsx`, `ReposPage.tsx`, and `GeneralTab.tsx` to Spanish.
4. **Fix m1** — remove the extra blank line in `useTimer.ts` (lines 23–24).

---

*Code review status: ❌ CHANGES REQUESTED (2 critical, 5 major, 1 minor)*
