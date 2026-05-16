# Code Review — Feature 6: JSON Import + Validation Templates

**Branch:** `feat/projects-db-layer`
**Reviewer:** AI Code Review Agent
**Date:** 2026-05-15
**Test run result:** 176/176 tests pass ✅

---

## Files Reviewed

| File | Status |
|---|---|
| `electron/db/migrations/005_validation_templates.sql` | ⚠️ Issues |
| `electron/db/queries/validation-templates.queries.ts` | 🔴 Critical |
| `electron/ipc/validation-templates.ipc.ts` | ✅ Clean |
| `src/services/validation-import.service.ts` | ✅ Clean |
| `src/components/validation/ImportPreviewModal.tsx` | ⚠️ Issues |
| `src/components/validation/TemplatesModal.tsx` | 🔴 Critical |
| `src/pages/Projects/tabs/ValidationTab.tsx` | 🔴 Critical |
| `src/constants/ipc.constants.ts` | ✅ Clean |
| `src/services/ipc.bridge.ts` | ✅ Clean |
| `src/types/validation.types.ts` | ✅ Clean |
| `electron/main.ts` / `electron/preload.ts` | ✅ Clean |
| `src/i18n/translations.ts` | ✅ Keys added |
| `electron/db/__tests__/templates.test.ts` | ✅ Comprehensive |
| `src/services/__tests__/validation-import.test.ts` | ✅ Comprehensive |

---

## 🔴 Critical Issues

---

### C1 — Orphaned `validation_items` rows on replace mode

**Files:** `electron/ipc/validation.ipc.ts` (line 166) and `electron/db/queries/validation-templates.queries.ts` (`applyTemplate` function)

Both the `validation:import-json` handler (replace mode) and `applyTemplate` delete phases with:

```ts
db.prepare('DELETE FROM validation_phases WHERE project_id = ?').run(projectId)
```

This cascades to `validation_item_phases` (junction rows deleted), but **does not delete `validation_items`**. The schema (`004_validation_schema.sql`) shows that `validation_items` is only cascade-deleted when the parent **project** is deleted — not when phases are deleted.

**Result:** Every time a user does a replace-mode import or template apply, all previous `validation_items` rows for that project become permanently orphaned — no phase association, never cleaned up. Repeated operations cause unbounded DB growth.

**Fix:** Before deleting phases, delete all items scoped to the project directly:
```ts
// In replace mode, delete items first (phases cascade will not reach them)
db.prepare(`DELETE FROM validation_items WHERE project_id = ?`).run(projectId)
db.prepare(`DELETE FROM validation_phases WHERE project_id = ?`).run(projectId)
```
Both statements must be inside the existing `db.transaction()` wrapper.

---

### C2 — Double `commitNewPhase` execution on Enter key press

**File:** `src/pages/Projects/tabs/ValidationTab.tsx` (lines 279, 298, 432)

The "Add Phase" input has both `onKeyDown` (fires `commitNewPhase` on Enter) and `onBlur` (fires `commitNewPhase`). When the user presses Enter:

1. `onKeyDown` → `commitNewPhase()` starts executing asynchronously. Reads `newPhaseName = "My Phase"`.
2. During the IPC `await`, `setNewPhaseName('')` and `setAddingPhase(false)` are queued but not yet committed.
3. React commits the state batch, removes the input from the DOM, and the browser fires a native `blur` event.
4. `onBlur` → `commitNewPhase()` executes **again** with a stale closure over `newPhaseName = "My Phase"`.
5. Result: **two phases with the same name are created**.

`commitNewPhase` is also not wrapped in `useCallback`, so it is recreated on every render and the `onBlur` handler always holds a fresh reference to the latest render's closure — which still holds the old `newPhaseName`.

**Fix:** Add a ref guard to prevent re-entrant calls, and wrap in `useCallback`:
```ts
const isSubmittingPhaseRef = useRef(false)

const commitNewPhase = useCallback(async (): Promise<void> => {
    if (isSubmittingPhaseRef.current) return
    const trimmed = newPhaseName.trim()
    if (!trimmed) { setAddingPhase(false); setNewPhaseName(''); return }
    isSubmittingPhaseRef.current = true
    try {
        const res = await ipc.validationCreatePhase(project.id, trimmed)
        if (res.success && res.data) {
            setPhases((prev) => [...prev, { ...res.data!, total: 0, ok: 0 }])
        }
    } finally {
        isSubmittingPhaseRef.current = false
        setNewPhaseName('')
        setAddingPhase(false)
    }
}, [newPhaseName, project.id])
```

---

## ⚠️ Medium Issues

---

