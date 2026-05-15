"use strict";
const electron = require("electron");
const path = require("path");
const Database = require("better-sqlite3");
const fs = require("fs");
const crypto = require("crypto");
const rest = require("@octokit/rest");
function _interopNamespaceDefault(e) {
  const n = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } });
  if (e) {
    for (const k in e) {
      if (k !== "default") {
        const d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: () => e[k]
        });
      }
    }
  }
  n.default = e;
  return Object.freeze(n);
}
const path__namespace = /* @__PURE__ */ _interopNamespaceDefault(path);
const fs__namespace = /* @__PURE__ */ _interopNamespaceDefault(fs);
let db = null;
function getDatabasePath() {
  return path__namespace.join(electron.app.getPath("userData"), "devtrack.db");
}
function getMigrationsDir() {
  return path__namespace.join(__dirname, "migrations");
}
function runMigrations(database) {
  const migrationsDir = getMigrationsDir();
  if (!fs__namespace.existsSync(migrationsDir)) {
    console.warn("[DB] Migrations directory not found:", migrationsDir);
    return;
  }
  const migrationFiles = fs__namespace.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of migrationFiles) {
    const filePath = path__namespace.join(migrationsDir, file);
    const sql = fs__namespace.readFileSync(filePath, "utf-8");
    try {
      database.exec(sql);
      console.log(`[DB] Migration applied: ${file}`);
    } catch (error) {
      console.error(`[DB] Failed to apply migration ${file}:`, error);
      throw error;
    }
  }
}
function initDatabase() {
  if (db) {
    console.warn("[DB] Database already initialized");
    return;
  }
  const dbPath = getDatabasePath();
  console.log("[DB] Opening database at:", dbPath);
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  runMigrations(db);
  console.log("[DB] Database initialized successfully");
}
function getDb() {
  if (!db) {
    throw new Error("[DB] Database not initialized. Call initDatabase() first.");
  }
  return db;
}
function closeDatabase() {
  if (db) {
    db.close();
    db = null;
    console.log("[DB] Database connection closed");
  }
}
function createSession(input) {
  const db2 = getDb();
  const id = crypto.randomUUID();
  const started_at = (/* @__PURE__ */ new Date()).toISOString();
  const stmt = db2.prepare(`
    INSERT INTO work_sessions (id, repo_name, issue_id, issue_title, started_at, status)
    VALUES (@id, @repo_name, @issue_id, @issue_title, @started_at, 'activa')
  `);
  stmt.run({ id, ...input, started_at });
  return getSessionById(id);
}
const ALLOWED_UPDATE_COLUMNS = [
  "ended_at",
  "duration_ms",
  "status",
  "result_note"
];
function updateSession(id, input) {
  const db2 = getDb();
  const fields = ALLOWED_UPDATE_COLUMNS.filter((key) => key in input && input[key] !== void 0).map((key) => `${key} = @${key}`).join(", ");
  if (!fields) return getSessionById(id);
  const stmt = db2.prepare(`UPDATE work_sessions SET ${fields} WHERE id = @id`);
  stmt.run({ id, ...input });
  return getSessionById(id);
}
function getSessionById(id) {
  const db2 = getDb();
  const stmt = db2.prepare("SELECT * FROM work_sessions WHERE id = ?");
  return stmt.get(id) ?? null;
}
function getSessionsByRepo(repoName) {
  const db2 = getDb();
  const stmt = db2.prepare(
    "SELECT * FROM work_sessions WHERE repo_name = ? ORDER BY started_at DESC"
  );
  return stmt.all(repoName);
}
function getAllSessions() {
  const db2 = getDb();
  const stmt = db2.prepare("SELECT * FROM work_sessions ORDER BY started_at DESC");
  return stmt.all();
}
function getActiveSession() {
  const db2 = getDb();
  const stmt = db2.prepare("SELECT * FROM work_sessions WHERE status = 'activa' LIMIT 1");
  return stmt.get() ?? null;
}
const IPC_CHANNELS = {
  // Authentication
  AUTH_START_DEVICE_FLOW: "auth:start-device-flow",
  AUTH_POLL_DEVICE_FLOW: "auth:poll-device-flow",
  AUTH_SAVE_TOKEN: "auth:save-token",
  AUTH_LOAD_TOKEN: "auth:load-token",
  AUTH_LOGOUT: "auth:logout",
  // Work Sessions
  SESSIONS_CREATE: "sessions:create",
  SESSIONS_UPDATE: "sessions:update",
  SESSIONS_GET_ALL: "sessions:get-all",
  SESSIONS_GET_BY_REPO: "sessions:get-by-repo",
  SESSIONS_GET_ACTIVE: "sessions:get-active",
  // Checklist Items
  CHECKLIST_GET: "checklist:get",
  CHECKLIST_ADD: "checklist:add",
  CHECKLIST_TOGGLE: "checklist:toggle",
  CHECKLIST_DELETE: "checklist:delete",
  // Checklist Templates
  TEMPLATES_GET: "templates:get",
  TEMPLATES_CREATE: "templates:create",
  TEMPLATES_GET_ITEMS: "templates:get-items",
  TEMPLATES_DELETE: "templates:delete",
  TEMPLATES_ADD_ITEM: "templates:add-item",
  // Session Notes
  NOTES_GET: "notes:get",
  NOTES_UPSERT: "notes:upsert",
  // GitHub API
  GITHUB_GET_REPOS: "github:get-repos",
  GITHUB_GET_ISSUES: "github:get-issues",
  GITHUB_GET_USER: "github:get-user",
  // Metrics
  METRICS_GET_ALL: "metrics:get-all"
};
let _sessionToken = null;
function getSessionToken() {
  return _sessionToken;
}
function setSessionToken(token) {
  _sessionToken = token;
}
function clearSessionToken() {
  _sessionToken = null;
}
const GITHUB_DEVICE_URL = "https://github.com/login/device/code";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const TOKEN_FILE_NAME = "token.enc";
function getTokenPath() {
  return path__namespace.join(electron.app.getPath("userData"), TOKEN_FILE_NAME);
}
async function handleStartDeviceFlow() {
  try {
    const clientId = process.env["VITE_GITHUB_CLIENT_ID"];
    if (!clientId || clientId === "YOUR_GITHUB_CLIENT_ID") {
      return {
        success: false,
        error: "GitHub Client ID is not configured. Set VITE_GITHUB_CLIENT_ID in your .env file."
      };
    }
    const response = await fetch(GITHUB_DEVICE_URL, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        client_id: clientId,
        scope: "repo user"
      })
    });
    if (!response.ok) {
      return { success: false, error: `GitHub API error: ${response.status}` };
    }
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error starting device flow"
    };
  }
}
async function handlePollDeviceFlow(deviceCode) {
  try {
    const clientId = process.env["VITE_GITHUB_CLIENT_ID"];
    if (!clientId || clientId === "YOUR_GITHUB_CLIENT_ID") {
      return { success: false, error: "GitHub Client ID is not configured." };
    }
    const response = await fetch(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        client_id: clientId,
        device_code: deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code"
      })
    });
    if (!response.ok) {
      return { success: false, error: `GitHub API error: ${response.status}` };
    }
    const data = await response.json();
    if (data.error) {
      return { success: false, error: data.error };
    }
    if (!data.access_token) {
      return { success: false, error: "authorization_pending" };
    }
    setSessionToken(data.access_token);
    return { success: true, data: { access_token: data.access_token } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error polling device flow"
    };
  }
}
function handleSaveToken(token) {
  try {
    if (!electron.safeStorage.isEncryptionAvailable()) {
      return { success: false, error: "Encryption is not available on this system" };
    }
    const encrypted = electron.safeStorage.encryptString(token);
    fs__namespace.writeFileSync(getTokenPath(), encrypted);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error saving token"
    };
  }
}
function handleLoadToken() {
  try {
    const tokenPath = getTokenPath();
    if (!fs__namespace.existsSync(tokenPath)) {
      return { success: true, data: null };
    }
    if (!electron.safeStorage.isEncryptionAvailable()) {
      return { success: false, error: "Encryption is not available on this system" };
    }
    const encrypted = fs__namespace.readFileSync(tokenPath);
    const token = electron.safeStorage.decryptString(encrypted);
    return { success: true, data: token };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error loading token"
    };
  }
}
function handleLogout() {
  try {
    const tokenPath = getTokenPath();
    if (fs__namespace.existsSync(tokenPath)) {
      fs__namespace.unlinkSync(tokenPath);
    }
    clearSessionToken();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during logout"
    };
  }
}
function registerAuthHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_START_DEVICE_FLOW, () => handleStartDeviceFlow());
  electron.ipcMain.handle(
    IPC_CHANNELS.AUTH_POLL_DEVICE_FLOW,
    (_, deviceCode) => handlePollDeviceFlow(deviceCode)
  );
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_SAVE_TOKEN, (_, token) => handleSaveToken(token));
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_LOAD_TOKEN, () => handleLoadToken());
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, () => handleLogout());
}
function addChecklistItem(sessionId, text) {
  const db2 = getDb();
  const id = crypto.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  const stmt = db2.prepare(`
    INSERT INTO checklist_items (id, session_id, text, checked, created_at)
    VALUES (@id, @session_id, @text, 0, @created_at)
  `);
  stmt.run({ id, session_id: sessionId, text, created_at });
  return db2.prepare("SELECT * FROM checklist_items WHERE id = ?").get(id);
}
function toggleChecklistItem(id, checked) {
  const db2 = getDb();
  db2.prepare("UPDATE checklist_items SET checked = ? WHERE id = ?").run(checked, id);
  return db2.prepare("SELECT * FROM checklist_items WHERE id = ?").get(id) ?? null;
}
function deleteChecklistItem(id) {
  const db2 = getDb();
  db2.prepare("DELETE FROM checklist_items WHERE id = ?").run(id);
}
function getChecklistBySession(sessionId) {
  const db2 = getDb();
  const stmt = db2.prepare(
    "SELECT * FROM checklist_items WHERE session_id = ? ORDER BY created_at ASC"
  );
  return stmt.all(sessionId);
}
function createTemplate(name) {
  const db2 = getDb();
  const id = crypto.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(
    "INSERT INTO checklist_templates (id, name, created_at) VALUES (@id, @name, @created_at)"
  ).run({ id, name, created_at });
  return db2.prepare("SELECT * FROM checklist_templates WHERE id = ?").get(id);
}
function addTemplateItem(templateId, text, position) {
  const db2 = getDb();
  const id = crypto.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(`
    INSERT INTO checklist_template_items (id, template_id, text, position, created_at)
    VALUES (@id, @template_id, @text, @position, @created_at)
  `).run({ id, template_id: templateId, text, position, created_at });
  return db2.prepare("SELECT * FROM checklist_template_items WHERE id = ?").get(id);
}
function getTemplates() {
  const db2 = getDb();
  return db2.prepare("SELECT * FROM checklist_templates ORDER BY created_at DESC").all();
}
function getTemplateItems(templateId) {
  const db2 = getDb();
  return db2.prepare(
    "SELECT * FROM checklist_template_items WHERE template_id = ? ORDER BY position ASC"
  ).all(templateId);
}
function deleteTemplate(id) {
  const db2 = getDb();
  db2.prepare("DELETE FROM checklist_templates WHERE id = ?").run(id);
}
function upsertNote(sessionId, content) {
  const db2 = getDb();
  const existing = getNoteBySession(sessionId);
  const id = existing?.id ?? crypto.randomUUID();
  const created_at = existing?.created_at ?? (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(`
    INSERT OR REPLACE INTO session_notes (id, session_id, content, created_at)
    VALUES (@id, @session_id, @content, @created_at)
  `).run({ id, session_id: sessionId, content, created_at });
  return db2.prepare("SELECT * FROM session_notes WHERE id = ?").get(id);
}
function getNoteBySession(sessionId) {
  const db2 = getDb();
  const stmt = db2.prepare("SELECT * FROM session_notes WHERE session_id = ? LIMIT 1");
  return stmt.get(sessionId) ?? null;
}
function getWeeklyTimeByDay() {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT
      CAST(strftime('%w', started_at) AS INTEGER) AS day,
      COALESCE(SUM(duration_ms), 0) AS total_ms
    FROM work_sessions
    WHERE
      duration_ms IS NOT NULL
      AND started_at >= date('now', 'weekday 0', '-6 days')
    GROUP BY day
    ORDER BY day ASC
  `);
  return stmt.all();
}
function getTimeByRepo() {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT
      repo_name,
      COALESCE(SUM(duration_ms), 0) AS total_ms
    FROM work_sessions
    WHERE duration_ms IS NOT NULL
    GROUP BY repo_name
    ORDER BY total_ms DESC
  `);
  return stmt.all();
}
function getChecklistCompletionRate() {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(checked) AS checked
    FROM checklist_items
  `);
  const row = stmt.get();
  return { total: row.total, checked: row.checked ?? 0 };
}
function getTotalTime() {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT COALESCE(SUM(duration_ms), 0) AS total
    FROM work_sessions
    WHERE duration_ms IS NOT NULL AND status = 'finalizada'
  `);
  const row = stmt.get();
  return row.total;
}
function getTodayTime() {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT COALESCE(SUM(duration_ms), 0) AS total
    FROM work_sessions
    WHERE
      duration_ms IS NOT NULL
      AND date(started_at) = date('now')
  `);
  const row = stmt.get();
  return row.total;
}
function getActiveReposCount() {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT COUNT(DISTINCT repo_name) AS count
    FROM work_sessions
    WHERE started_at >= datetime('now', '-7 days')
  `);
  const row = stmt.get();
  return row.count;
}
async function safeHandle(fn) {
  try {
    return { success: true, data: await fn() };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
function registerSessionHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.SESSIONS_CREATE, (_, input) => {
    if (!input?.repo_name || typeof input.repo_name !== "string") {
      return { success: false, error: "Invalid input: repo_name must be a non-empty string" };
    }
    if (typeof input.issue_id !== "number") {
      return { success: false, error: "Invalid input: issue_id must be a number" };
    }
    return safeHandle(() => createSession(input));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_UPDATE,
    (_, id, input) => safeHandle(() => updateSession(id, input))
  );
  electron.ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_ALL, () => safeHandle(() => getAllSessions()));
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_GET_BY_REPO,
    (_, repoName) => safeHandle(() => getSessionsByRepo(repoName))
  );
  electron.ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_ACTIVE, () => safeHandle(() => getActiveSession()));
  electron.ipcMain.handle(
    IPC_CHANNELS.CHECKLIST_GET,
    (_, sessionId) => safeHandle(() => getChecklistBySession(sessionId))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.CHECKLIST_ADD,
    (_, sessionId, text) => safeHandle(() => addChecklistItem(sessionId, text))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.CHECKLIST_TOGGLE,
    (_, id, checked) => safeHandle(() => toggleChecklistItem(id, checked))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.CHECKLIST_DELETE,
    (_, id) => safeHandle(() => deleteChecklistItem(id))
  );
  electron.ipcMain.handle(IPC_CHANNELS.TEMPLATES_GET, () => safeHandle(() => getTemplates()));
  electron.ipcMain.handle(
    IPC_CHANNELS.TEMPLATES_CREATE,
    (_, name) => safeHandle(() => createTemplate(name))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.TEMPLATES_GET_ITEMS,
    (_, templateId) => safeHandle(() => getTemplateItems(templateId))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.TEMPLATES_DELETE,
    (_, id) => safeHandle(() => deleteTemplate(id))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.TEMPLATES_ADD_ITEM,
    (_, templateId, text, position) => safeHandle(() => addTemplateItem(templateId, text, position))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.NOTES_GET,
    (_, sessionId) => safeHandle(() => getNoteBySession(sessionId))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.NOTES_UPSERT,
    (_, sessionId, content) => safeHandle(() => upsertNote(sessionId, content))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.METRICS_GET_ALL,
    () => safeHandle(() => ({
      weeklyByDay: getWeeklyTimeByDay(),
      byRepo: getTimeByRepo(),
      completionRate: getChecklistCompletionRate(),
      totalTime: getTotalTime(),
      todayTime: getTodayTime(),
      activeReposCount: getActiveReposCount()
    }))
  );
}
function createOctokit(token) {
  return new rest.Octokit({ auth: token });
}
function upsertRepoCache(repo) {
  const db2 = getDb();
  db2.prepare(`
    INSERT OR REPLACE INTO repo_cache (full_name, data, cached_at)
    VALUES (@full_name, @data, @cached_at)
  `).run({
    full_name: repo.full_name,
    data: JSON.stringify(repo),
    cached_at: (/* @__PURE__ */ new Date()).toISOString()
  });
}
function getRepoCache() {
  const db2 = getDb();
  const rows = db2.prepare("SELECT data FROM repo_cache ORDER BY cached_at DESC").all();
  return rows.map((r) => JSON.parse(r.data));
}
function upsertIssueCache(issue) {
  const db2 = getDb();
  db2.prepare(`
    INSERT OR REPLACE INTO issue_cache (id, repo_name, data, cached_at)
    VALUES (@id, @repo_name, @data, @cached_at)
  `).run({
    id: String(issue.id),
    repo_name: issue.repository_full_name,
    data: JSON.stringify(issue),
    cached_at: (/* @__PURE__ */ new Date()).toISOString()
  });
}
function getIssueCache(repoName) {
  const db2 = getDb();
  const rows = db2.prepare("SELECT data FROM issue_cache WHERE repo_name = ? ORDER BY cached_at DESC").all(repoName);
  return rows.map((r) => JSON.parse(r.data));
}
async function handleGetRepos() {
  try {
    const token = getSessionToken();
    if (!token) {
      return { success: false, error: "Not authenticated. Please log in first." };
    }
    const octokit = createOctokit(token);
    const response = await octokit.repos.listForAuthenticatedUser({
      sort: "updated",
      per_page: 50
    });
    const repos = response.data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      full_name: repo.full_name,
      description: repo.description ?? null,
      stargazers_count: repo.stargazers_count,
      updated_at: repo.updated_at ?? (/* @__PURE__ */ new Date()).toISOString(),
      open_issues_count: repo.open_issues_count,
      html_url: repo.html_url,
      owner: { login: repo.owner.login }
    }));
    for (const repo of repos) {
      upsertRepoCache(repo);
    }
    return { success: true, data: repos };
  } catch (error) {
    const cached = getRepoCache();
    if (cached.length > 0) {
      return { success: true, data: cached, cached: true };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error fetching repositories"
    };
  }
}
async function handleGetIssues(owner, repo) {
  try {
    const token = getSessionToken();
    if (!token) {
      return { success: false, error: "Not authenticated. Please log in first." };
    }
    const octokit = createOctokit(token);
    const response = await octokit.issues.listForRepo({
      owner,
      repo,
      state: "open",
      per_page: 50
    });
    const repoFullName = `${owner}/${repo}`;
    const issues = response.data.filter((issue) => !issue.pull_request).map((issue) => ({
      id: issue.id,
      number: issue.number,
      title: issue.title,
      body: issue.body ?? null,
      state: issue.state,
      labels: issue.labels.map(
        (label) => typeof label === "string" ? { id: 0, name: label, color: "000000", description: null } : {
          id: label.id ?? 0,
          name: label.name ?? "",
          color: label.color ?? "000000",
          description: label.description ?? null
        }
      ),
      created_at: issue.created_at,
      updated_at: issue.updated_at,
      html_url: issue.html_url,
      repository_full_name: repoFullName
    }));
    for (const issue of issues) {
      upsertIssueCache(issue);
    }
    return { success: true, data: issues };
  } catch (error) {
    const repoFullName = `${owner}/${repo}`;
    const cached = getIssueCache(repoFullName);
    if (cached.length > 0) {
      return { success: true, data: cached, cached: true };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error fetching issues"
    };
  }
}
async function handleGetUser() {
  try {
    const token = getSessionToken();
    if (!token) {
      return { success: false, error: "Not authenticated. Please log in first." };
    }
    const octokit = createOctokit(token);
    const response = await octokit.users.getAuthenticated();
    const user = {
      login: response.data.login,
      name: response.data.name ?? null,
      avatar_url: response.data.avatar_url,
      html_url: response.data.html_url
    };
    setSessionToken(token);
    return { success: true, data: user };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error fetching user"
    };
  }
}
function registerGithubHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.GITHUB_GET_REPOS, () => handleGetRepos());
  electron.ipcMain.handle(
    IPC_CHANNELS.GITHUB_GET_ISSUES,
    (_, owner, repo) => handleGetIssues(owner, repo)
  );
  electron.ipcMain.handle(IPC_CHANNELS.GITHUB_GET_USER, () => handleGetUser());
}
const IS_DEV = process.env["NODE_ENV"] === "development" || !electron.app.isPackaged;
const RENDERER_DEV_URL = "http://localhost:5173";
let mainWindow = null;
function createWindow() {
  mainWindow = new electron.BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#0e0e0e",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: {
      preload: path__namespace.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
      // Required for contextBridge to work with electron-vite
    }
  });
  if (IS_DEV) {
    mainWindow.loadURL(RENDERER_DEV_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path__namespace.join(__dirname, "../renderer/index.html"));
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
function handleActiveSessionOnQuit() {
  try {
    const activeSession = getActiveSession();
    if (activeSession) {
      updateSession(activeSession.id, {
        status: "pausada"
      });
      console.log(`[Main] Auto-paused active session: ${activeSession.id}`);
    }
  } catch (error) {
    console.error("[Main] Failed to auto-pause active session:", error);
  }
}
electron.app.whenReady().then(() => {
  if (IS_DEV) {
    try {
      const dotenv = require("dotenv");
      dotenv.config();
    } catch {
    }
  }
  initDatabase();
  registerAuthHandlers();
  registerSessionHandlers();
  registerGithubHandlers();
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});
electron.app.on("will-quit", () => {
  handleActiveSessionOnQuit();
  closeDatabase();
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
