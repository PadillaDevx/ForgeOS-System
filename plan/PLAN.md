# PLAN.md — DevTrack
> Este archivo es leído por el agente Mimi (Claude Sonnet 4.6).
> Mimi debe leer este archivo UNA sola vez, hacer preguntas si hay ambigüedad,
> generar CUSTOM_PLAN.md y luego TASKS.md. No releer archivos ya procesados.

---

## 1. Visión del proyecto

**DevTrack** es una aplicación de escritorio personal para trazabilidad de desarrollo de software.
No es un gestor de tareas genérico. No usa IA. No tiene backend propio.

Su propósito exacto: ayudar al desarrollador a medir si realmente avanza en sus proyectos
de GitHub — cuánto tiempo invierte, qué funcionalidades valida, dónde pierde tiempo.

---

## 2. Stack técnico (no negociable)

| Capa | Tecnología |
|---|---|
| Desktop | Electron (última versión estable) |
| Frontend | React 18 + TypeScript (strict) |
| Estilos | Tailwind CSS v3 |
| Base de datos | SQLite via `better-sqlite3` (local, sin ORM) |
| Auth | GitHub OAuth — device flow (sin backend propio) |
| GitHub API | `@octokit/rest` |
| Estado global | Zustand |
| Routing | React Router v6 |
| Build/empaquetado | electron-builder |

**Prohibido usar:** Redux, Firebase, Prisma, cualquier ORM, Docker, microservicios,
bases de datos remotas, librerías de UI externas (MUI, shadcn, Ant Design).

---

## 3. Diseño visual — referencia

El diseño fue generado en **Google Stitch** con el tema "Evergreen":
- Fondo oscuro casi negro (`#0e0e0e` aprox)
- Acento verde musgo / verde técnico (`#2d4a2d` aprox, con variantes más brillantes para estados activos)
- Tipografía monoespaciada para métricas y tiempo, sans-serif limpia para texto general
- Layout denso pero legible — más herramienta de ingeniería que app de consumidor
- Sidebar izquierdo colapsable con íconos + labels
- Tarjetas con bordes sutiles (`1px solid` con opacidad baja)
- Sin sombras exageradas, sin gradientes decorativos

**Pantallas del diseño (4 vistas ya definidas):**
1. **Repositorios** — listado de repos con buscador, metadata (stars, último update)
2. **Trabajo Activo** — timer grande central, checklist lateral, notas, botones iniciar/pausar/finalizar
3. **Analíticas** — gráfica semanal de flujo de trabajo, distribución por repo, commits constantes
4. **Dashboard** — saludo personalizado, tiempo del día, repos activos, issues recientes

Mimi debe implementar los colores y layout fielmente a esta descripción.
Si el usuario adjunta imágenes, úsalas como referencia visual prioritaria sobre esta descripción.

---

## 4. Arquitectura del proyecto

### Tipo: Monorepo simple (sin Turborepo ni Nx)

```
devtrack/
├── PLAN.md
├── CUSTOM_PLAN.md          # Generado por Mimi tras preguntas
├── TASKS.md                # Generado por Mimi — tasks atómicos por feature
├── README.md               # Descripción general (español)
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── electron-builder.config.js
│
├── electron/               # Proceso principal Electron
│   ├── README.md
│   ├── main.ts
│   ├── preload.ts
│   ├── ipc/
│   │   ├── auth.ipc.ts
│   │   ├── sessions.ipc.ts
│   │   └── github.ipc.ts
│   └── db/
│       ├── database.ts
│       ├── migrations/
│       │   └── 001_initial.sql
│       └── queries/
│           ├── sessions.queries.ts
│           ├── checklist.queries.ts
│           └── notes.queries.ts
│
└── src/                    # Proceso renderer — React
    ├── README.md
    ├── main.tsx
    ├── App.tsx
    ├── constants/
    │   ├── ipc.constants.ts     # Nombres de canales IPC
    │   ├── routes.constants.ts  # Rutas de navegación
    │   └── db.constants.ts      # Claves y nombres de tablas
    ├── types/
    │   ├── github.types.ts
    │   ├── session.types.ts
    │   └── ipc.types.ts
    ├── store/
    │   ├── auth.store.ts
    │   ├── session.store.ts
    │   └── ui.store.ts
    ├── services/
    │   ├── github.service.ts
    │   ├── session.service.ts
    │   └── ipc.bridge.ts
    ├── hooks/
    │   ├── useTimer.ts
    │   ├── useGitHub.ts
    │   └── useSession.ts
    ├── components/
    │   ├── Layout/
    │   │   ├── AppShell.tsx
    │   │   └── Sidebar.tsx
    │   └── ui/
    │       ├── Button.tsx
    │       ├── Badge.tsx
    │       ├── Input.tsx
    │       └── Spinner.tsx
    └── pages/
        ├── Auth/
        ├── Repos/
        ├── Issues/
        ├── Session/
        ├── History/
        └── Metrics/
```