### M1 — `TemplatesModal.handleApply` does not handle rejected promises

**File:** `src/components/validation/TemplatesModal.tsx`

```ts
const handleApply = useCallback(async (templateId: string) => {
    setApplyingId(templateId)
    setShowApplyModeFor(null)
    await onApply(templateId, applyMode)  // ← if this throws, next line never runs
    setApplyingId(null)
}, [onApply, applyMode])
```

If `onApply` rejects (e.g., IPC failure), `applyingId` is never reset. The "Applying…" label stays permanently and the button is stuck disabled with no user-visible error.

**Fix:**
```ts
try {
    await onApply(templateId, applyMode)
} catch {
    setError('Failed to apply template.')
} finally {
    setApplyingId(null)
}
```

---

### M2 — `TemplatesModal.handleSave` does not handle rejected promises

**File:** `src/components/validation/TemplatesModal.tsx`

```ts
setSaving(true)
await onSave(saveName.trim(), saveDesc.trim() || undefined)
setSaving(false)     // ← never reached if onSave throws
setSaveSuccess(true)
```

If `onSave` rejects, `saving` is never reset to `false`. The "Saving…" button stays disabled indefinitely.

**Fix:**
```ts
setSaving(true)
try {
    await onSave(saveName.trim(), saveDesc.trim() || undefined)
    setSaveSuccess(true)
    // ... rest of success flow
} catch {
    setError('Failed to save template.')
} finally {
    setSaving(false)
}
```

---

### M3 — Shared `applyMode` state leaks between templates

**File:** `src/components/validation/TemplatesModal.tsx`

`applyMode` is a single state value at the component level, shared by all template rows. If the user opens the apply popover for Template A and selects "Replace all", then opens the popover for Template B, it starts in "Replace all" mode with no indication. This is a trap: a user selecting a different template may inadvertently wipe all their existing phases.

**Fix:** Reset `applyMode` back to `'append'` whenever `showApplyModeFor` changes to a different template, or store mode per template in a `Map<string, 'append' | 'replace'>`.

---

### M4 — `projectId` prop declared in `TemplatesModalProps` but never used

**File:** `src/components/validation/TemplatesModal.tsx`

`projectId: string` is declared in `TemplatesModalProps` and passed from `ValidationTab`, but the component destructures only `{ onApply, onSave, onClose }` — `projectId` is never read inside the component. The callbacks in `ValidationTab` already close over `project.id`. The dead prop misleads future maintainers.

**Fix:** Remove `projectId` from `TemplatesModalProps` and from the `<TemplatesModal projectId={project.id} ...>` call site in `ValidationTab.tsx`.

---

### M5 — UI strings hardcoded in English in both modals — i18n keys unused

**Files:** `src/components/validation/ImportPreviewModal.tsx`, `src/components/validation/TemplatesModal.tsx`

All visible strings ("Import Preview", "Append to existing", "Replace all phases", "Importing…", "No templates saved yet", "Save as template", etc.) are hardcoded in English. The `useTranslation` hook is not used in either component. The corresponding i18n keys (`validation.importPreview`, `validation.importAppend`, etc.) were correctly added to `translations.ts` in this same feature but are wired to nothing.

**Fix:** Add `const { t } = useTranslation()` to both components and replace all string literals with the corresponding `t('validation.*')` calls.

---

### M6 — No ESC key handler in modals

**Files:** `src/components/validation/ImportPreviewModal.tsx`, `src/components/validation/TemplatesModal.tsx`

Neither modal handles the `Escape` key. The only close mechanism is clicking the `×` button or the Cancel button. WCAG 2.1 SC 1.4.13 (Content on Hover or Focus) and standard modal UX conventions require that a dialog dismissible via pointer must also be dismissible via keyboard.

**Fix:** Add a `useEffect` in each modal:
```ts
useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
}, [onCancel])
```

---

### M7 — No focus trap in modals

**Files:** `src/components/validation/ImportPreviewModal.tsx`, `src/components/validation/TemplatesModal.tsx`

Both modals declare `aria-modal="true"` but implement no focus trap. A keyboard user pressing Tab from the last focusable element inside the modal exits into the background content behind the overlay. Screen readers cannot reliably infer modal containment from `aria-modal` alone across all browser/AT combinations without an active focus trap.

**Fix:** Use `focus-trap-react` or implement a manual Tab/Shift-Tab interceptor that wraps focus within the modal container.

---

### M8 — `setTimeout` in `TemplatesModal.handleSave` not cleaned up on unmount

**File:** `src/components/validation/TemplatesModal.tsx`

