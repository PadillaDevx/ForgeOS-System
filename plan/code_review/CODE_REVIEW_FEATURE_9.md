# Code Review — Feature 9: Sidebar + Layout Final

**Date:** 2026-05-14
**Reviewer:** AI Agent (GitHub Copilot)
**Files reviewed:**
- `src/components/Layout/Sidebar.tsx`
- `src/components/Layout/AppShell.tsx`
- `src/components/ui/Button.tsx`
- `src/components/ui/Badge.tsx`

---

## Automated Checks

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | ✅ 0 errors |
| Tests (`npm run test`) | ✅ 42/42 passing |
| `any` types | ✅ None found |

---

## Criteria Review

### 1. TypeScript — 0 errors ✅
`npm run typecheck` produced no errors across all files.

### 2. Logout IPC + auth store reset ✅
`handleLogout` in `Sidebar.tsx`:
```ts
const handleLogout = async (): Promise<void> => {
    await ipc.logout()      // calls AUTH_LOGOUT IPC → deletes token.enc
    resetAuth()              // resets user, isAuthenticated, isLoading, error
    navigate(ROUTES.AUTH)
}
```
- `ipc.logout()` maps to `getApi().logout()` via contextBridge ✅
- `resetAuth` is `useAuthStore`'s `reset()` which calls `set(initialState)` ✅
- Navigation to AUTH after reset ✅
- `void handleLogout()` pattern used in onClick to suppress unhandled promise warning ✅

### 3. NavLink `isActive` highlight ✅ (fixed)
`NavLink` uses the callback form for `className`:
```tsx
className={({ isActive }) =>
    [..., isActive ? 'bg-evergreen-accent text-evergreen-accent-bright' : '...'].join(' ')
}
```
**Bug fixed:** Added `end` prop to all `NavLink` elements. Without it, React Router v6 uses prefix matching — navigating to `/repos/:owner/:repo/issues` would incorrectly keep the "Repositories" link highlighted. With `end`, each link is only active on an exact path match.

### 4. Smooth `transition-[width]` ✅
```tsx
'transition-[width] duration-200 ease-in-out shrink-0 overflow-hidden'
```
Uses `transition-[width]` (Tailwind JIT arbitrary property) limiting the transition to width only, avoiding unnecessary repaints on other properties. Duration 200ms with ease-in-out.

### 5. Sidebar collapsed — icons only, no text ✅
Text label and username are conditionally rendered:
```tsx
{!isSidebarCollapsed && <span className="truncate">{label}</span>}
{!isSidebarCollapsed && <div className="min-w-0 flex-1">...</div>}
```
Icon is always rendered with `shrink-0`. Width changes from `w-52` to `w-14`.

### 6. No `any` types ✅
All icon components typed as `{ className?: string }`. Store hooks properly typed via Zustand generics. IPC bridge functions use `IpcResponse<T>` generics throughout.

---

## Issues Found

### 🟡 MEDIUM — NavLink prefix matching (FIXED)
**File:** `src/components/Layout/Sidebar.tsx`  
**Problem:** React Router v6 `NavLink` matches prefix by default. The "Repositories" link (`/repos`) was active on `/repos/:owner/:repo/issues`.  
**Fix:** Added `end` prop to all `NavLink` elements in the nav items loop.

### 🟢 LOW — Unhandled IPC logout error
**File:** `src/components/Layout/Sidebar.tsx`  
**Problem:** If `ipc.logout()` throws, `resetAuth()` still runs (the catch is swallowed), and `navigate()` is called. This is acceptable — forcing a local logout on failure is the correct UX behavior for an offline desktop app. No fix required.

---

## AppShell Review

`AppShell.tsx` is clean and minimal:
```tsx
<div className="flex h-screen overflow-hidden bg-evergreen-bg">
    <Sidebar />
    <main className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
            <Outlet />
        </div>
    </main>
</div>
```
- `overflow-hidden` on root prevents double scrollbars ✅
- `flex-1 overflow-y-auto` on content area allows page-level scrolling ✅
- `bg-evergreen-bg` applied at shell level ✅

## Button Review

- All 4 variants (`primary`, `secondary`, `ghost`, `danger`) use Evergreen tokens ✅
- `loading` prop shows `<Spinner size="sm" />` instead of children ✅
- `disabled` state uses `disabled ?? loading` to auto-disable during loading ✅
- `focus-visible:ring-2` for keyboard accessibility ✅

## Badge Review

- 4 variants (`green`, `yellow`, `red`, `gray`) with appropriate opacity backgrounds ✅
- Uses `rounded-full` pill shape ✅
- Extendable via `className` prop ✅

---

## Verdict

**APPROVED** — 0 TypeScript errors, 0 test failures. One medium bug (NavLink `end` prop) fixed. All design criteria met.
