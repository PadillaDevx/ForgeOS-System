# src/ — Renderer Process

The React renderer process. Runs in Chromium context — no direct access to Node.js, file system, or SQLite. All data flows through the IPC bridge.

## State Management (Zustand)

| Store | Responsibility |
|---|---|
| `auth.store.ts` | Authenticated GitHub user and token |
| `session.store.ts` | Active work session (timer state, checklist, notes) |
| `ui.store.ts` | UI state (sidebar collapsed, etc.) |

## Data Access Pattern

```
Component
  → Custom Hook (useGitHub, useSession, useTimer)
    → Service (github.service.ts, session.service.ts)
      → ipc.bridge.ts  ← ONLY file touching window.electronAPI
        → Electron main process
```

## Routing (React Router v6)

| Route | Component | Notes |
|---|---|---|
| `/auth` | AuthPage | Public route |
| `/` | MetricsPage | Dashboard — default landing after auth |
| `/repos` | ReposPage | Repository list with search |
| `/repos/:owner/:repo/issues` | IssuesPage | Issue list for a repo |
| `/session` | SessionPage | Active work session |
| `/history` | HistoryPage | Past sessions by repo |
| `/metrics` | MetricsPage | Analytics charts |

All routes except `/auth` are wrapped in `AppShell` (sidebar + layout).

## Design System (Evergreen Theme)

Tailwind CSS v3 with custom tokens:
- `evergreen-bg`: `#0e0e0e` — main background
- `evergreen-sidebar`: `#161616` — sidebar background
- `evergreen-card`: `#1a1a1a` — card/panel background
- `evergreen-accent`: `#2d4a2d` — selected item background
- `evergreen-accent-bright`: `#6aaa6a` — active text, borders, highlights
- `evergreen-text`: `#e8e8e8` — primary text
- `evergreen-muted`: `#a0a0a0` — secondary/hint text

Fonts: **Inter** (general text) · **JetBrains Mono** (metrics, numbers, code)

## Conventions

- **No logic in React components** — all logic in hooks or services
- **All async**: `try/catch` with descriptive error messages
- **One hook per concern**: `useTimer`, `useGitHub`, `useSession`
- **`ipc.bridge.ts`** is the ONLY file accessing `window.electronAPI`
- **TypeScript strict** — no `any`, no `as unknown`
