# DevTrack — Tasks

## Problem
DevTrack is a personal desktop application for software development traceability. Developers working on multiple GitHub repositories lose track of time invested per project/issue, progress on features, and which issues consume disproportionate time. No existing tool combines GitHub data with local time tracking and session-based checklists in a single offline-capable desktop app.

## Solution
An Electron desktop app (React 18 + TypeScript strict, Tailwind CSS v3, SQLite via better-sqlite3, GitHub OAuth device flow) that: authenticates with GitHub, fetches repos/issues, runs work sessions with timer + checklist + notes, persists all data locally in SQLite, and provides analytics via recharts. Architecture: Electron main process (Node.js, SQLite, IPC) + renderer process (React, Zustand, React Router).

---

### Feature 1: Base Scaffolding
Initialize the entire project structure: tooling, config files, folder hierarchy, placeholder files with headers, constants, types, and READMEs.

  - [x] Initialize package.json with all production and dev dependencies using npm. Production: electron, react, react-dom, react-router-dom, zustand, better-sqlite3, @octokit/rest, recharts, @fontsource/inter, @fontsource/jetbrains-mono. Dev: typescript, @types/react, @types/react-dom, @types/better-sqlite3, @types/node, tailwindcss, postcss, autoprefixer, vite, @vitejs/plugin-react, electron-builder, concurrently, wait-on, vitest, @vitest/coverage-v8, electron-vite.
  - [x] Create tsconfig.json (strict, ES2022, ESNext modules, path aliases @/* → src/*, @electron/* → electron/*) and tsconfig.electron.json (CommonJS, Node types for main process).
  - [x] Create tailwind.config.js with custom evergreen color tokens (evergreen-bg:#0e0e0e, evergreen-sidebar:#161616, evergreen-card:#1a1a1a, evergreen-accent:#2d4a2d, evergreen-accent-bright:#6aaa6a, evergreen-text:#e8e8e8, evergreen-muted:#a0a0a0, evergreen-border:rgba(255,255,255,0.08)). Custom fonts: mono JetBrains Mono, sans Inter. Create postcss.config.js.
  - [x] Create electron.vite.config.ts using electron-vite with separate configs for main (electron/main.ts), preload (electron/preload.ts), and renderer (src/main.tsx). Add @vitejs/plugin-react and @ alias for renderer.
  - [x] Create electron-builder.config.js: appId com.devtrack.app, productName DevTrack, asar true, Mac dmg target, Win nsis target. Output to dist/.
  - [x] Create all directory structure and placeholder files (with file-header comment only): electron/main.ts, electron/preload.ts, electron/ipc/auth.ipc.ts, electron/ipc/sessions.ipc.ts, electron/ipc/github.ipc.ts, electron/db/database.ts, electron/db/migrations/001_initial.sql, electron/db/queries/sessions.queries.ts, electron/db/queries/checklist.queries.ts, electron/db/queries/notes.queries.ts.
  - [x] Create all src/ placeholder files: src/main.tsx, src/App.tsx, src/constants/ipc.constants.ts, src/constants/routes.constants.ts, src/constants/db.constants.ts, src/types/github.types.ts, src/types/session.types.ts, src/types/ipc.types.ts, src/store/auth.store.ts, src/store/session.store.ts, src/store/ui.store.ts, src/services/github.service.ts, src/services/session.service.ts, src/services/ipc.bridge.ts, src/hooks/useTimer.ts, src/hooks/useGitHub.ts, src/hooks/useSession.ts.
  - [x] Create all page and component placeholder files: src/components/Layout/AppShell.tsx, src/components/Layout/Sidebar.tsx, src/components/ui/Button.tsx, src/components/ui/Badge.tsx, src/components/ui/Input.tsx, src/components/ui/Spinner.tsx, src/pages/Auth/AuthPage.tsx, src/pages/Repos/ReposPage.tsx, src/pages/Issues/IssuesPage.tsx, src/pages/Session/SessionPage.tsx, src/pages/History/HistoryPage.tsx, src/pages/Metrics/MetricsPage.tsx.
  - [x] Populate src/constants/ipc.constants.ts with IPC_CHANNELS object (all channel names as UPPER_SNAKE_CASE strings for auth, sessions, checklist, notes, github, metrics). Populate src/constants/routes.constants.ts with ROUTES object. Populate src/constants/db.constants.ts with TABLE_NAMES object.
  - [x] Populate src/types/github.types.ts (GitHubRepo, GitHubIssue, GitHubUser interfaces). Populate src/types/session.types.ts (WorkSession, ChecklistItem, SessionNote, IssueSnapshot, ChecklistTemplate, ChecklistTemplateItem). Populate src/types/ipc.types.ts (IpcResponse<T> generic).
  - [x] Create README.md at root (project overview, setup instructions, run commands, env variables). Create electron/README.md (main process responsibilities, IPC pattern). Create src/README.md (renderer responsibilities, state management, routing).
  - [x] Add npm scripts to package.json: dev (electron-vite dev), build (electron-vite build && electron-builder), preview, test (vitest), test:coverage (vitest --coverage).
  - [x] Run build/syntax check: execute npm run dev briefly to verify Vite starts without errors, check TypeScript with tsc --noEmit, run prettier --check on all ts/tsx files (install prettier if needed).
  - [x] Pass code review
  - [x] Commit

### Feature 2: Database
Implement SQLite connection, migrations, and all query functions for sessions, checklist (including templates), and notes.

  - [x] Write electron/db/migrations/001_initial.sql with all 6 tables: work_sessions, checklist_items, session_notes, issue_snapshots, checklist_templates, checklist_template_items (with IF NOT EXISTS, proper foreign keys, ON DELETE CASCADE).
  - [x] Implement electron/db/database.ts: better-sqlite3 singleton, WAL mode pragma, reads and executes all .sql files in migrations/ alphabetically, exports getDb() getter. Called once on app ready.
  - [x] Implement electron/db/queries/sessions.queries.ts: createSession(data), updateSession(id, data), getSessionById(id), getSessionsByRepo(repoName), getAllSessions(), getActiveSession(). All parameterized, return typed WorkSession objects.
  - [x] Implement electron/db/queries/checklist.queries.ts: addChecklistItem(sessionId, text), toggleChecklistItem(id, checked), deleteChecklistItem(id), getChecklistBySession(sessionId), createTemplate(name), addTemplateItem(templateId, text, position), getTemplates(), getTemplateItems(templateId), deleteTemplate(id). Return typed objects.
  - [x] Implement electron/db/queries/notes.queries.ts: upsertNote(sessionId, content) using INSERT OR REPLACE, getNoteBySession(sessionId). Return typed SessionNote.
  - [x] Create electron/db/queries/metrics.queries.ts: getWeeklyTimeByDay(), getTimeByRepo(), getChecklistCompletionRate(), getTotalTime(), getTodayTime(), getActiveReposCount(). All using raw SQLite aggregation queries (no ORM).
  - [x] Write Vitest tests in electron/db/__tests__/queries.test.ts using in-memory SQLite (:memory:). Test: create session, get by id, update status, get active session, add/toggle/delete checklist item, create template with items, upsert note, metrics aggregation queries. Coverage >= 80%.
  - [x] Run all tests: vitest run electron/db/__tests__/ — fix any failures before proceeding.
  - [ ] Run build/syntax check: tsc --noEmit, prettier --check.
  - [x] Pass code review
  - [x] Commit

### Feature 3: IPC Bridge
Implement the full Electron IPC layer: preload contextBridge, typed renderer bridge, all IPC handlers (auth, sessions/checklist/notes, github), and main.ts wiring.

  - [x] Implement electron/preload.ts: contextBridge.exposeInMainWorld('electronAPI', { ... }) exposing one ipcRenderer.invoke() call per IPC_CHANNELS entry. Define and export ElectronAPI TypeScript interface inline.
  - [x] Implement src/services/ipc.bridge.ts: access window.electronAPI, export one typed async function per channel (using IpcResponse<T> return types). This is the only renderer file that touches window.electronAPI.
  - [x] Implement electron/ipc/auth.ipc.ts: AUTH_START_DEVICE_FLOW (POST to github.com/login/device/code with client_id from env + scope repo,user), AUTH_POLL_DEVICE_FLOW (POST to github.com/login/oauth/access_token with device_code), AUTH_SAVE_TOKEN (safeStorage.encryptString + write to userData/token.enc), AUTH_LOAD_TOKEN (read + safeStorage.decryptString), AUTH_LOGOUT (delete token file). Export registerAuthHandlers().
  - [x] Implement electron/ipc/sessions.ipc.ts: handlers for SESSIONS_CREATE, SESSIONS_UPDATE, SESSIONS_GET_ALL, SESSIONS_GET_BY_REPO, SESSIONS_GET_ACTIVE, CHECKLIST_GET, CHECKLIST_ADD, CHECKLIST_TOGGLE, CHECKLIST_DELETE, NOTES_GET, NOTES_UPSERT, TEMPLATES_GET, TEMPLATES_CREATE, TEMPLATES_GET_ITEMS, TEMPLATES_DELETE, METRICS_GET_ALL. Each wraps query function in try/catch returning IpcResponse<T>. Export registerSessionHandlers().
  - [x] Implement electron/ipc/github.ipc.ts: GITHUB_GET_REPOS (octokit.repos.listForAuthenticatedUser, map to GitHubRepo[], upsert repo_cache), GITHUB_GET_ISSUES (octokit.issues.listForRepo, map to GitHubIssue[], upsert issue_cache, fallback to cache on error), GITHUB_GET_USER (octokit.users.getAuthenticated). Export registerGithubHandlers(). Add cache tables to migration if not done in Feature 2.
  - [x] Implement electron/main.ts: BrowserWindow with webPreferences (preload path, contextIsolation:true, nodeIntegration:false). Call initDatabase(). Register all handlers. Handle will-quit: if active session exists, set status to 'paused'. Load renderer URL (dev: http://localhost:5173, prod: file:// path to index.html). Handle app lifecycle (ready, window-all-closed, activate for macOS).
  - [x] Write Vitest tests in electron/ipc/__tests__/ipc.test.ts: mock ipcMain, safeStorage, @octokit/rest, fs. Test each handler returns correct IpcResponse shape on success and on error. Test session handler wraps query errors. Test auth handler saves/loads token correctly.
  - [x] Run all tests: vitest run electron/ipc/__tests__/ — fix any failures before proceeding.
  - [x] Run build/syntax check: tsc --noEmit, prettier --check.
  - [x] Pass code review
  - [x] Commit

### Feature 4: GitHub Authentication
Implement GitHub OAuth device flow in AuthPage, auth Zustand store, React Router setup, and app entry point.

  - [x] Implement src/store/auth.store.ts: Zustand store with { user: GitHubUser | null, token: string | null, isLoading: boolean, isAuthenticated: boolean, setUser, setToken, logout }. logout() resets user and token.
  - [x] Implement src/store/ui.store.ts: Zustand store with { isSidebarCollapsed: boolean, toggleSidebar, setSidebarCollapsed }.
  - [x] Implement src/pages/Auth/AuthPage.tsx: On mount, call ipcBridge.loadToken(). If token: fetch user via ipcBridge.getUser(), set auth store, redirect to /. If no token: show DevTrack branding, "Connect with GitHub" button. On button click: call ipcBridge.startDeviceFlow(), display user_code in styled box with "Copy Code" button and link to verification_uri. Poll ipcBridge.pollDeviceFlow(device_code) every interval seconds. On success: save token, fetch user, redirect to /. On error (access_denied, expired_token): show error message and reset.
  - [x] Implement src/App.tsx: React Router v6 BrowserRouter. ProtectedRoute component (redirect to /auth if !isAuthenticated). Routes: /auth → AuthPage (unprotected), / → MetricsPage (dashboard), /repos → ReposPage, /repos/:owner/:repo/issues → IssuesPage, /session → SessionPage, /history → HistoryPage, /metrics → MetricsPage. All non-auth routes use AppShell layout (nested routes with Outlet).
  - [x] Implement src/main.tsx: import @fontsource/inter/400.css and @fontsource/jetbrains-mono/400.css. Import src/index.css. Render <App /> with createRoot.
  - [x] Create src/index.css: Tailwind directives (@tailwind base/components/utilities). body { background: #0e0e0e, font-family: Inter }. Custom scrollbar (thin, dark bg, green thumb). Monospace elements use JetBrains Mono.
  - [ ] Create .env file at root with VITE_GITHUB_CLIENT_ID=YOUR_GITHUB_CLIENT_ID placeholder. Create .env.example with same content. Add .env to .gitignore (or verify it's there).
  - [x] Write Vitest tests in src/store/__tests__/auth.store.test.ts: mock ipcBridge. Test: AuthPage shows Connect button when no token; shows device_code after startDeviceFlow; redirects after successful poll; auth store updates correctly on setUser and logout.
  - [x] Run all tests: vitest run src/store/__tests__/ — fix any failures.
  - [x] Run build/syntax check: tsc --noEmit, prettier --check.
  - [x] Pass code review
  - [x] Commit

### Feature 5: Repositories and Issues
Implement GitHub repos/issues fetching, local cache in SQLite, useGitHub hook, ReposPage, and IssuesPage.

  - [ ] Add repo_cache and issue_cache tables to migration (001_initial.sql or new 002_cache.sql). Update database.ts migration runner if adding new file. Add corresponding queries: upsertRepoCache(repo), getRepoCaches(), upsertIssueCache(issue), getIssuesByRepo(repoName).
  - [x] Implement src/services/github.service.ts: getRepos() calls ipcBridge.getRepos() returns GitHubRepo[]. getIssues(owner, repo) calls ipcBridge.getIssues(owner, repo) returns GitHubIssue[]. No caching logic here.
  - [x] Implement src/hooks/useGitHub.ts: { repos, issues, loadRepos, loadIssues, isLoading, error }. loadRepos() sets isLoading true, calls github.service.getRepos(), sets repos state, handles error from IpcResponse. loadIssues(owner, repo) same pattern.
  - [x] Implement src/pages/Repos/ReposPage.tsx: On mount calls loadRepos(). Search input for client-side filter by name/description. Spinner while loading. EmptyState if no repos. Grid of repo cards: name (bold mono), description (muted), ⭐ stars, 🔴 open issues, last updated relative time (use Intl.RelativeTimeFormat). "View Issues" button navigates to /repos/:owner/:repo/issues. Card dark bg with evergreen-border, hover: evergreen-accent border tint.
  - [x] Implement src/pages/Issues/IssuesPage.tsx: reads :owner/:repo from URL params. On mount calls loadIssues(). Header: repo full name + back button to /repos. Spinner while loading. EmptyState if no open issues. List of issue cards: #number, title, labels as <Badge>, created_at date. "Start Session" button navigates to /session with router state {issue, repo}.
  - [x] Run build/syntax check: tsc --noEmit, check app renders ReposPage without errors in dev mode.
  - [x] Pass code review
  - [x] Commit

### Feature 6: Work Session (Core)
Implement the timer hook, session service, session store, checklist template support, and SessionPage — the core feature of the app.

  - [x] Implement src/store/session.store.ts: Zustand store with { activeSession: WorkSession | null, checklist: ChecklistItem[], templates: ChecklistTemplate[], note: string, elapsedMs: number, timerStatus: 'idle' | 'running' | 'paused', setActiveSession, setChecklist, setTemplates, setNote, setElapsedMs, setTimerStatus, reset }.
  - [x] Implement src/hooks/useTimer.ts: takes { initialMs, status } props. Uses setInterval (100ms tick) when status is 'running'. Accumulates elapsed time starting from initialMs. Returns { elapsedMs, formattedTime }. formattedTime: MM:SS if < 1 hour, HH:MM:SS otherwise (zero-padded with String.padStart). Cleans up on unmount. Does not write to SQLite.
  - [x] Implement src/services/session.service.ts: createSession(repo, issue) → ipcBridge.createSession(). pauseSession(id, elapsedMs) → ipcBridge.updateSession({status:'paused', duration_ms:elapsedMs}). resumeSession(id) → ipcBridge.updateSession({status:'activa'}). finishSession(id, elapsedMs, note) → ipcBridge.updateSession({status:'finalizada', ended_at, duration_ms, result_note}). loadActiveSession() → ipcBridge.getActiveSession().
  - [x] Implement src/hooks/useSession.ts: on mount calls loadActiveSession() and populates session store. Exposes startSession(issue, repo), pauseSession(), resumeSession(), finishSession(note), addChecklistItem(text), toggleChecklistItem(id), deleteChecklistItem(id), saveNote(content), loadTemplates(), applyTemplate(templateId), saveAsTemplate(name). Each updates session.store accordingly.
  - [x] Implement src/pages/Session/SessionPage.tsx layout and timer section: reads issue+repo from router state (if missing: redirect to /repos). Left panel: issue title, repo name, labels as Badge. Center: SVG circular progress arc (r=80, cx=100, cy=100, strokeDasharray=502, strokeDashoffset animated based on elapsedMs). Time display in JetBrains Mono large font. Status text. Buttons: INICIAR SESIÓN (if idle), PAUSAR/REANUDAR, FINALIZAR (opens confirmation modal asking for final note).
  - [x] Implement SessionPage right panel: checklist section with text input + "Add" button. List of ChecklistItem with checkbox, text, delete button. Divider. "Templates" dropdown selector (load templates from store). "Apply Template" button. "Save as Template" button (prompts for name). Notes textarea below. Auto-save note on blur (calls saveNote). All actions via useSession().
  - [x] Write Vitest tests in src/__tests__/session.test.ts: use vitest fake timers for useTimer. Test: timer increments correctly every 100ms, formats time as MM:SS, formats > 1hr as HH:MM:SS, stops on pause. Mock ipcBridge for useSession tests: test startSession creates session in store, pauseSession updates status, finishSession resets store.
  - [x] Run all tests: vitest run src/__tests__/session.test.ts — fix any failures.
  - [x] Run build/syntax check: tsc --noEmit, prettier --check.
  - [x] Pass code review
  - [x] Commit

### Feature 7: History
Implement the history page showing past work sessions grouped by repository.

  - [ ] Implement src/components/SessionCard.tsx: presentational component. Props: session WorkSession, checklist ChecklistItem[]. Shows: issue title, started_at formatted date, duration_ms formatted (HH:MM:SS), status Badge (green=finalizada, yellow=paused, gray=other), checklist summary (X/Y items checked), result_note preview (truncated to 80 chars). No logic, only render.
  - [ ] Implement src/pages/History/HistoryPage.tsx: on mount calls ipcBridge.getAllSessions() and ipcBridge.getChecklistBySession() for each session. Groups sessions by repo_name. Repo selector dropdown at top (list of unique repos). Shows SessionCard list for selected repo sorted by started_at desc. Spinner while loading. EmptyState if no sessions. Total time for selected repo shown in header area.
  - [ ] Run build/syntax check: tsc --noEmit.
  - [ ] Pass code review
  - [ ] Commit

### Feature 8: Metrics and Dashboard
Implement aggregation queries, MetricsPage with Dashboard landing view and Analytics view using recharts.

  - [ ] Add METRICS_GET_ALL IPC channel to IPC_CHANNELS constant, register handler in sessions.ipc.ts that calls all metrics.queries.ts functions and returns combined metrics object { weeklyByDay, byRepo, completionRate, totalTime, todayTime, activeReposCount }.
  - [ ] Implement src/pages/Metrics/MetricsPage.tsx top section (Dashboard): greeting text based on time of day ("Buenos días/tardes/noches, artesano."). Today's work time card (JetBrains Mono). Active repos count card. Success rate (checklist completion %) card. "Repositorios Activos" table with last 7 days sessions grouped by repo (name, time invested, sessions count). "Issues Recientes" list (last 5 sessions with issue title and elapsed time).
  - [ ] Implement MetricsPage Analytics section: tab or scroll section. recharts AreaChart for weekly workflow (x axis: day of week Mon-Sun, y axis: hours). recharts PieChart or RadialBarChart for repo distribution. "Commits Consistentes" static counter display (derived from sessions count). All charts use evergreen colors: stroke #6aaa6a, fill rgba(106,170,106,0.2), dark bg, minimal grid (stroke #333).
  - [ ] Run build/syntax check: tsc --noEmit, verify recharts renders without console errors.
  - [ ] Pass code review
  - [ ] Commit

### Feature 9: Layout and Final UI Polish
Implement all UI primitives, the sidebar, AppShell, apply Evergreen design consistently, and verify full app end-to-end.

  - [ ] Implement src/components/ui/Button.tsx: variants primary (bg-evergreen-accent text-white hover:bg-evergreen-accent-bright), secondary (bg-transparent border border-evergreen-border hover:border-evergreen-accent), ghost (transparent hover:bg-evergreen-card), danger (bg-red-900/40 hover:bg-red-800/60 text-red-300). Sizes sm/md/lg. loading prop shows Spinner instead of children.
  - [ ] Implement src/components/ui/Badge.tsx: variants green/yellow/red/gray as pill spans. src/components/ui/Input.tsx: dark bg evergreen-card, border evergreen-border, focus ring evergreen-accent-bright, placeholder text-evergreen-muted. src/components/ui/Spinner.tsx: SVG rotating circle stroke evergreen-accent-bright, sizes sm/md/lg. src/components/EmptyState.tsx: centered icon + title + subtitle props. src/components/ErrorBoundary.tsx: React class component catching render errors, showing styled error screen with retry button.
  - [ ] Implement src/components/Layout/Sidebar.tsx: width 220px expanded / 56px collapsed (ui.store isSidebarCollapsed). Top: "Evergreen" logo text or icon. Nav items with icons and labels: Dashboard (⊟ or similar), Repositorios, Trabajo Activo, Analíticas, Settings (placeholder page). Active item: bg-evergreen-accent text-evergreen-accent-bright. Bottom: user avatar (img from auth.store.user.avatar_url), login name, logout button. Smooth transition-all duration-200 on width. Uses react-router-dom NavLink for active state detection.
  - [ ] Implement src/components/Layout/AppShell.tsx: flex h-screen overflow-hidden. <Sidebar /> on left. Main area flex-1 overflow-y-auto bg-evergreen-bg p-6. Renders <Outlet /> from react-router-dom. Topbar optional: breadcrumb or page title from current route.
  - [ ] Update src/App.tsx to use AppShell as layout wrapper for all protected routes. Verify AuthPage is rendered without AppShell (no sidebar on login screen). Verify ProtectedRoute redirects work.
  - [ ] Apply Evergreen design review to all pages: verify correct use of evergreen-bg, evergreen-card, evergreen-border, evergreen-text, evergreen-muted, evergreen-accent classes. Verify JetBrains Mono on all numeric/metric displays. Verify Inter on all text. Verify hover/active states. Verify Spinner appears during loading. Verify EmptyState appears for empty lists.
  - [ ] Full app verification: run npm run dev, open app, verify: (1) Auth page displays correctly (2) sidebar navigation works (3) sidebar collapses/expands (4) repos page shows loader then empty state (5) no TypeScript errors in console (6) no react warnings in console.
  - [ ] Run build verification: npm run build — verify it completes without errors. Fix any build-time issues.
  - [ ] Run build/syntax check: tsc --noEmit, prettier --check --write on all files.
  - [ ] Pass code review
  - [ ] Commit
