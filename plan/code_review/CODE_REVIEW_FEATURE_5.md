# Code Review - Feature 5: Repos & Issues

## Summary

TypeScript typecheck passes cleanly (0 errors). The overall architecture is solid: thin service layer,
clean IPC bridge delegation, and correct React Router `location.state` usage for passing repo data between pages.
The most significant problems are a missing `try/catch` in the async hook (causes infinite spinner on throw),
dead code from a misunderstanding of how `useGitHub` is instantiated, missing label color validation,
and accessibility gaps in focus management and `aria-label` coverage.

---

## Critical Issues

### C1 — `loadRepos` / `loadIssues` have no `try/catch`: spinner freezes on throw
**File:** `src/hooks/useGitHub.ts` — `loadRepos` (line 41) and `loadIssues` (line 55)

Both `useCallback` handlers `await` the IPC call without wrapping it in `try/catch`. The IPC bridge
`getApi()` throws a plain `Error` if `window.electronAPI` is unavailable:

```typescript
// ipc.bridge.ts
function getApi(): ElectronAPI {
  if (!window.electronAPI) {
    throw new Error('electronAPI is not available…')
  }
  return window.electronAPI
}
```

If this throws, execution jumps out of `loadRepos` before `setIsLoadingRepos(false)` is reached.
The loading spinner enters an infinite state with no error message shown to the user.

```typescript
// Current (broken on throw)
const loadRepos = useCallback(async () => {
  setIsLoadingRepos(true)
  setReposError(null)
  const result = await fetchUserRepos()   // ← throws, skips everything below
  setIsLoadingRepos(false)                // ← never called
  // ...
}, [])
```

The fix requires wrapping in `try/catch` and calling `setIsLoadingRepos(false)` in a `finally` block
(or resetting in the catch path) and writing to `setReposError` / `setIssuesError`.

---

### C2 — `selectRepo(repo)` in `ReposPage.handleSelectRepo` is dead code (state isolation misunderstanding)
**File:** `src/pages/Repos/ReposPage.tsx` — `handleSelectRepo` (line ~110)

`useGitHub()` is not a shared context — every component that calls it receives an **independent hook instance**
with its own local state. `ReposPage` and `IssuesPage` each instantiate separate copies.

```typescript
// ReposPage.tsx
const handleSelectRepo = (repo: GitHubRepo): void => {
  selectRepo(repo)  // ← updates ReposPage's private hook copy
  navigate(`/repos/${repo.owner.login}/${repo.name}/issues`, { state: { repo } })
  // ↑ immediately unmounts ReposPage, discarding its hook state
}
```

The `selectRepo(repo)` call sets `selectedRepo` in a hook instance that is about to be destroyed.
`IssuesPage` creates a brand-new `useGitHub()` instance where `selectedRepo` is `null`.
The repo data reaches `IssuesPage` correctly — but only via `location.state`, not via the hook.
The `selectRepo` call here is entirely wasted.

The same misunderstanding applies in `IssuesPage`'s `useEffect`:

```typescript
// IssuesPage.tsx — useEffect
selectRepo(repo)       // ← resets issues/issuesError in a fresh hook instance
                       //   that already has those values as initial state
```

This is harmless (just redundant) in `IssuesPage` but shows the same conceptual confusion about shared state.

---

## Medium Issues

### M1 — `ROUTES.ISSUES` constant is never used for navigation; hardcoded path strings can drift
**Files:** `src/constants/routes.constants.ts`, `src/pages/Repos/ReposPage.tsx`

```typescript
// routes.constants.ts
ISSUES: '/repos/:owner/:repo/issues',

// ReposPage.tsx — actual navigation
navigate(`/repos/${repo.owner.login}/${repo.name}/issues`, { state: { repo } })
```

`ROUTES.ISSUES` serves only as a route pattern in `App.tsx`. All navigation to the issues page uses a
manually constructed string. If the route pattern changes (e.g., adding a query param or changing segment
names), the `navigate()` call will silently diverge. A path-builder helper would close this gap:

```typescript
// e.g., buildIssuesPath(owner: string, repo: string): string
// => `/repos/${owner}/${repo}/issues`
```

---

### M2 — `isCached` state is not reset on failed refetch
**File:** `src/hooks/useGitHub.ts` — `loadRepos`

On success: `setIsCached(result.cached === true)` — correct.
On failure: `setIsCached` is not called. If the previous load was cached (`isCached === true`) and the
next load fails, `isCached` remains `true`. The yellow "Showing cached data" banner stays visible even
though the error state is now dominant, which is confusing.

---

### M3 — `LabelBadge` does not validate `label.color` before parsing
**File:** `src/pages/Issues/IssuesPage.tsx` — `LabelBadge` (line ~21)

```typescript
const bgColor = `#${label.color}`
const r = parseInt(label.color.slice(0, 2), 16)
const g = parseInt(label.color.slice(2, 4), 16)
const b = parseInt(label.color.slice(4, 6), 16)
const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
const textColor = luminance > 0.5 ? '#000000' : '#ffffff'
```

`GitHubLabel.color` is typed as `string` with no length/format constraint. Edge cases:
- **Color shorter than 6 chars** (e.g., `"abc"`): `slice(4, 6)` returns `""`, `parseInt("", 16)` → `NaN`.
  `luminance` becomes `NaN`, `NaN > 0.5` is `false` → text color defaults to `#ffffff` silently.
  This may produce invisible white text on a light badge background.