---

## 5. Esquema de base de datos

```sql
-- Sesiones de trabajo
CREATE TABLE work_sessions (
  id          TEXT PRIMARY KEY,
  repo_name   TEXT NOT NULL,
  issue_id    INTEGER NOT NULL,
  issue_title TEXT NOT NULL,
  started_at  TEXT NOT NULL,
  ended_at    TEXT,
  duration_ms INTEGER,
  status      TEXT NOT NULL DEFAULT 'activa',
  result_note TEXT
);

-- Ítems del checklist
CREATE TABLE checklist_items (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  checked     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

-- Notas de sesión
CREATE TABLE session_notes (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

-- Snapshot del issue al cerrar sesión
CREATE TABLE issue_snapshots (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
  issue_state TEXT NOT NULL,
  labels      TEXT,
  snapshot_at TEXT NOT NULL
);
```

---

## 6. Estándares de código

- **Idioma de comentarios y docs:** español
- **TypeScript strict:** sin `any` explícito, sin `as unknown`
- **Comentarios JSDoc** en todas las funciones públicas (español)
- **Cabecera de archivo** en cada `.ts` / `.tsx` explicando su responsabilidad
- **Sin lógica en componentes React** — solo render. Lógica en hooks o services
- **Manejo de errores explícito** — todo async con try/catch, mensajes descriptivos
- **Naming:** camelCase para variables/funciones, PascalCase para tipos/componentes, UPPER_SNAKE_CASE para constantes globales
- **Un README.md por carpeta principal** explicando contenido, relaciones y convenciones

---

## 7. Features — orden de implementación

Mimi debe convertir cada feature en tasks atómicos en TASKS.md.
El orden es estricto — no pasar al siguiente hasta completar el anterior.

### FEATURE 1 — Scaffolding base
- Inicializar proyecto Electron + React + TypeScript + Tailwind
- Configurar `tsconfig.json`, `tailwind.config.js`, `electron-builder.config.js`
- Crear estructura completa de carpetas vacías con sus READMEs
- Crear todos los archivos de constantes vacíos con cabecera de comentario
- Crear todos los archivos de tipos vacíos con cabecera de comentario

### FEATURE 2 — Base de datos
- Conexión SQLite con `better-sqlite3` en `electron/db/database.ts`
- Migración inicial `001_initial.sql` con las 4 tablas
- Queries en `sessions.queries.ts`, `checklist.queries.ts`, `notes.queries.ts`

### FEATURE 3 — IPC bridge
- `electron/preload.ts` con contextBridge tipado
- `src/services/ipc.bridge.ts` con wrapper tipado del lado renderer
- Handlers en `auth.ipc.ts`, `sessions.ipc.ts`, `github.ipc.ts`
- Registro limpio de todos los handlers en `main.ts`

### FEATURE 4 — Autenticación GitHub
- Device flow OAuth sin backend
- Guardar token de forma segura (electron safeStorage)
- `auth.store.ts` con estado del usuario autenticado
- Página `Auth/AuthPage.tsx`

### FEATURE 5 — Repositorios e Issues
- `github.service.ts` con métodos: `getRepos()`, `getIssues(repo)`
- `useGitHub.ts` hook con caché local en SQLite
- Páginas `Repos/ReposPage.tsx` e `Issues/IssuesPage.tsx`
- Caché de metadata de repos/issues para no depender de conexión en métricas

### FEATURE 6 — Sesión de trabajo (core)
- `session.service.ts`: crear, pausar, reanudar, finalizar sesión
- `useTimer.ts`: lógica del temporizador con pausa, persistencia entre reinicios
- `useSession.ts`: estado completo de la sesión activa
- `session.store.ts`
- Página `Session/SessionPage.tsx` con Timer, Checklist, SessionNotes

### FEATURE 7 — Historial
- Página `History/HistoryPage.tsx` — listado de sesiones por repo
- `SessionCard.tsx` con tiempo acumulado, checklist summary, estado

### FEATURE 8 — Métricas
- Queries de agregación en SQLite (sin librería externa)
- Página `Metrics/MetricsPage.tsx`
- Gráfica semanal de tiempo invertido (usar `recharts` — única excepción de librería UI)
- Cards: tiempo por repo, tasa de completitud de checklists, issues más pesados

### FEATURE 9 — Layout y UI final
- `AppShell.tsx` con sidebar colapsable
- `Sidebar.tsx` con navegación
- Componentes UI primitivos: `Button`, `Badge`, `Input`, `Spinner`
- Aplicar diseño Evergreen completo: colores, tipografía, espaciados
- `EmptyState.tsx` y `ErrorBoundary.tsx`

---

## 8. Instrucciones específicas para Mimi

### Al leer este PLAN.md:
1. Leerlo completo UNA sola vez
2. Identificar ambigüedades o decisiones no tomadas
3. Hacer TODAS las preguntas de una sola vez (no en rondas separadas)
4. Generar `CUSTOM_PLAN.md` con las decisiones tomadas
5. Generar `TASKS.md` con tasks atómicos por feature