```ts
setTimeout(() => {
    setSaveSuccess(false)
    setShowSaveForm(false)
    void fetchTemplates()   // sets loading state
}, 1500)
```

If the modal unmounts within the 1500ms window (e.g., `onClose()` is called externally), React will attempt state updates on an unmounted component. In React 18 this is a no-op warning rather than an error, but `fetchTemplates()` will also fire unnecessarily and set loading state on the dead component.

**Fix:** Store the timeout id in a ref and clear it in a `useEffect` cleanup, or check an `isMountedRef` before applying the state updates.

---

## 🔵 Minor Issues

---

### N1 — `template_items` has no `order_index` column

**File:** `electron/db/migrations/005_validation_templates.sql`

`template_phases` has `order_index` for explicit ordering, but `template_items` does not. Item ordering within a template phase relies on `ORDER BY rowid ASC` in `getTemplateWithPhases` (implicit insertion order). This works correctly today because `saveTemplateFromProject` inserts items in `ORDER BY vip.order_index ASC` order. However, it is an undocumented implementation dependency on SQLite rowid stability.

**Fix:** Add `order_index INTEGER NOT NULL DEFAULT 0` to `template_items` in the migration and populate it from `vip.order_index` in `saveTemplateFromProject`.

---

### N2 — `ImportJsonButton.tsx` component not extracted; drag-drop zone not implemented

**File:** `src/pages/Projects/tabs/ValidationTab.tsx`

TASKS.md specifies creating a separate `src/components/validation/ImportJsonButton.tsx` with a drag-and-drop zone overlay on the validation tab. Instead, the hidden `<input type="file">` and the Import JSON button are inlined in `ValidationTab.tsx`. The drag-drop zone is not implemented at all — users must click the button to open the file picker.

**Impact:** The drag-and-drop import workflow described in the spec is missing.

---

### N3 — Cancel button in `ImportPreviewModal` has no visible focus indicator

**File:** `src/components/validation/ImportPreviewModal.tsx`

```tsx
className="... focus:outline-none"
```

The Cancel button suppresses the browser default focus ring with `focus:outline-none` and provides no replacement (no `focus:ring`, no `focus:border`). Keyboard users cannot see when this button is focused. By contrast, the `×` close button in the same component uses `focus:ring-1 focus:ring-zinc-500`.

**Fix:** Replace `focus:outline-none` with `focus:outline-none focus:ring-1 focus:ring-zinc-500` on the Cancel button.

---

### N4 — Error dismiss button uses raw Unicode `✕` instead of Lucide `<X>`

**File:** `src/pages/Projects/tabs/ValidationTab.tsx`

```tsx
<button ...>✕</button>
```

All other close/dismiss buttons in the codebase (`PhaseCard`, `ImportPreviewModal`, `TemplatesModal`, etc.) use `<X size={14} />` from Lucide React. The Unicode `✕` character renders at a browser-defined size, cannot be styled with Tailwind size classes, and is inconsistent with the visual language of the app. `lucide-react` `X` is already used in this file via other icon imports.

**Fix:** Replace `✕` with `<X size={14} />`.

---

## ✅ What Is Done Well