- **CSS injection risk via `style` prop**: Low/none. React's `style={{ backgroundColor: bgColor }}`
  assigns the value directly to `element.style.backgroundColor`, which the browser parses as a CSS color
  value. This cannot break out of the property or inject arbitrary CSS. No XSS vector here.

The fix is a lightweight guard before rendering:
```typescript
const isValidColor = /^[0-9a-fA-F]{6}$/.test(label.color)
```
Use a fallback color (e.g., `#888888`) when the value is not a valid 6-char hex.

---

### M4 — Race condition: concurrent `loadRepos` / `loadIssues` calls with no cancellation
**File:** `src/hooks/useGitHub.ts`

There is no AbortController, flag, or request deduplication. If the user clicks "Refresh" twice quickly,
two IPC calls are in-flight simultaneously. Both update `repos`/`issues` state on completion — the slower
response wins, potentially showing stale data. More critically, if the component unmounts while a fetch
is in-progress (navigate away mid-fetch), setState is called on an unmounted tree.

React 18 no longer throws on this, but the state update is silently dropped and the loading flag remains
`true` in the now-discarded instance. No memory leak occurs because the hook instance is GC'd, but the
pattern is fragile. Adding a `let cancelled = false` flag in the effect or moving to an `AbortController`
(once IPC supports it) would prevent both races.

---

### M5 — Refresh in `ReposPage` provides no visual feedback when repos are already loaded
**File:** `src/pages/Repos/ReposPage.tsx` (line ~204)

```typescript
{isLoadingRepos && repos.length === 0 && (
  <div>  {/* spinner */}  </div>
)}
```

The full-page spinner only renders on the initial empty load. On a refresh (repos already populated),
`repos.length > 0` so the spinner never appears. Only the small rotating icon on the refresh button
provides visual feedback. This is acceptable as a design choice, but the condition should be intentional
and documented; it currently reads as an oversight.

---

## Minor Issues

### m1 — Search input missing `aria-label`
**File:** `src/pages/Repos/ReposPage.tsx`

```tsx
<input
  type="search"
  placeholder="Search repositories…"
  // ← no aria-label
```

`placeholder` text is not reliably announced by all screen readers as a label. Add `aria-label="Search repositories"`.

---

### m2 — Back button in `IssuesPage` has `focus:outline-none` without a replacement focus style
**File:** `src/pages/Issues/IssuesPage.tsx`

```tsx
<button
  className="rounded p-1 text-evergreen-muted … focus:outline-none"
  aria-label="Back to repositories"
>
```

`focus:outline-none` removes the browser's default focus ring with no Tailwind `focus:ring-*` replacement.
This button is invisible to keyboard users who rely on focus indicators. Compare with `RepoCard` and the
refresh button in `ReposPage`, which correctly add `focus:ring-2 focus:ring-evergreen-accent-bright`.

---

### m3 — "Start" button in `IssueRow` has no contextual `aria-label`
**File:** `src/pages/Issues/IssuesPage.tsx`

```tsx
<button onClick={() => onStartSession(issue)} className="…">
  Start
</button>
```

A screen reader announces this as simply "Start" with no indication of which issue it acts on.
Suggested: `aria-label={`Start session for issue #${issue.number}`}`.

---

### m4 — Cached data banner lacks `role="status"` and error message lacks `role="alert"`
**File:** `src/pages/Repos/ReposPage.tsx`, `src/pages/Issues/IssuesPage.tsx`

The yellow "Showing cached data" banner and the red error paragraphs are rendered as plain `div`/`p`
elements. Screen readers will not proactively announce dynamic changes to these elements unless they carry
`role="status"` (polite, for cache notice) or `role="alert"` (assertive, for errors).

---

### m5 — `repo.full_name.split('/')` silently does nothing on malformed data
**File:** `src/pages/Issues/IssuesPage.tsx` — `useEffect` and the "Retry" button handler

```typescript
const [owner, repoName] = repo.full_name.split('/')
if (owner && repoName) {
  void loadIssues(owner, repoName)
}
```

If `full_name` is malformed (no `/`), the guard silently prevents `loadIssues` from being called.
The UI enters a permanent loading state (spinner never starts, issues never load, no error shown).
An `else` branch writing to `setIssuesError` would make this failure visible.

---

## Overall Assessment

| Area | Status |
|---|---|
| TypeScript | ✅ Zero errors |
| Navigation state (Repos→Issues→Session) | ✅ Correct via `location.state` |
| `useGitHub` hook isolation (no shared state) | ⚠️ Misunderstood — see C2 |
| Async error handling (try/catch) | ❌ Missing — see C1 |
| Label color rendering | ⚠️ No validation guard — see M3 |
| Loading state UX | ⚠️ Refresh feedback gap — see M5 |
| Accessibility | ⚠️ Three gaps — see m1, m2, m3 |
| Race conditions | ⚠️ No cancellation — see M4 |
| Security (CSS injection) | ✅ Not vulnerable (React inline styles) |

**Priority order for fixes:**
1. **C1** — Add `try/catch` + `finally` to `loadRepos` and `loadIssues` (user-visible breakage)
2. **C2** — Remove dead `selectRepo(repo)` call from `ReposPage.handleSelectRepo` and document the hook isolation
3. **M3** — Add hex-format validation to `LabelBadge` with a safe fallback
4. **M2** — Reset `isCached` to `false` on the error path in `loadRepos`
5. **m2** — Add `focus:ring-2 focus:ring-evergreen-accent-bright` to the back button
6. **m3** — Add contextual `aria-label` to the "Start" buttons
7. **M1** — Introduce a `buildIssuesPath` helper to avoid hardcoded route strings