### Al generar TASKS.md:
- Cada task debe ser completable en una sola sesión de Copilot sin sobrepasar contexto
- Cada task especifica: qué archivos crear/modificar, qué función implementar, qué no tocar
- Los tasks de una feature NO deben depender de archivos de features futuras
- Formato de cada task:

```markdown
## TASK-[N] — [Nombre del task]
**Feature:** [número de feature]
**Archivos a crear:** lista
**Archivos a modificar:** lista
**Archivos a NO tocar:** lista
**Descripción:** qué hacer exactamente
**Criterio de completitud:** cómo saber que está listo
```

### Optimización de tokens / rate limits:
- Leer cada archivo del repo MÁXIMO una vez por sesión de trabajo
- Si necesita contexto de un archivo ya leído, reutilizar lo que está en contexto
- Implementar un task completo antes de pasar al siguiente
- No generar código especulativo ni scaffolding "para después"
- Si un task es demasiado grande, dividirlo antes de empezar — no a mitad

### Convención de estado de tasks:
```
[ ] — pendiente
[~] — en progreso
[x] — completado
[!] — bloqueado (especificar razón)
```

---

## 9. Preguntas que Mimi DEBE hacer antes de generar CUSTOM_PLAN.md

Mimi debe confirmar estos puntos con el usuario:

1. ¿El diseño de Stitch está disponible como imagen adjunta en esta sesión?
2. ¿Hay alguna pantalla adicional no mencionada aquí que deba incluirse?
3. ¿El timer debe persistir si se cierra y reabre la app con una sesión activa?
4. ¿Los checklists deben poder guardarse como plantillas reutilizables?
5. ¿Las métricas deben incluir exportación a CSV o solo visualización?
6. ¿Hay preferencia de fuente tipográfica específica o Mimi elige basándose en el diseño Evergreen?

---

*Generado como PLAN.md base — a ser refinado por Mimi en CUSTOM_PLAN.md*

---

<ORIGINAL_PLAN>
The original plan is documented in sections 1-9 above this marker.
</ORIGINAL_PLAN>

---

<CUSTOM_PLAN>
## Confirmed Decisions

### Visual Design
- Reference image: plan/image.png (4 Evergreen screens)
- Background: #0e0e0e (main), #161616 (sidebar), #1a1a1a (cards)
- Active accent: #2d4a2d (selected items background), #4a7c4a (active/hover states), #6aaa6a (text highlights and borders)
- Text: #e8e8e8 (primary), #a0a0a0 (secondary/muted), #ffffff (headings)
- Borders: 1px solid rgba(255,255,255,0.08)
- Typography: JetBrains Mono (metrics/numbers/code), Inter (general text). Both loaded via @fontsource packages.
- Timer: large circular arc progress (SVG-based), centered in SessionPage
- Sidebar: collapsible, left-positioned, icons + labels, active item green background

### Screens
6 screens: Auth, Repos, Issues, Session (Active Work), History, Metrics (includes Dashboard view)
The Dashboard is the landing page after auth (combined with Metrics entry point).

### Timer Behavior
When app closes with active session → session status auto-set to 'paused' in SQLite via main process beforeExit/will-quit event. Timer does NOT resume automatically on reopen — user must manually resume.

### Checklist Templates
Additional SQLite table `checklist_templates` and `checklist_template_items`. UI to save current checklist as template and load template into new session. Stored locally only.

### Metrics Export
Visualization only via recharts. No CSV export.

### Tests
Vitest for: electron/db/ queries, electron/ipc/ handlers, src/hooks/useTimer.ts, src/hooks/useSession.ts, src/services/github.service.ts. Coverage target >= 80% on tested files.

### GitHub OAuth
Device Flow (no backend). GitHub OAuth App Client ID stored in `.env` as `VITE_GITHUB_CLIENT_ID` (placeholder: `YOUR_GITHUB_CLIENT_ID`). Token encrypted via `safeStorage` in Electron main process. README documents setup steps.

### Code Review
Automatic code review subagent runs after each feature before commit.

### Documentation
READMEs per main folder + JSDoc on all public functions. English code/comments as per workspace rules.

### Project Root
All files created directly in `/Users/janmx/PROYECTOS/MIS PROYECTOS/apps-projects/ForgeOS-app/`
</CUSTOM_PLAN>

---

<DETAILED_PLAN>
## Problem

DevTrack is a personal desktop application for software development traceability. A developer working on multiple GitHub repositories loses track of: how much actual time they invest per project/issue, whether they are making measurable progress on features, and which issues consume disproportionate time. There is no tool that combines GitHub data (repos, issues) with local time tracking and session-based checklists in a single offline-capable desktop app.

## Solution

