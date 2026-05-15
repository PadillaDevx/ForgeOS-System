# electron/ — Main Process

The Electron main process. Runs in Node.js context with full system access (file system, SQLite, OS keychain).

## Responsibilities

- **main.ts** — App entry point. Creates BrowserWindow, initializes SQLite database, registers all IPC handlers, manages app lifecycle. On `will-quit`: auto-pauses any active work session.
- **preload.ts** — Secure bridge between main and renderer. Uses `contextBridge` to expose a typed `electronAPI` object. No Node.js APIs are directly accessible from the renderer.

## IPC Communication Pattern

```
Renderer (React)
  → src/services/ipc.bridge.ts
    → window.electronAPI.method(args)      [via contextBridge]
      → ipcRenderer.invoke(CHANNEL, args)  [preload]
        → ipcMain.handle(CHANNEL, handler) [main process]
          → electron/db/queries/*.ts       [SQLite]
```

All handlers return `IpcResponse<T>` with `{ success, data?, error? }`.

## Directory Structure

- `ipc/` — Handler registration functions
  - `auth.ipc.ts` — GitHub OAuth device flow
  - `sessions.ipc.ts` — Sessions, checklist, notes, templates, metrics
  - `github.ipc.ts` — GitHub API + local cache fallback
- `db/` — Database layer
  - `database.ts` — SQLite singleton + migration runner
  - `migrations/` — SQL migration files (run alphabetically)
  - `queries/` — Pure query functions (no IPC logic)

## Conventions

- All IPC handlers: `try/catch` → return `IpcResponse<T>`
- Channel names: imported from `src/constants/ipc.constants.ts`
- Database singleton: `getDb()` from `db/database.ts`
- No business logic in `main.ts` — delegate to `ipc/` and `db/`
- `safeStorage` used for token encryption (OS keychain-backed)
