# Code Review — Feature 8: Metrics Dashboard

**Date:** 2026-05-14  
**Reviewer:** GitHub Copilot  
**Scope:** `src/components/ui/MetricCard.tsx`, `src/components/ui/BarChart.tsx`, `src/pages/Metrics/MetricsPage.tsx`  
**Context:** `src/types/session.types.ts` (MetricsData), `src/services/ipc.bridge.ts`

---

## Checklist

| Criterion | Status |
|-----------|--------|
| TypeScript strict — zero `any` | ✅ PASS |
| SVG BarChart accessible (`aria-label`, empty fallback) | ✅ FIXED |
| Error / loading / empty states handled | ✅ PASS |
| `getAllMetrics` IPC with try/catch | ✅ PASS |
| `formatMs` correct | ✅ PASS |
| No hardcoded Spanish strings | ✅ PASS |

---

## TypeScript Check

```
npm run typecheck → 0 errors, 0 warnings
```

---

## Findings

### [MEDIUM] `BarChart.tsx` — Missing `role` on `aria-label` container (FIXED)

**File:** `src/components/ui/BarChart.tsx`  
**Severity:** Medium — WCAG 2.1 failure (1.3.1 Info and Relationships)

`aria-label` on a generic `<div>` is ignored by screen readers without an explicit ARIA role. The SVG was correctly marked `aria-hidden="true"`, but the container needed `role="img"` to make the label accessible.

**Fix applied:**
```tsx
// Before
<div className="w-full" aria-label="Bar chart">

// After
<div className="w-full" role="img" aria-label="Bar chart">
```

---

### [LOW] `MetricsPage.tsx` — Repo progress bars lacking ARIA attributes (FIXED)

**File:** `src/pages/Metrics/MetricsPage.tsx`  
**Severity:** Low — Screen readers could not convey progress bar semantics.

Progress bar `<div>` elements representing time share per repository had no `role`, `aria-valuenow`, `aria-valuemin`, or `aria-valuemax`.

**Fix applied:**
```tsx
// Before
<div
  className="h-1 rounded-full bg-evergreen-accent-bright transition-all"
  style={{ width: `${Math.min(pct, 100)}%` }}
/>

// After
<div
  role="progressbar"
  aria-valuenow={Math.round(pct)}
  aria-valuemin={0}
  aria-valuemax={100}
  aria-label={`${repo.repo_name} time share`}
  className="h-1 rounded-full bg-evergreen-accent-bright transition-all"
  style={{ width: `${Math.min(pct, 100)}%` }}
/>
```

---

## No-Issue Items

### `MetricCard.tsx`
- Clean presentational component, fully typed.
- No `any`, no Spanish strings, no side effects.

### `MetricsPage.tsx` — IPC / Error handling
- `getAllMetrics()` wrapped in `try/catch` inside `useEffect`.
- Three separate UI branches for loading, error, and empty states.
- `IpcResponse.success` and `IpcResponse.error` checked correctly.

### `MetricsPage.tsx` — `formatMs`
- Correctly handles `0ms` → `"0m"`, minutes-only, hours-only, and `h m` compound.
- Edge case: values < 1 minute (e.g., 30 000 ms) display as `"0m"` — acceptable for
  the session-level granularity of this dashboard.

### `MetricsPage.tsx` — String literals
- All user-visible strings are English (`"Total time"`, `"Today"`, `"Active repos"`,
  `"Weekly Activity"`, `"Time by Repository"`, `"Repositories"`).
- Day abbreviations use `DAY_LABELS` record indexed by SQLite `strftime('%w')`.

### `ipc.bridge.ts` — `getAllMetrics`
- Explicit `Promise<IpcResponse<MetricsData>>` return type.
- Uses `getApi()` guard that throws if called outside Electron renderer.

---

## Infrastructure Fix

**Issue:** `better-sqlite3` native bindings were compiled for a different Node.js ABI.  
**Fix:** Ran `npm rebuild better-sqlite3` to recompile for Node.js 24.11.0.  
**Result:** All 42 tests pass (3 suites: db queries, ipc, auth store).

---

## Test Results

```
✓ src/store/__tests__/auth.store.test.ts  (6 tests)
✓ electron/ipc/__tests__/ipc.test.ts     (10 tests)
✓ electron/db/__tests__/queries.test.ts  (26 tests)
────────────────────────────────────────
  Test Files: 3 passed
       Tests: 42 passed
```

---

## Summary

2 issues fixed (1 medium, 1 low) — both accessibility-related.  
No TypeScript errors. All tests passing. Feature 8 is production-ready.