Build an Electron desktop app using React 18 + TypeScript (strict), Tailwind CSS v3, SQLite via better-sqlite3, and GitHub OAuth device flow. The app:
1. Authenticates with GitHub (no backend) and fetches the user's repositories and issues.
2. Allows starting a "work session" tied to a specific issue, with a running timer, checklist, and notes.
3. Persists all session data locally in SQLite.
4. Provides analytics: weekly work time graph, per-repo distribution, checklist completion rate.
5. Provides a Dashboard as the landing page with today's stats and recent activity.

The architecture is a standard Electron monorepo with two processes: `electron/` (main process, Node.js, SQLite, IPC handlers) and `src/` (renderer process, React, Zustand, React Router).

---

## Feature 1: Base Scaffolding

### Problem
The project directory is empty except for `plan/`. All tooling, config files, folder structure, and placeholder files must be created before any feature code can be written.

### Solution — Sequential Steps

**Step 1.1 — Initialize package.json**
Run `npm init -y` in the workspace root. Then install all dependencies in one pass:
- Production: `electron`, `react`, `react-dom`, `react-router-dom`, `zustand`, `better-sqlite3`, `@octokit/rest`, `recharts`, `@fontsource/inter`, `@fontsource/jetbrains-mono`
- Dev: `typescript`, `@types/react`, `@types/react-dom`, `@types/better-sqlite3`, `@types/node`, `tailwindcss`, `postcss`, `autoprefixer`, `vite`, `@vitejs/plugin-react`, `electron-builder`, `concurrently`, `wait-on`, `vitest`, `@vitest/coverage-v8`, `electron-vite` (or manual Vite config for renderer)
Use electron-vite for build tooling as it handles the dual-process build cleanly.

**Step 1.2 — TypeScript configuration**
`tsconfig.json` at root: strict mode, target ES2022, module ESNext, paths alias `@/*` → `src/*` and `@electron/*` → `electron/*`. Separate `tsconfig.electron.json` for the main process (CommonJS module, Node types).

**Step 1.3 — Tailwind CSS configuration**
`tailwind.config.js`: content paths include `src/**/*.{ts,tsx}`. Theme extension: custom colors (`evergreen-bg`, `evergreen-sidebar`, `evergreen-card`, `evergreen-accent`, `evergreen-accent-bright`, `evergreen-text`, `evergreen-muted`, `evergreen-border`). Font families: `mono: ['JetBrains Mono', 'monospace']`, `sans: ['Inter', 'sans-serif']`. `postcss.config.js` with tailwindcss + autoprefixer.

**Step 1.4 — electron-builder configuration**
`electron-builder.config.js`: appId `com.devtrack.app`, productName `DevTrack`, directories output `dist`. Mac target: dmg. Win target: nsis. Include `electron/` and built renderer in files. `asar: true`.

**Step 1.5 — Vite configuration**
Use `electron-vite` (`electron.vite.config.ts`) with separate configs for main (electron/main.ts), preload (electron/preload.ts), renderer (src/main.tsx). Renderer uses @vitejs/plugin-react, resolves `@/` alias to `src/`.

**Step 1.6 — Folder structure**
Create all directories and empty placeholder files (with file-header comments only, no logic):
```
electron/
  main.ts
  preload.ts
  ipc/
    auth.ipc.ts
    sessions.ipc.ts
    github.ipc.ts
  db/
    database.ts
    migrations/
      001_initial.sql
    queries/
      sessions.queries.ts
      checklist.queries.ts
      notes.queries.ts
src/
  main.tsx
  App.tsx
  constants/
    ipc.constants.ts
    routes.constants.ts
    db.constants.ts
  types/
    github.types.ts
    session.types.ts
    ipc.types.ts
  store/
    auth.store.ts
    session.store.ts
    ui.store.ts
  services/
    github.service.ts
    session.service.ts
    ipc.bridge.ts
  hooks/
    useTimer.ts
    useGitHub.ts
    useSession.ts
  components/
    Layout/
      AppShell.tsx
      Sidebar.tsx
    ui/
      Button.tsx
      Badge.tsx
      Input.tsx
      Spinner.tsx
  pages/
    Auth/
      AuthPage.tsx
    Repos/
      ReposPage.tsx
    Issues/
      IssuesPage.tsx
    Session/
      SessionPage.tsx
    History/
      HistoryPage.tsx
    Metrics/
      MetricsPage.tsx
```

**Step 1.7 — Constants files (populated)**
- `src/constants/ipc.constants.ts`: export const IPC_CHANNELS with all channel names as UPPER_SNAKE_CASE strings (AUTH_START_DEVICE_FLOW, AUTH_POLL_DEVICE_FLOW, AUTH_SAVE_TOKEN, AUTH_LOAD_TOKEN, AUTH_LOGOUT, SESSIONS_CREATE, SESSIONS_UPDATE, SESSIONS_GET_ALL, SESSIONS_GET_BY_REPO, CHECKLIST_GET, CHECKLIST_ADD, CHECKLIST_TOGGLE, CHECKLIST_DELETE, NOTES_GET, NOTES_UPSERT, GITHUB_GET_REPOS, GITHUB_GET_ISSUES).
- `src/constants/routes.constants.ts`: export ROUTES object with all page paths.
- `src/constants/db.constants.ts`: export TABLE_NAMES object with all table name strings.