- **`validation-import.service.ts`** is clean and pure — no Electron imports, no side effects. Validation is thorough: malformed JSON, wrong root type, missing `phases` key, empty phases array, missing/blank phase name, missing/blank item text, and invalid criticality values (gracefully defaults to `'normal'`).
- **Test coverage is excellent.** `validation-import.test.ts` has 25 cases covering all valid paths and every error branch. `templates.test.ts` covers `listTemplates`, `createTemplate`, `getTemplateWithPhases`, `deleteTemplate`, `saveTemplateFromProject`, and `applyTemplate` including cascade and error cases. 176/176 tests pass.
- **`validation-templates.ipc.ts`** follows the existing `safeHandle` wrapper pattern consistently. Mode validation (`'append' | 'replace'`) is enforced at the IPC layer before reaching the query layer.
- **Transaction atomicity in `applyTemplate`** is correct — replace + insert is wrapped in `db.transaction()`, ensuring the DB is never left in a partial state on failure.
- **`ImportPreviewModal`** has proper ARIA attributes: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` bound to the heading ID. The `×` button has a descriptive `aria-label`.
- **Optimistic phase reorder** in `ValidationTab` correctly reverts state on IPC failure for both DnD and arrow-button moves, with user-visible error messages.
- **IPC channel naming** follows the existing `namespace:action` convention (`validation-templates:list`, `validation-templates:apply`, etc.).
- **`saveTemplateFromProject`** correctly reads items through the junction table with `ORDER BY vip.order_index ASC`, preserving the exact item order from the live project.

---

## Summary Table

| Severity | Count | IDs |
|---|---|---|
| 🔴 Critical | 2 | C1, C2 |
| ⚠️ Medium | 8 | M1–M8 |
| 🔵 Minor | 4 | N1–N4 |
| ✅ Tests | Pass | 176/176 |

---

## Critical Issues

### C-1 — `resume()` does not guard against an existing interval (memory leak + double timer)

**File:** `src/hooks/useTimer.ts` — `resume` callback

`resume()` creates a new `setInterval` without first clearing `intervalRef.current`. If `resume()` is called when a timer is already running (or called twice in rapid succession before React re-renders), the previous interval is orphaned. There will be two concurrent intervals incrementing `elapsedMs`, causing the displayed time to advance at double (or more) speed, and the old interval can never be cleared.

`start()` correctly defends against this with an explicit guard:
```ts
if (intervalRef.current !== null) {
  clearInterval(intervalRef.current)
}
```
`resume()` omits this guard entirely:
```ts
const resume = useCallback(() => {
  startTimeRef.current = Date.now()
  setIsRunning(true)
  // ← No clearInterval guard here
  intervalRef.current = setInterval(() => { ... }, TICK_INTERVAL_MS)
}, [setElapsedMs, setIsRunning])
```

**Impact:** Memory leak; timer speed doubles (or worse) on any rapid pause → resume sequence.

---

### C-2 — `SessionPage` mount effect navigates away before active session is loaded

**File:** `src/pages/Session/SessionPage.tsx` — `useEffect` on mount

`SessionPage` and `useSession` both run `useEffect` on mount. The `useSession` init is **async** — it calls `loadActiveSession()` over IPC before populating the store. On the same tick, `SessionPage`'s effect reads `activeSession` from the store (still `null`) and checks:

```ts
} else if (!issue && !repo && !activeSession) {
  navigate(ROUTES.REPOS, { replace: true })
}
```

When a user navigates back to `/session` to resume an existing session (no `issue`/`repo` in location state, e.g. via the sidebar), `activeSession` is `null` at this point because the async IPC call hasn't returned yet. The redirect fires immediately, navigating the user away before the session is ever shown.

**Impact:** Any navigation to `/session` without location state (sidebar link, direct URL, back-button) when a session exists in the DB will silently redirect to `/repos` and abandon the active session display.

---

## Medium Issues

### M-1 — `pauseCurrentSession` is optimistic without rollback

**File:** `src/hooks/useSession.ts`

The timer is stopped via `pause()` **before** the IPC call returns. If `sessionService.pauseSession` fails, the timer stays paused but the DB record remains `'activa'`. There is no rollback (re-starting the timer or reverting `isRunning`).

```ts
pause()  // timer stops immediately
const result = await sessionService.pauseSession(store.activeSession.id, elapsedMs)
if (result.success && result.data) {
  store.setActiveSession(result.data)
  // No else branch — no rollback if IPC fails
}
```

`resumeCurrentSession` takes the opposite (more conservative) approach: it waits for IPC success before calling `resume()`. The inconsistency means a pause failure leaves the UI in a stuck state.

---

### M-2 — No concurrency guard prevents double-firing async session actions

**File:** `src/hooks/useSession.ts`

`pauseCurrentSession`, `resumeCurrentSession`, and `endCurrentSession` have no in-flight guard. A user can:
- Double-click **Pause** → two concurrent `pauseSession` IPC calls; the second call may arrive after the first and overwrite the response.
- Click **Pause** then immediately **Resume** → `pause()` is called, then `resume()` is called, then two concurrent IPC responses arrive. If the resume response arrives before the pause response, the store ends up with a stale `'pausada'` status overwriting the freshly resumed state.

`startNewSession` uses `isLoading` correctly as a gate, but this pattern is not applied to the other three actions.

---

### M-3 — `deleteChecklistItem` removes item from UI regardless of IPC result

**File:** `src/hooks/useSession.ts`

```ts
await sessionService.deleteItem(id)  // result ignored entirely
store.setChecklistItems(store.checklistItems.filter((item) => item.id !== id))
```

If the IPC call fails, the item is removed from the UI but still exists in the DB. On the next app restart, the item reappears. No error is surfaced to the user.

---

### M-4 — Stale closure in `addChecklistItem` and `toggleChecklistItem`

**File:** `src/hooks/useSession.ts`

Both callbacks read `store.checklistItems` from the closure **before** the `await`. After the IPC call returns, the captured `store.checklistItems` may be stale if another operation modified the list while the request was in flight. Example: quickly toggling two items concurrently — the second update may overwrite the first because both closures captured the same pre-mutation list.

```ts
// addChecklistItem
store.setChecklistItems([...store.checklistItems, result.data])
//                          ^^^ stale after await