**Step 1.8 — Types files (populated)**
- `src/types/github.types.ts`: GitHubRepo interface (id, name, full_name, description, stargazers_count, updated_at, open_issues_count, html_url), GitHubIssue interface (id, number, title, body, state, labels, created_at, updated_at, html_url, repository_full_name).
- `src/types/session.types.ts`: WorkSession interface, ChecklistItem interface, SessionNote interface, IssueSnapshot interface, ChecklistTemplate interface, ChecklistTemplateItem interface. All matching exact SQLite schema columns plus optional frontend fields.
- `src/types/ipc.types.ts`: IpcResponse<T> generic wrapper { success: boolean, data?: T, error?: string }.

**Step 1.9 — READMEs**
Create README.md at root (project overview, setup, run commands), `electron/README.md` (main process responsibilities, IPC pattern), `src/README.md` (renderer responsibilities, state management pattern).

---

## Feature 2: Database

### Problem
SQLite must be initialized, migrated, and queried from the Electron main process. better-sqlite3 is synchronous and must never run in the renderer.

### Solution — Sequential Steps

**Step 2.1 — Migration SQL**
`electron/db/migrations/001_initial.sql`: The 4 tables from the PLAN schema (work_sessions, checklist_items, session_notes, issue_snapshots) PLUS the new template tables:
```sql
CREATE TABLE IF NOT EXISTS checklist_templates (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS checklist_template_items (
  id          TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES checklist_templates(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);
```

**Step 2.2 — database.ts**
`electron/db/database.ts`: imports `better-sqlite3` and `path`, `app` from electron. Database file stored at `app.getPath('userData')/devtrack.db`. Function `initDatabase()`: opens connection, enables WAL mode (`PRAGMA journal_mode=WAL`), reads and executes `001_initial.sql` via `fs.readFileSync`. Exports `getDb()` singleton getter. Called once in `main.ts` on app ready.

**Step 2.3 — sessions.queries.ts**
Functions: `createSession(data)`, `updateSession(id, data)`, `getSessionById(id)`, `getSessionsByRepo(repoName)`, `getAllSessions()`, `getActiveSession()`. All use parameterized queries (no string interpolation). Return typed objects matching `WorkSession`.

**Step 2.4 — checklist.queries.ts**
Functions: `addChecklistItem(sessionId, text)`, `toggleChecklistItem(id, checked)`, `deleteChecklistItem(id)`, `getChecklistBySession(sessionId)`, `createTemplate(name)`, `addTemplateItem(templateId, text, position)`, `getTemplates()`, `getTemplateItems(templateId)`, `deleteTemplate(id)`. Return typed objects.

**Step 2.5 — notes.queries.ts**
Functions: `upsertNote(sessionId, content)` (insert or replace), `getNoteBySession(sessionId)`. Return typed `SessionNote`.

**Step 2.6 — Vitest tests**
`electron/db/__tests__/queries.test.ts`: Use in-memory SQLite (`:memory:` path) to test all CRUD operations. Test: create session, get by id, update status, get active session, add checklist item, toggle it, create template with items. Coverage >= 80%.

---

## Feature 3: IPC Bridge

### Problem
Electron IPC requires strict separation: main process registers handlers via `ipcMain.handle()`, preload exposes them to renderer via `contextBridge`, renderer calls them via the typed bridge. All channels must use the constant names from `ipc.constants.ts`.

### Solution — Sequential Steps

**Step 3.1 — preload.ts**
Uses `contextBridge.exposeInMainWorld('electronAPI', { ... })`. Exposes one function per IPC channel using `ipcRenderer.invoke(IPC_CHANNELS.CHANNEL_NAME, ...args)`. All channels exposed: auth (4 channels), sessions (4 channels), checklist (7 channels), notes (2 channels), github (2 channels). TypeScript type for the exposed API defined inline and exported as `ElectronAPI` interface.

**Step 3.2 — ipc.bridge.ts**
`src/services/ipc.bridge.ts`: Imports `ElectronAPI` type. Accesses `window.electronAPI` with type assertion. Exports one async function per channel with proper argument and return types using `IpcResponse<T>`. This is the only file in renderer that touches `window.electronAPI`.

**Step 3.3 — auth.ipc.ts**
Handlers:
- `AUTH_START_DEVICE_FLOW`: calls GitHub device flow API (`https://github.com/login/device/code`) with client_id, scope `repo,user`. Returns `{ device_code, user_code, verification_uri, expires_in, interval }`.
- `AUTH_POLL_DEVICE_FLOW`: polls `https://github.com/login/oauth/access_token` with device_code. Returns token or error code.
- `AUTH_SAVE_TOKEN`: encrypts token with `safeStorage.encryptString`, stores in electron-store or a simple JSON file in userData.
- `AUTH_LOAD_TOKEN`: decrypts stored token, returns it. Returns null if not found.
- `AUTH_LOGOUT`: deletes stored token file/key.

**Step 3.4 — sessions.ipc.ts**
Wraps all functions from `sessions.queries.ts` and `checklist.queries.ts` and `notes.queries.ts`. Each handler calls the appropriate query function and returns `IpcResponse<T>`. Error handling: try/catch, returns `{ success: false, error: err.message }`.

**Step 3.5 — github.ipc.ts**
- `GITHUB_GET_REPOS`: uses `@octokit/rest` authenticated with the stored token. Calls `octokit.repos.listForAuthenticatedUser({ sort: 'updated', per_page: 50 })`. Returns mapped `GitHubRepo[]`.
- `GITHUB_GET_ISSUES`: `octokit.issues.listForRepo({ owner, repo, state: 'open', per_page: 50 })`. Returns mapped `GitHubIssue[]`.

**Step 3.6 — main.ts**
Full implementation: creates BrowserWindow with webPreferences `preload`, `contextIsolation: true`, `nodeIntegration: false`. Calls `initDatabase()`. Imports and calls `registerAuthHandlers()`, `registerSessionHandlers()`, `registerGithubHandlers()`. Handles `will-quit` event: if there is an active session (call `getActiveSession()`), calls `updateSession(id, { status: 'paused', ended_at: new Date().toISOString() })`. Loads renderer URL (dev: localhost:5173, prod: file:// dist).

**Step 3.7 — Vitest tests**
`electron/ipc/__tests__/ipc.test.ts`: Mock `ipcMain`, `safeStorage`, `@octokit/rest`. Test that each handler is registered and returns proper `IpcResponse` shape. Test session handler wraps query errors correctly.

---

## Feature 4: GitHub Authentication

### Problem
GitHub OAuth device flow requires polling an endpoint until the user authorizes. The token must be stored securely. The auth state must be globally accessible in the renderer.

### Solution — Sequential Steps

**Step 4.1 — auth.store.ts**
Zustand store: `{ user: GitHubUser | null, token: string | null, isLoading: boolean, isAuthenticated: boolean, setUser, setToken, logout }`. `GitHubUser` type: `{ login: string, name: string, avatar_url: string }`.

**Step 4.2 — AuthPage.tsx**
`src/pages/Auth/AuthPage.tsx`: On mount, calls `ipcBridge.loadToken()`. If token exists, fetches user via Octokit (or a `GITHUB_GET_USER` channel), sets store, redirects to `/`. If no token: shows DevTrack logo, "Connect with GitHub" button. On button click: calls `ipcBridge.startDeviceFlow()`, shows `user_code` in a styled box with "Copy Code" button and link to `verification_uri`. Starts polling (every `interval` seconds) via `ipcBridge.pollDeviceFlow(device_code)`. On success: saves token, fetches user, redirects. Polling stops on `access_denied` or `expired_token` errors.

**Step 4.3 — App.tsx and routing**
`src/App.tsx`: React Router v6 setup. Protected route wrapper: if `!isAuthenticated`, redirect to `/auth`. Routes: `/auth` → AuthPage, `/` → Dashboard (MetricsPage), `/repos` → ReposPage, `/repos/:owner/:repo/issues` → IssuesPage, `/session` → SessionPage, `/history` → HistoryPage, `/metrics` → MetricsPage.

**Step 4.4 — src/main.tsx**
Imports Inter and JetBrains Mono from @fontsource. Renders `<App />` with `<BrowserRouter>`. Imports `tailwind.css`.

**Step 4.5 — Vitest tests**
`src/__tests__/auth.test.ts`: Mock ipcBridge. Test: AuthPage shows device code after startDeviceFlow; polling redirects on success; store updates correctly.

---

## Feature 5: Repositories and Issues

### Problem
Repos and issues are fetched from GitHub API and must be cached locally in SQLite to enable offline viewing in metrics. Repos list needs search/filter. Issues list is per-repo.

### Solution — Sequential Steps

**Step 5.1 — Add cache table to migration**
Add to `001_initial.sql` (or create `002_cache.sql`):
```sql
CREATE TABLE IF NOT EXISTS repo_cache (
  full_name   TEXT PRIMARY KEY,
  data        TEXT NOT NULL, -- JSON blob of GitHubRepo
  cached_at   TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS issue_cache (
  id          TEXT PRIMARY KEY,
  repo_name   TEXT NOT NULL,
  data        TEXT NOT NULL, -- JSON blob of GitHubIssue
  cached_at   TEXT NOT NULL
);
```
Update `database.ts` to run any new migration files found in migrations/ in alphabetical order.

**Step 5.2 — github.service.ts**
`src/services/github.service.ts`: `getRepos()` → calls `ipcBridge.getRepos()`, returns `GitHubRepo[]`. `getIssues(owner, repo)` → calls `ipcBridge.getIssues(owner, repo)`, returns `GitHubIssue[]`. No caching logic here (cache is on main process side).

**Step 5.3 — Cache on IPC side**
Update `github.ipc.ts` handlers: after fetching, upsert results into `repo_cache` / `issue_cache` tables. On error (network offline), fall back to reading from cache. Return cached data with `{ cached: true }` flag in response.

**Step 5.4 — useGitHub.ts**
Hook: `useGitHub()` returns `{ repos, issues, loadRepos, loadIssues, isLoading, error }`. Uses `github.service.ts`. `loadRepos()` sets loading, fetches, updates local state. `loadIssues(owner, repo)` same. Error state from IpcResponse.

**Step 5.5 — ReposPage.tsx**
`src/pages/Repos/ReposPage.tsx`: On mount calls `loadRepos()`. Shows search input (client-side filter by `full_name` and `description`). Grid/list of repo cards: repo name (bold), description (muted), star count (with ⭐ icon), last updated (relative time), open issues count, "View Issues" button that navigates to `/repos/:owner/:repo/issues`. Matches Repositorios Evergreen screen: dark card with subtle green-tinted border on hover.

**Step 5.6 — IssuesPage.tsx**
`src/pages/Issues/IssuesPage.tsx`: Reads `owner`/`repo` from URL params. On mount calls `loadIssues(owner, repo)`. Header shows repo name. List of issue cards: issue number, title, labels as `<Badge>`, created date. "Start Session" button on each card → navigates to `/session?issueId=X&repo=owner/repo` with state. Back button to repos.

---

## Feature 6: Work Session (Core)

### Problem
The work session is the core feature. It requires: a persistent timer (survives renderer navigation but not app close), checklist CRUD, notes CRUD, session state management (active/paused/completed), and clear UI.

### Solution — Sequential Steps

**Step 6.1 — session.store.ts**
Zustand store: `{ activeSession: WorkSession | null, checklist: ChecklistItem[], note: string, elapsedMs: number, timerStatus: 'idle' | 'running' | 'paused', setActiveSession, setChecklist, setNote, setElapsedMs, setTimerStatus, reset }`.

**Step 6.2 — useTimer.ts**
`src/hooks/useTimer.ts`: Takes `initialMs` and `status`. Uses `setInterval` (100ms tick) when status is 'running'. Returns `{ elapsedMs, formattedTime }`. `formattedTime` is `MM:SS` (or `HH:MM:SS` if >= 1 hour) formatted via string padding. Cleans up interval on unmount. Does NOT persist to SQLite — that's done by session.service.ts.

**Step 6.3 — session.service.ts**
`src/services/session.service.ts`:
- `createSession(repo, issue)`: calls `ipcBridge.createSession()`, returns new `WorkSession`.
- `pauseSession(id, elapsedMs)`: calls `ipcBridge.updateSession({ status: 'paused', duration_ms: elapsedMs })`.
- `resumeSession(id)`: calls `ipcBridge.updateSession({ status: 'activa' })`.
- `finishSession(id, elapsedMs, note)`: calls `ipcBridge.updateSession({ status: 'finalizada', ended_at: now, duration_ms: elapsedMs, result_note: note })`, also saves issue snapshot via `ipcBridge.getIssues()` to fetch current state then upsert snapshot.
- `loadActiveSession()`: calls `ipcBridge.getActiveSession()`, returns session or null.

**Step 6.4 — useSession.ts**
`src/hooks/useSession.ts`: Orchestrates session lifecycle. On mount: calls `session.service.loadActiveSession()`, if found populates store. Exposes `startSession(issue, repo)`, `pauseSession()`, `resumeSession()`, `finishSession(note)`. Each method updates `session.store`. Returns all store values plus `startSession`, `pauseSession`, `resumeSession`, `finishSession`, `addChecklistItem`, `toggleChecklistItem`, `deleteChecklistItem`, `saveNote`.

**Step 6.5 — SessionPage.tsx**
`src/pages/Session/SessionPage.tsx`:
- Left panel: reads `issue` from router state. Shows issue title, repo name, labels.
- Center: the big circular timer SVG (r=80, circumference=502, stroke-dashoffset animated based on elapsed/target). Time in JetBrains Mono, large. Status text (RUNNING / PAUSED). Buttons: "INICIAR SESIÓN" (if idle), "PAUSAR" / "REANUDAR", "FINALIZAR" (opens confirmation modal).
- Right panel: Checklist section with input to add item, list of items with checkbox and delete button. Below: notes textarea. Template selector dropdown (load template items into session checklist). "Save as template" button.
- Uses `useSession()` and `useTimer()`.
- If no active session and no issue in router state: redirect to `/repos`.

**Step 6.6 — Vitest tests**
`src/__tests__/session.test.ts`: Test `useTimer` with vitest fake timers. Test `useSession` mocking ipcBridge and service. Test timer formats time correctly. Test pause/resume cycle.

---

## Feature 7: History

### Problem
Developers need to review past sessions per repository to understand time invested.

### Solution — Sequential Steps

**Step 7.1 — HistoryPage.tsx**
`src/pages/History/HistoryPage.tsx`: Calls `ipcBridge.getAllSessions()` on mount. Groups by `repo_name`. Repo selector dropdown at top. Shows list of session cards for selected repo. Each card: issue title, start date, duration (formatted from duration_ms), status badge, checklist completion (X/Y items checked), result note preview. Sorted by `started_at` desc.

**Step 7.2 — SessionCard component**
`src/components/SessionCard.tsx`: Presentational component. Props: `session: WorkSession`, `checklist: ChecklistItem[]`. Shows all summary data. Green badge for 'finalizada', yellow for 'paused'.

---

## Feature 8: Metrics

### Problem
Developers need visual feedback on their progress: how much time per week, which repos get most attention, commit consistency.

### Solution — Sequential Steps

**Step 8.1 — Aggregation queries**
`electron/db/queries/metrics.queries.ts`:
- `getWeeklyTimeByDay()`: groups work_sessions by day of week (strftime('%w', started_at)), sums duration_ms.
- `getTimeByRepo()`: groups by repo_name, sums duration_ms.
- `getChecklistCompletionRate()`: for all sessions, count total vs checked checklist items.
- `getTotalTime()`: sum all duration_ms.
- `getTodayTime()`: sum duration_ms where date(started_at) = date('now').
- `getActiveReposCount()`: count distinct repo_name where started_at >= 7 days ago.
- Add corresponding IPC channel `METRICS_GET_ALL` in sessions.ipc.ts.

**Step 8.2 — MetricsPage.tsx**
`src/pages/Metrics/MetricsPage.tsx`: Two modes — top section is Dashboard (landing page), bottom/tab is Analytics.
- Dashboard section: greeting based on time of day (buenos días/tardes/noches + "artesano."), TRABAJO HOY card, REPOS ACTIVOS card, TASA ÉXITO card. "Repositorios Activos" table. "Issues Recientes" list.
- Analytics section: Weekly workflow chart (recharts AreaChart or LineChart, data from `getWeeklyTimeByDay()`). Repo distribution (recharts PieChart/RadialBarChart). Commits consistent counter. Recharts only — no other chart library.
- Chart colors: evergreen accent colors, dark background, no grid lines or subtle ones.

---

## Feature 9: Layout and Final UI

### Problem
Navigation, shell, and UI primitives must be implemented with the Evergreen visual design applied consistently across all pages.

### Solution — Sequential Steps

**Step 9.1 — UI Primitives**
- `Button.tsx`: variants: `primary` (green bg), `secondary` (dark bg + border), `ghost` (transparent + border on hover), `danger` (red-tinted). Size: `sm`, `md`, `lg`. Tailwind classes only.
- `Badge.tsx`: variants: `green`, `yellow`, `red`, `gray`. Small pill shape.
- `Input.tsx`: dark bg, evergreen border, focus ring green.
- `Spinner.tsx`: SVG spinning circle in evergreen accent color.
- `EmptyState.tsx`: centered icon + title + subtitle. For empty repo/issue/session lists.
- `ErrorBoundary.tsx`: React class component, catches render errors, shows error screen.

**Step 9.2 — Sidebar.tsx**
`src/components/Layout/Sidebar.tsx`:
- Width: 220px expanded, 56px collapsed. Toggle via `ui.store.ts` `isSidebarCollapsed`.
- Top: "Evergreen" text logo (or icon-only when collapsed).
- Nav items: Dashboard (⚡), Repositorios (📦), Trabajo Activo (▶), Analíticas (📊), Settings (⚙).
- Active item: evergreen-accent bg, bright green text.
- Bottom: user avatar + login name (from auth.store), logout button.
- Smooth CSS transition on width change (`transition-all duration-200`).

**Step 9.3 — AppShell.tsx**
`src/components/Layout/AppShell.tsx`: Flex layout: Sidebar + main content area. Main area: flex-1, overflow-y-auto, padding. Renders `<Outlet />` from React Router.

**Step 9.4 — Global styles**
`src/index.css` (or `src/styles/globals.css`): Import Tailwind directives. Set `body` background to evergreen-bg. Set base font to Inter. Set monospace elements to JetBrains Mono. Custom scrollbar styles (thin, dark, green thumb).

**Step 9.5 — Apply Evergreen design to all pages**
Review each page component and ensure: correct background colors, border styles, font usage, hover states, active states, spacing. Verify sidebar navigation works for all routes. Verify auth redirect works. Verify all Zustand stores connect correctly.

**Step 9.6 — electron-builder final verification**
Ensure `electron-builder.config.js` correctly references built files. Test `npm run build` produces working dist. Verify app launches, auth flow works end-to-end (with placeholder client ID showing a "configure" message).
</DETAILED_PLAN>