// toggleChecklistItem
store.setChecklistItems(
  store.checklistItems.map(...)
//^^^ stale after await
)
```

The fix is to use a functional updater (`set(prev => ...)`) or read the latest state from `useSessionStore.getState()` after the await.

---

### M-5 — `endCurrentSession` provides no user feedback on IPC failure

**File:** `src/hooks/useSession.ts`

If `sessionService.endSession` returns `{ success: false }`, the reset and navigation are skipped, but no error is communicated back to the caller or shown in the UI. The user clicks "End Session" and nothing visibly happens — no toast, no error message, no state change.

---

### M-6 — Auto-save timeout outlives the session in edge cases

**File:** `src/pages/Session/SessionPage.tsx`

`handleNoteChange` sets a 2-second debounce timeout that calls `saveCurrentNote()`. The timeout is cleared on component **unmount** (via cleanup effect). However, if `endCurrentSession` is called and the IPC fails (no navigation, see M-5), the component stays mounted, `store.reset()` is never called, and the debounce timeout may fire and save the note for a session that is in an undefined intermediate state.

Additionally, `endCurrentSession` manually calls `saveNote` before `endSession`. If the 2-second auto-save timer fires immediately after the manual save but before `store.reset()`, a redundant `upsertNote` call is made. This is harmless but wasteful.

---

## Minor Issues

### m-1 — `pause()` callback is recreated every second due to `elapsedMs` dependency

**File:** `src/hooks/useTimer.ts`

`pause` has `elapsedMs` in its dependency array. Since `setElapsedMs` is called every 1000 ms from the interval, `elapsedMs` in the store updates every second, causing `useTimer` to re-render and recreate the `pause` callback each tick. This cascades to any `useCallback` in `useSession` that lists `pause` as a dependency (e.g., `pauseCurrentSession`), recreating that callback every second as well.

A better approach is to read `elapsedMs` at call time using `useSessionStore.getState().elapsedMs` instead of capturing it in the closure, removing the dependency.

---

### m-2 — TICK_INTERVAL_MS diverges from the spec (1000 ms vs. 100 ms)

**File:** `src/hooks/useTimer.ts`

The plan (PLAN.md §6.2) specifies a 100 ms tick interval for smoother accuracy. The implementation uses 1000 ms. The displayed timer only updates once per second, which is acceptable visually, but pausing and resuming may incur up to a 1-second drift in recorded `duration_ms` because `elapsedMs` at the moment `pause()` is called can be up to 999 ms behind actual elapsed wall time.

---

### m-3 — `updateNote` creates a placeholder `SessionNote` with `id: ''`

**File:** `src/hooks/useSession.ts`

When `store.note` is `null` and the user starts typing, `updateNote` creates a synthetic note object:

```ts
{
  id: '',
  session_id: store.activeSession?.id ?? '',
  content,
  created_at: new Date().toISOString(),
}
```

The empty `id` is a sentinel value that could cause confusion if any future code uses `note.id` to perform an update (vs. insert). `saveCurrentNote` only passes `session_id` and `content` to the upsert, so this is currently safe, but it is fragile. A discriminated union or `null` guard is cleaner.

---

### m-4 — `eslint-disable-next-line react-hooks/exhaustive-deps` with no justification comment

**Files:** `src/hooks/useSession.ts`, `src/pages/Session/SessionPage.tsx`

Both files suppress the exhaustive-deps lint rule on their mount `useEffect` with no explanation of why the effect should only run once. This makes it harder to audit whether the intentional omission is correct or a latent bug, especially for the SessionPage case described in C-2.

---

## Overall Assessment

The feature is well-structured and TypeScript-clean. The service layer is thin and readable, the Zustand store design is correct, and `SessionStatus` values are consistently applied throughout. The timer logic in `start()` is careful about interval cleanup.

However, **two critical bugs** must be fixed before shipping:

1. **C-1**: Add a `clearInterval` guard to `resume()` identical to the one already in `start()`.
2. **C-2**: The `SessionPage` mount effect must not evaluate `!activeSession` as a redirect condition during the initial loading phase. The `isLoading` flag (already available) should gate the redirect, or the redirect should only fire once `isLoading` is `false` and `activeSession` is still `null`.

The medium issues (M-1 through M-6) are important for production reliability — particularly the missing concurrency guard (M-2) and the optimistic delete without rollback (M-3) — but they do not cause data corruption. They should be addressed in a follow-up iteration.
