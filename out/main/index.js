"use strict";
const electron = require("electron");
const path = require("path");
const Database = require("better-sqlite3");
const fs = require("fs");
const crypto$1 = require("crypto");
const graphql = require("@octokit/graphql");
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
  if (electron.app.isPackaged) {
    return path__namespace.join(__dirname, "migrations");
  }
  return path__namespace.join(process.cwd(), "electron", "db", "migrations");
}
function isSchemaAlreadyCurrentError(error) {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return msg.includes("duplicate column name") || msg.includes("already exists");
}
function runMigrations(database) {
  const migrationsDir = getMigrationsDir();
  if (!fs__namespace.existsSync(migrationsDir)) {
    console.warn("[DB] Migrations directory not found:", migrationsDir);
    return;
  }
  database.exec(`
        CREATE TABLE IF NOT EXISTS _migrations (
            name TEXT PRIMARY KEY,
            applied_at TEXT NOT NULL
        )
    `);
  const applied = new Set(
    database.prepare("SELECT name FROM _migrations").all().map(
      (r) => r.name
    )
  );
  const recordMigration = database.prepare(
    "INSERT OR IGNORE INTO _migrations (name, applied_at) VALUES (?, ?)"
  );
  const migrationFiles = fs__namespace.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of migrationFiles) {
    if (applied.has(file)) {
      continue;
    }
    const filePath = path__namespace.join(migrationsDir, file);
    const sql = fs__namespace.readFileSync(filePath, "utf-8");
    try {
      database.exec(sql);
      recordMigration.run(file, (/* @__PURE__ */ new Date()).toISOString());
      console.log(`[DB] Migration applied: ${file}`);
    } catch (error) {
      if (isSchemaAlreadyCurrentError(error)) {
        recordMigration.run(file, (/* @__PURE__ */ new Date()).toISOString());
        console.log(`[DB] Migration skipped (schema already current): ${file}`);
      } else {
        console.error(`[DB] Failed to apply migration ${file}:`, error);
        throw error;
      }
    }
  }
}
function migrateProjectsFromJson(database) {
  const jsonPath = path__namespace.join(electron.app.getPath("userData"), "projects.json");
  if (!fs__namespace.existsSync(jsonPath)) {
    return;
  }
  const count = database.prepare("SELECT COUNT(*) AS cnt FROM projects").get().cnt;
  if (count > 0) {
    return;
  }
  let legacyProjects;
  try {
    const raw = fs__namespace.readFileSync(jsonPath, "utf-8");
    const parsed = JSON.parse(raw);
    legacyProjects = Array.isArray(parsed.projects) ? parsed.projects : [];
  } catch (error) {
    console.warn("[DB] Failed to read projects.json for migration:", error);
    return;
  }
  if (legacyProjects.length === 0) {
    return;
  }
  const insert = database.prepare(`
        INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
        VALUES (@id, @name, @description, @status, @color, @icon, @tags, @repo_name, @created_at, @updated_at)
    `);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const migrate = database.transaction(() => {
    for (const p of legacyProjects) {
      insert.run({
        id: p.id ?? crypto.randomUUID(),
        name: p.name ?? "Untitled",
        description: p.description ?? "",
        status: "active",
        color: "#6366f1",
        icon: "Code",
        tags: "[]",
        repo_name: p.repoFullName ?? null,
        created_at: p.createdAt ?? now,
        updated_at: now
      });
    }
  });
  try {
    migrate();
    console.log(`[DB] Migrated ${legacyProjects.length} project(s) from projects.json`);
  } catch (error) {
    console.error("[DB] Failed to migrate projects.json, skipping:", error);
    return;
  }
  try {
    fs__namespace.renameSync(jsonPath, `${jsonPath}.bak`);
    console.log("[DB] Renamed projects.json to projects.json.bak");
  } catch (error) {
    console.warn("[DB] Could not rename projects.json:", error);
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
  migrateProjectsFromJson(db);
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
  const id = crypto$1.randomUUID();
  const started_at = (/* @__PURE__ */ new Date()).toISOString();
  const github_login = input.github_login ?? "";
  const project_id = input.projectId ?? null;
  const stmt = db2.prepare(`
    INSERT INTO work_sessions (id, repo_name, issue_id, issue_title, started_at, status, github_login, project_id)
    VALUES (@id, @repo_name, @issue_id, @issue_title, @started_at, 'activa', @github_login, @project_id)
  `);
  stmt.run({ id, repo_name: input.repo_name, issue_id: input.issue_id, issue_title: input.issue_title, started_at, github_login, project_id });
  return getSessionById(id);
}
const ALLOWED_UPDATE_COLUMNS$1 = [
  "ended_at",
  "duration_ms",
  "status",
  "result_note"
];
function updateSession(id, input) {
  const db2 = getDb();
  const fields = ALLOWED_UPDATE_COLUMNS$1.filter((key) => key in input && input[key] !== void 0).map((key) => `${key} = @${key}`).join(", ");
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
function getAllSessions(githubLogin) {
  const db2 = getDb();
  if (githubLogin) {
    const stmt2 = db2.prepare(
      "SELECT * FROM work_sessions WHERE github_login = ? ORDER BY started_at DESC"
    );
    return stmt2.all(githubLogin);
  }
  const stmt = db2.prepare("SELECT * FROM work_sessions ORDER BY started_at DESC");
  return stmt.all();
}
function getActiveSession(githubLogin) {
  const db2 = getDb();
  if (githubLogin) {
    const stmt2 = db2.prepare(
      "SELECT * FROM work_sessions WHERE status = 'activa' AND github_login = ? LIMIT 1"
    );
    return stmt2.get(githubLogin) ?? null;
  }
  const stmt = db2.prepare("SELECT * FROM work_sessions WHERE status = 'activa' LIMIT 1");
  return stmt.get() ?? null;
}
function getSessionsByProject(projectId) {
  const db2 = getDb();
  const stmt = db2.prepare(
    "SELECT * FROM work_sessions WHERE project_id = ? ORDER BY started_at DESC"
  );
  return stmt.all(projectId);
}
function deleteSession(id) {
  const db2 = getDb();
  const result = db2.prepare(
    "DELETE FROM work_sessions WHERE id = ? AND status != 'activa'"
  ).run(id);
  return result.changes > 0;
}
function clearAllSessions(githubLogin) {
  const db2 = getDb();
  if (githubLogin) {
    const result2 = db2.prepare(
      "DELETE FROM work_sessions WHERE github_login = ? AND status != 'activa'"
    ).run(githubLogin);
    return result2.changes;
  }
  const result = db2.prepare("DELETE FROM work_sessions WHERE status != 'activa'").run();
  return result.changes;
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
  SESSIONS_GET_BY_PROJECT: "sessions:get-by-project",
  SESSIONS_DELETE: "sessions:delete",
  SESSIONS_CLEAR_ALL: "sessions:clear-all",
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
  METRICS_GET_ALL: "metrics:get-all",
  // Multi-user profile management
  AUTH_LIST_PROFILES: "auth:list-profiles",
  AUTH_SWITCH_PROFILE: "auth:switch-profile",
  AUTH_DELETE_PROFILE: "auth:delete-profile",
  // Projects
  PROJECTS_LIST: "projects:list",
  PROJECTS_GET_BY_ID: "projects:get-by-id",
  PROJECTS_CREATE: "projects:create",
  PROJECTS_UPDATE: "projects:update",
  PROJECTS_ARCHIVE: "projects:archive",
  PROJECTS_DELETE: "projects:delete",
  PROJECTS_GET_METRICS: "projects:get-metrics",
  // GitHub Projects v2 (GraphQL)
  GITHUB_GET_PROJECTS: "github:get-projects",
  GITHUB_CREATE_PROJECT: "github:create-project",
  GITHUB_CLOSE_PROJECT: "github:close-project",
  GITHUB_REOPEN_PROJECT: "github:reopen-project",
  GITHUB_GET_PROJECT_ITEMS: "github:get-project-items",
  GITHUB_UPDATE_PROJECT_ITEM_STATUS: "github:update-project-item-status",
  // Shell utilities
  SHELL_OPEN_EXTERNAL: "shell:open-external",
  // Validation
  VALIDATION_GET_PHASES: "validation:get-phases",
  VALIDATION_GET_PHASE_ITEMS: "validation:get-phase-items",
  VALIDATION_CREATE_PHASE: "validation:create-phase",
  VALIDATION_UPDATE_PHASE: "validation:update-phase",
  VALIDATION_DELETE_PHASE: "validation:delete-phase",
  VALIDATION_REORDER_PHASES: "validation:reorder-phases",
  VALIDATION_CREATE_ITEM: "validation:create-item",
  VALIDATION_UPDATE_ITEM_STATUS: "validation:update-item-status",
  VALIDATION_UPDATE_ITEM: "validation:update-item",
  VALIDATION_REMOVE_ITEM_FROM_PHASE: "validation:remove-item-from-phase",
  VALIDATION_DELETE_ITEM: "validation:delete-item",
  VALIDATION_GET_SUMMARY: "validation:get-summary",
  VALIDATION_IMPORT_JSON: "validation:import-json",
  // Validation Templates
  VALIDATION_TEMPLATES_LIST: "validation-templates:list",
  VALIDATION_TEMPLATES_GET: "validation-templates:get",
  VALIDATION_TEMPLATES_CREATE: "validation-templates:create",
  VALIDATION_TEMPLATES_DELETE: "validation-templates:delete",
  VALIDATION_TEMPLATES_SAVE_FROM_PROJECT: "validation-templates:save-from-project",
  VALIDATION_TEMPLATES_APPLY: "validation-templates:apply"
};
let _sessionToken = null;
let _currentLogin = null;
function getSessionToken() {
  return _sessionToken;
}
function setSessionToken(token) {
  _sessionToken = token;
}
function clearSessionToken() {
  _sessionToken = null;
}
function getCurrentLogin() {
  return _currentLogin;
}
function setCurrentLogin(login) {
  _currentLogin = login;
}
function clearCurrentLogin() {
  _currentLogin = null;
}
const GITHUB_DEVICE_URL = "https://github.com/login/device/code";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
function getTokenPath(username) {
  return path__namespace.join(electron.app.getPath("userData"), `token-${username}.enc`);
}
function getProfilesPath() {
  return path__namespace.join(electron.app.getPath("userData"), "profiles.json");
}
function readProfiles() {
  const profilesPath = getProfilesPath();
  if (!fs__namespace.existsSync(profilesPath)) {
    return { currentLogin: "", profiles: [] };
  }
  try {
    return JSON.parse(fs__namespace.readFileSync(profilesPath, "utf-8"));
  } catch {
    return { currentLogin: "", profiles: [] };
  }
}
function writeProfiles(data) {
  fs__namespace.writeFileSync(getProfilesPath(), JSON.stringify(data, null, 2), "utf-8");
}
async function handleStartDeviceFlow() {
  try {
    const clientId = "Ov23li0WnO8sdRbT2may";
    if (!clientId || clientId === "YOUR_GITHUB_CLIENT_ID") ;
    const response = await fetch(GITHUB_DEVICE_URL, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: clientId,
        scope: "repo read:org user project"
      }).toString()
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
    const clientId = "Ov23li0WnO8sdRbT2may";
    if (!clientId || clientId === "YOUR_GITHUB_CLIENT_ID") ;
    const response = await fetch(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: clientId,
        device_code: deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code"
      }).toString()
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
function handleSaveToken(token, login) {
  try {
    if (!login) {
      return { success: false, error: "GitHub login is required to save token" };
    }
    if (!electron.safeStorage.isEncryptionAvailable()) {
      return { success: false, error: "Encryption is not available on this system" };
    }
    const encrypted = electron.safeStorage.encryptString(token);
    fs__namespace.writeFileSync(getTokenPath(login), encrypted);
    const profiles = readProfiles();
    if (!profiles.profiles.includes(login)) {
      profiles.profiles.push(login);
    }
    profiles.currentLogin = login;
    writeProfiles(profiles);
    setSessionToken(token);
    setCurrentLogin(login);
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
    const profiles = readProfiles();
    const login = profiles.currentLogin;
    if (!login) {
      return { success: true, data: null };
    }
    const tokenPath = getTokenPath(login);
    if (!fs__namespace.existsSync(tokenPath)) {
      return { success: true, data: null };
    }
    if (!electron.safeStorage.isEncryptionAvailable()) {
      return { success: false, error: "Encryption is not available on this system" };
    }
    const encrypted = fs__namespace.readFileSync(tokenPath);
    const token = electron.safeStorage.decryptString(encrypted);
    setSessionToken(token);
    setCurrentLogin(login);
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
    const profiles = readProfiles();
    profiles.currentLogin = "";
    writeProfiles(profiles);
    clearSessionToken();
    clearCurrentLogin();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during logout"
    };
  }
}
function handleListProfiles() {
  try {
    const data = readProfiles();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error listing profiles"
    };
  }
}
function handleSwitchProfile(login) {
  try {
    const tokenPath = getTokenPath(login);
    if (!fs__namespace.existsSync(tokenPath)) {
      return { success: false, error: `No saved token for ${login}` };
    }
    if (!electron.safeStorage.isEncryptionAvailable()) {
      return { success: false, error: "Encryption is not available on this system" };
    }
    const encrypted = fs__namespace.readFileSync(tokenPath);
    const token = electron.safeStorage.decryptString(encrypted);
    const profiles = readProfiles();
    profiles.currentLogin = login;
    if (!profiles.profiles.includes(login)) {
      profiles.profiles.push(login);
    }
    writeProfiles(profiles);
    setSessionToken(token);
    setCurrentLogin(login);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error switching profile"
    };
  }
}
function handleDeleteProfile(login) {
  try {
    const tokenPath = getTokenPath(login);
    if (fs__namespace.existsSync(tokenPath)) {
      fs__namespace.unlinkSync(tokenPath);
    }
    const profiles = readProfiles();
    profiles.profiles = profiles.profiles.filter((p) => p !== login);
    if (profiles.currentLogin === login) {
      profiles.currentLogin = "";
      clearSessionToken();
      clearCurrentLogin();
    }
    writeProfiles(profiles);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error deleting profile"
    };
  }
}
function registerAuthHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_START_DEVICE_FLOW, () => handleStartDeviceFlow());
  electron.ipcMain.handle(
    IPC_CHANNELS.AUTH_POLL_DEVICE_FLOW,
    (_, deviceCode) => handlePollDeviceFlow(deviceCode)
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.AUTH_SAVE_TOKEN,
    (_, token, login) => handleSaveToken(token, login)
  );
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_LOAD_TOKEN, () => handleLoadToken());
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, () => handleLogout());
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_LIST_PROFILES, () => handleListProfiles());
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_SWITCH_PROFILE, (_, login) => handleSwitchProfile(login));
  electron.ipcMain.handle(IPC_CHANNELS.AUTH_DELETE_PROFILE, (_, login) => handleDeleteProfile(login));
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
function addChecklistItem(sessionId, text) {
  const db2 = getDb();
  const id = crypto$1.randomUUID();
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
function createTemplate$1(name) {
  const db2 = getDb();
  const id = crypto$1.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(
    "INSERT INTO checklist_templates (id, name, created_at) VALUES (@id, @name, @created_at)"
  ).run({ id, name, created_at });
  return db2.prepare("SELECT * FROM checklist_templates WHERE id = ?").get(id);
}
function addTemplateItem(templateId, text, position) {
  const db2 = getDb();
  const id = crypto$1.randomUUID();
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
function deleteTemplate$1(id) {
  const db2 = getDb();
  db2.prepare("DELETE FROM checklist_templates WHERE id = ?").run(id);
}
function upsertNote(sessionId, content) {
  const db2 = getDb();
  const existing = getNoteBySession(sessionId);
  const id = existing?.id ?? crypto$1.randomUUID();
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
function registerSessionHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.SESSIONS_CREATE, (_, input) => {
    if (typeof input?.repo_name !== "string") {
      return { success: false, error: "Invalid input: repo_name must be a string" };
    }
    if (typeof input.issue_id !== "number") {
      return { success: false, error: "Invalid input: issue_id must be a number" };
    }
    return safeHandle(
      () => createSession({
        ...input,
        github_login: getCurrentLogin() ?? "",
        projectId: typeof input.projectId === "string" && input.projectId.length > 0 ? input.projectId : void 0
      })
    );
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_UPDATE,
    (_, id, input) => safeHandle(() => updateSession(id, input))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_GET_ALL,
    () => safeHandle(() => getAllSessions(getCurrentLogin() ?? void 0))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_GET_BY_REPO,
    (_, repoName) => safeHandle(() => getSessionsByRepo(repoName))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_GET_ACTIVE,
    () => safeHandle(() => getActiveSession(getCurrentLogin() ?? void 0))
  );
  electron.ipcMain.handle(IPC_CHANNELS.SESSIONS_GET_BY_PROJECT, (_, projectId) => {
    if (!projectId || typeof projectId !== "string") {
      return { success: false, error: "Invalid input: projectId must be a non-empty string" };
    }
    return safeHandle(() => getSessionsByProject(projectId));
  });
  electron.ipcMain.handle(IPC_CHANNELS.SESSIONS_DELETE, (_, id) => {
    if (!id || typeof id !== "string") {
      return { success: false, error: "Invalid input: id must be a non-empty string" };
    }
    return safeHandle(() => deleteSession(id));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.SESSIONS_CLEAR_ALL,
    () => safeHandle(() => clearAllSessions(getCurrentLogin() ?? void 0))
  );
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
    (_, name) => safeHandle(() => createTemplate$1(name))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.TEMPLATES_GET_ITEMS,
    (_, templateId) => safeHandle(() => getTemplateItems(templateId))
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.TEMPLATES_DELETE,
    (_, id) => safeHandle(() => deleteTemplate$1(id))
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
function getUserAgent() {
  if (typeof navigator === "object" && "userAgent" in navigator) {
    return navigator.userAgent;
  }
  if (typeof process === "object" && process.version !== void 0) {
    return `Node.js/${process.version.substr(1)} (${process.platform}; ${process.arch})`;
  }
  return "<environment undetectable>";
}
function register(state, name, method, options) {
  if (typeof method !== "function") {
    throw new Error("method for before hook must be a function");
  }
  if (!options) {
    options = {};
  }
  if (Array.isArray(name)) {
    return name.reverse().reduce((callback, name2) => {
      return register.bind(null, state, name2, callback, options);
    }, method)();
  }
  return Promise.resolve().then(() => {
    if (!state.registry[name]) {
      return method(options);
    }
    return state.registry[name].reduce((method2, registered) => {
      return registered.hook.bind(null, method2, options);
    }, method)();
  });
}
function addHook(state, kind, name, hook2) {
  const orig = hook2;
  if (!state.registry[name]) {
    state.registry[name] = [];
  }
  if (kind === "before") {
    hook2 = (method, options) => {
      return Promise.resolve().then(orig.bind(null, options)).then(method.bind(null, options));
    };
  }
  if (kind === "after") {
    hook2 = (method, options) => {
      let result;
      return Promise.resolve().then(method.bind(null, options)).then((result_) => {
        result = result_;
        return orig(result, options);
      }).then(() => {
        return result;
      });
    };
  }
  if (kind === "error") {
    hook2 = (method, options) => {
      return Promise.resolve().then(method.bind(null, options)).catch((error) => {
        return orig(error, options);
      });
    };
  }
  state.registry[name].push({
    hook: hook2,
    orig
  });
}
function removeHook(state, name, method) {
  if (!state.registry[name]) {
    return;
  }
  const index = state.registry[name].map((registered) => {
    return registered.orig;
  }).indexOf(method);
  if (index === -1) {
    return;
  }
  state.registry[name].splice(index, 1);
}
const bind = Function.bind;
const bindable = bind.bind(bind);
function bindApi(hook2, state, name) {
  const removeHookRef = bindable(removeHook, null).apply(
    null,
    [state]
  );
  hook2.api = { remove: removeHookRef };
  hook2.remove = removeHookRef;
  ["before", "error", "after", "wrap"].forEach((kind) => {
    const args = [state, kind];
    hook2[kind] = hook2.api[kind] = bindable(addHook, null).apply(null, args);
  });
}
function Collection() {
  const state = {
    registry: {}
  };
  const hook2 = register.bind(null, state);
  bindApi(hook2, state);
  return hook2;
}
const Hook = { Collection };
var VERSION$6 = "0.0.0-development";
var userAgent = `octokit-endpoint.js/${VERSION$6} ${getUserAgent()}`;
var DEFAULTS = {
  method: "GET",
  baseUrl: "https://api.github.com",
  headers: {
    accept: "application/vnd.github.v3+json",
    "user-agent": userAgent
  },
  mediaType: {
    format: ""
  }
};
function lowercaseKeys(object) {
  if (!object) {
    return {};
  }
  return Object.keys(object).reduce((newObj, key) => {
    newObj[key.toLowerCase()] = object[key];
    return newObj;
  }, {});
}
function isPlainObject$1(value) {
  if (typeof value !== "object" || value === null) return false;
  if (Object.prototype.toString.call(value) !== "[object Object]") return false;
  const proto = Object.getPrototypeOf(value);
  if (proto === null) return true;
  const Ctor = Object.prototype.hasOwnProperty.call(proto, "constructor") && proto.constructor;
  return typeof Ctor === "function" && Ctor instanceof Ctor && Function.prototype.call(Ctor) === Function.prototype.call(value);
}
function mergeDeep(defaults, options) {
  const result = Object.assign({}, defaults);
  Object.keys(options).forEach((key) => {
    if (isPlainObject$1(options[key])) {
      if (!(key in defaults)) Object.assign(result, { [key]: options[key] });
      else result[key] = mergeDeep(defaults[key], options[key]);
    } else {
      Object.assign(result, { [key]: options[key] });
    }
  });
  return result;
}
function removeUndefinedProperties(obj) {
  for (const key in obj) {
    if (obj[key] === void 0) {
      delete obj[key];
    }
  }
  return obj;
}
function merge(defaults, route, options) {
  if (typeof route === "string") {
    let [method, url] = route.split(" ");
    options = Object.assign(url ? { method, url } : { url: method }, options);
  } else {
    options = Object.assign({}, route);
  }
  options.headers = lowercaseKeys(options.headers);
  removeUndefinedProperties(options);
  removeUndefinedProperties(options.headers);
  const mergedOptions = mergeDeep(defaults || {}, options);
  if (options.url === "/graphql") {
    if (defaults && defaults.mediaType.previews?.length) {
      mergedOptions.mediaType.previews = defaults.mediaType.previews.filter(
        (preview) => !mergedOptions.mediaType.previews.includes(preview)
      ).concat(mergedOptions.mediaType.previews);
    }
    mergedOptions.mediaType.previews = (mergedOptions.mediaType.previews || []).map((preview) => preview.replace(/-preview/, ""));
  }
  return mergedOptions;
}
function addQueryParameters(url, parameters) {
  const separator = /\?/.test(url) ? "&" : "?";
  const names = Object.keys(parameters);
  if (names.length === 0) {
    return url;
  }
  return url + separator + names.map((name) => {
    if (name === "q") {
      return "q=" + parameters.q.split("+").map(encodeURIComponent).join("+");
    }
    return `${name}=${encodeURIComponent(parameters[name])}`;
  }).join("&");
}
var urlVariableRegex = /\{[^{}}]+\}/g;
function removeNonChars(variableName) {
  return variableName.replace(/(?:^\W+)|(?:(?<!\W)\W+$)/g, "").split(/,/);
}
function extractUrlVariableNames(url) {
  const matches = url.match(urlVariableRegex);
  if (!matches) {
    return [];
  }
  return matches.map(removeNonChars).reduce((a, b) => a.concat(b), []);
}
function omit(object, keysToOmit) {
  const result = { __proto__: null };
  for (const key of Object.keys(object)) {
    if (keysToOmit.indexOf(key) === -1) {
      result[key] = object[key];
    }
  }
  return result;
}
function encodeReserved(str) {
  return str.split(/(%[0-9A-Fa-f]{2})/g).map(function(part) {
    if (!/%[0-9A-Fa-f]/.test(part)) {
      part = encodeURI(part).replace(/%5B/g, "[").replace(/%5D/g, "]");
    }
    return part;
  }).join("");
}
function encodeUnreserved(str) {
  return encodeURIComponent(str).replace(/[!'()*]/g, function(c) {
    return "%" + c.charCodeAt(0).toString(16).toUpperCase();
  });
}
function encodeValue(operator, value, key) {
  value = operator === "+" || operator === "#" ? encodeReserved(value) : encodeUnreserved(value);
  if (key) {
    return encodeUnreserved(key) + "=" + value;
  } else {
    return value;
  }
}
function isDefined(value) {
  return value !== void 0 && value !== null;
}
function isKeyOperator(operator) {
  return operator === ";" || operator === "&" || operator === "?";
}
function getValues(context, operator, key, modifier) {
  var value = context[key], result = [];
  if (isDefined(value) && value !== "") {
    if (typeof value === "string" || typeof value === "number" || typeof value === "bigint" || typeof value === "boolean") {
      value = value.toString();
      if (modifier && modifier !== "*") {
        value = value.substring(0, parseInt(modifier, 10));
      }
      result.push(
        encodeValue(operator, value, isKeyOperator(operator) ? key : "")
      );
    } else {
      if (modifier === "*") {
        if (Array.isArray(value)) {
          value.filter(isDefined).forEach(function(value2) {
            result.push(
              encodeValue(operator, value2, isKeyOperator(operator) ? key : "")
            );
          });
        } else {
          Object.keys(value).forEach(function(k) {
            if (isDefined(value[k])) {
              result.push(encodeValue(operator, value[k], k));
            }
          });
        }
      } else {
        const tmp = [];
        if (Array.isArray(value)) {
          value.filter(isDefined).forEach(function(value2) {
            tmp.push(encodeValue(operator, value2));
          });
        } else {
          Object.keys(value).forEach(function(k) {
            if (isDefined(value[k])) {
              tmp.push(encodeUnreserved(k));
              tmp.push(encodeValue(operator, value[k].toString()));
            }
          });
        }
        if (isKeyOperator(operator)) {
          result.push(encodeUnreserved(key) + "=" + tmp.join(","));
        } else if (tmp.length !== 0) {
          result.push(tmp.join(","));
        }
      }
    }
  } else {
    if (operator === ";") {
      if (isDefined(value)) {
        result.push(encodeUnreserved(key));
      }
    } else if (value === "" && (operator === "&" || operator === "?")) {
      result.push(encodeUnreserved(key) + "=");
    } else if (value === "") {
      result.push("");
    }
  }
  return result;
}
function parseUrl(template) {
  return {
    expand: expand.bind(null, template)
  };
}
function expand(template, context) {
  var operators = ["+", "#", ".", "/", ";", "?", "&"];
  template = template.replace(
    /\{([^\{\}]+)\}|([^\{\}]+)/g,
    function(_, expression, literal) {
      if (expression) {
        let operator = "";
        const values = [];
        if (operators.indexOf(expression.charAt(0)) !== -1) {
          operator = expression.charAt(0);
          expression = expression.substr(1);
        }
        expression.split(/,/g).forEach(function(variable) {
          var tmp = /([^:\*]*)(?::(\d+)|(\*))?/.exec(variable);
          values.push(getValues(context, operator, tmp[1], tmp[2] || tmp[3]));
        });
        if (operator && operator !== "+") {
          var separator = ",";
          if (operator === "?") {
            separator = "&";
          } else if (operator !== "#") {
            separator = operator;
          }
          return (values.length !== 0 ? operator : "") + values.join(separator);
        } else {
          return values.join(",");
        }
      } else {
        return encodeReserved(literal);
      }
    }
  );
  if (template === "/") {
    return template;
  } else {
    return template.replace(/\/$/, "");
  }
}
function parse(options) {
  let method = options.method.toUpperCase();
  let url = (options.url || "/").replace(/:([a-z]\w+)/g, "{$1}");
  let headers = Object.assign({}, options.headers);
  let body;
  let parameters = omit(options, [
    "method",
    "baseUrl",
    "url",
    "headers",
    "request",
    "mediaType"
  ]);
  const urlVariableNames = extractUrlVariableNames(url);
  url = parseUrl(url).expand(parameters);
  if (!/^http/.test(url)) {
    url = options.baseUrl + url;
  }
  const omittedParameters = Object.keys(options).filter((option) => urlVariableNames.includes(option)).concat("baseUrl");
  const remainingParameters = omit(parameters, omittedParameters);
  const isBinaryRequest = /application\/octet-stream/i.test(headers.accept);
  if (!isBinaryRequest) {
    if (options.mediaType.format) {
      headers.accept = headers.accept.split(/,/).map(
        (format) => format.replace(
          /application\/vnd(\.\w+)(\.v3)?(\.\w+)?(\+json)?$/,
          `application/vnd$1$2.${options.mediaType.format}`
        )
      ).join(",");
    }
    if (url.endsWith("/graphql")) {
      if (options.mediaType.previews?.length) {
        const previewsFromAcceptHeader = headers.accept.match(/(?<![\w-])[\w-]+(?=-preview)/g) || [];
        headers.accept = previewsFromAcceptHeader.concat(options.mediaType.previews).map((preview) => {
          const format = options.mediaType.format ? `.${options.mediaType.format}` : "+json";
          return `application/vnd.github.${preview}-preview${format}`;
        }).join(",");
      }
    }
  }
  if (["GET", "HEAD"].includes(method)) {
    url = addQueryParameters(url, remainingParameters);
  } else {
    if ("data" in remainingParameters) {
      body = remainingParameters.data;
    } else {
      if (Object.keys(remainingParameters).length) {
        body = remainingParameters;
      }
    }
  }
  if (!headers["content-type"] && typeof body !== "undefined") {
    headers["content-type"] = "application/json; charset=utf-8";
  }
  if (["PATCH", "PUT"].includes(method) && typeof body === "undefined") {
    body = "";
  }
  return Object.assign(
    { method, url, headers },
    typeof body !== "undefined" ? { body } : null,
    options.request ? { request: options.request } : null
  );
}
function endpointWithDefaults(defaults, route, options) {
  return parse(merge(defaults, route, options));
}
function withDefaults$1(oldDefaults, newDefaults) {
  const DEFAULTS2 = merge(oldDefaults, newDefaults);
  const endpoint2 = endpointWithDefaults.bind(null, DEFAULTS2);
  return Object.assign(endpoint2, {
    DEFAULTS: DEFAULTS2,
    defaults: withDefaults$1.bind(null, DEFAULTS2),
    merge: merge.bind(null, DEFAULTS2),
    parse
  });
}
var endpoint = withDefaults$1(null, DEFAULTS);
var dist = {};
var hasRequiredDist;
function requireDist() {
  if (hasRequiredDist) return dist;
  hasRequiredDist = 1;
  Object.defineProperty(dist, "__esModule", { value: true });
  dist.format = format;
  dist.parse = parse2;
  const TEXT_REGEXP = /^[\u0009\u0020-\u007e\u0080-\u00ff]*$/;
  const TOKEN_REGEXP = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
  const QUOTE_REGEXP = /[\\"]/g;
  const TYPE_REGEXP = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+\/[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
  const NullObject = /* @__PURE__ */ (() => {
    const C = function() {
    };
    C.prototype = /* @__PURE__ */ Object.create(null);
    return C;
  })();
  function format(obj) {
    const { type, parameters } = obj;
    if (!type || !TYPE_REGEXP.test(type)) {
      throw new TypeError(`Invalid type: ${type}`);
    }
    let result = type;
    if (parameters) {
      for (const param of Object.keys(parameters)) {
        if (!TOKEN_REGEXP.test(param)) {
          throw new TypeError(`Invalid parameter name: ${param}`);
        }
        result += `; ${param}=${qstring(parameters[param])}`;
      }
    }
    return result;
  }
  function parse2(header, options) {
    const len = header.length;
    let index = skipOWS(header, 0, len);
    const valueStart = index;
    index = skipValue(header, index, len);
    const valueEnd = trailingOWS(header, valueStart, index);
    const type = header.slice(valueStart, valueEnd).toLowerCase();
    const parameters = options?.parameters === false ? new NullObject() : parseParameters(header, index, len);
    return { type, parameters };
  }
  const SP = 32;
  const HTAB = 9;
  const SEMI = 59;
  const EQ = 61;
  const DQUOTE = 34;
  const BSLASH = 92;
  function parseParameters(header, index, len) {
    const parameters = new NullObject();
    parameter: while (index < len) {
      index = skipOWS(header, index + 1, len);
      const keyStart = index;
      while (index < len) {
        const code = header.charCodeAt(index);
        if (code === SEMI)
          continue parameter;
        if (code === EQ) {
          const keyEnd = trailingOWS(header, keyStart, index);
          const key = header.slice(keyStart, keyEnd).toLowerCase();
          index = skipOWS(header, index + 1, len);
          if (index < len && header.charCodeAt(index) === DQUOTE) {
            index++;
            let value = "";
            while (index < len) {
              const code2 = header.charCodeAt(index++);
              if (code2 === DQUOTE) {
                index = skipValue(header, index, len);
                if (parameters[key] === void 0)
                  parameters[key] = value;
                break;
              }
              if (code2 === BSLASH && index < len) {
                value += header[index++];
                continue;
              }
              value += String.fromCharCode(code2);
            }
            continue parameter;
          }
          const valueStart = index;
          index = skipValue(header, index, len);
          if (parameters[key] === void 0) {
            const valueEnd = trailingOWS(header, valueStart, index);
            parameters[key] = header.slice(valueStart, valueEnd);
          }
          continue parameter;
        }
        index++;
      }
    }
    return parameters;
  }
  function skipValue(str, index, len) {
    while (index < len) {
      const char = str.charCodeAt(index);
      if (char === SEMI)
        break;
      index++;
    }
    return index;
  }
  function skipOWS(header, index, len) {
    while (index < len) {
      const char = header.charCodeAt(index);
      if (char !== SP && char !== HTAB)
        break;
      index++;
    }
    return index;
  }
  function trailingOWS(header, start, end) {
    while (end > start) {
      const char = header.charCodeAt(end - 1);
      if (char !== SP && char !== HTAB)
        break;
      end--;
    }
    return end;
  }
  function qstring(str) {
    if (TOKEN_REGEXP.test(str))
      return str;
    if (TEXT_REGEXP.test(str))
      return `"${str.replace(QUOTE_REGEXP, "\\$&")}"`;
    throw new TypeError(`Invalid parameter value: ${str}`);
  }
  return dist;
}
var distExports = requireDist();
const intRegex = /^-?\d+$/;
const noiseValue = /^-?\d+n+$/;
const originalStringify = JSON.stringify;
const originalParse = JSON.parse;
const customFormat = /^-?\d+n$/;
const bigIntsStringify = /([\[:])?"(-?\d+)n"($|([\\n]|\s)*(\s|[\\n])*[,\}\]])/g;
const noiseStringify = /([\[:])?("-?\d+n+)n("$|"([\\n]|\s)*(\s|[\\n])*[,\}\]])/g;
const JSONStringify = (value, replacer, space) => {
  if ("rawJSON" in JSON) {
    return originalStringify(
      value,
      (key, value2) => {
        if (typeof value2 === "bigint") return JSON.rawJSON(value2.toString());
        if (Array.isArray(replacer) && replacer.includes(key)) return value2;
        return value2;
      },
      space
    );
  }
  if (!value) return originalStringify(value, replacer, space);
  const convertedToCustomJSON = originalStringify(
    value,
    (key, value2) => {
      const isNoise = typeof value2 === "string" && noiseValue.test(value2);
      if (isNoise) return value2.toString() + "n";
      if (typeof value2 === "bigint") return value2.toString() + "n";
      if (Array.isArray(replacer) && replacer.includes(key)) return value2;
      return value2;
    },
    space
  );
  const processedJSON = convertedToCustomJSON.replace(
    bigIntsStringify,
    "$1$2$3"
  );
  const denoisedJSON = processedJSON.replace(noiseStringify, "$1$2$3");
  return denoisedJSON;
};
const featureCache = /* @__PURE__ */ new Map();
const isContextSourceSupported = () => {
  const parseFingerprint = JSON.parse.toString();
  if (featureCache.has(parseFingerprint)) {
    return featureCache.get(parseFingerprint);
  }
  try {
    const result = JSON.parse(
      "1",
      (_, __, context) => !!context?.source && context.source === "1"
    );
    featureCache.set(parseFingerprint, result);
    return result;
  } catch {
    featureCache.set(parseFingerprint, false);
    return false;
  }
};
const convertMarkedBigIntsReviver = (key, value, context, userReviver) => {
  const isCustomFormatBigInt = typeof value === "string" && customFormat.test(value);
  if (isCustomFormatBigInt) return BigInt(value.slice(0, -1));
  const isNoiseValue = typeof value === "string" && noiseValue.test(value);
  if (isNoiseValue) return value.slice(0, -1);
  return value;
};
const JSONParseV2 = (text, reviver) => {
  return JSON.parse(text, (key, value, context) => {
    const isBigNumber = typeof value === "number" && (value > Number.MAX_SAFE_INTEGER || value < Number.MIN_SAFE_INTEGER);
    const isInt = context && intRegex.test(context.source);
    const isBigInt = isBigNumber && isInt;
    if (isBigInt) return BigInt(context.source);
    return value;
  });
};
const MAX_INT = Number.MAX_SAFE_INTEGER.toString();
const MAX_DIGITS = MAX_INT.length;
const stringsOrLargeNumbers = /"(?:\\.|[^"])*"|-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?/g;
const noiseValueWithQuotes = /^"-?\d+n+"$/;
const JSONParse = (text, reviver) => {
  if (!text) return originalParse(text, reviver);
  if (isContextSourceSupported()) return JSONParseV2(text);
  const serializedData = text.replace(
    stringsOrLargeNumbers,
    (text2, digits, fractional, exponential) => {
      const isString = text2[0] === '"';
      const isNoise = isString && noiseValueWithQuotes.test(text2);
      if (isNoise) return text2.substring(0, text2.length - 1) + 'n"';
      const isFractionalOrExponential = fractional || exponential;
      const isLessThanMaxSafeInt = digits && (digits.length < MAX_DIGITS || digits.length === MAX_DIGITS && digits <= MAX_INT);
      if (isString || isFractionalOrExponential || isLessThanMaxSafeInt)
        return text2;
      return '"' + text2 + 'n"';
    }
  );
  return originalParse(
    serializedData,
    (key, value, context) => convertMarkedBigIntsReviver(key, value)
  );
};
class RequestError extends Error {
  name;
  /**
   * http status code
   */
  status;
  /**
   * Request options that lead to the error.
   */
  request;
  /**
   * Response object if a response was received
   */
  response;
  constructor(message, statusCode, options) {
    super(message, { cause: options.cause });
    this.name = "HttpError";
    this.status = Number.parseInt(statusCode);
    if (Number.isNaN(this.status)) {
      this.status = 0;
    }
    if ("response" in options) {
      this.response = options.response;
    }
    const requestCopy = Object.assign({}, options.request);
    if (options.request.headers.authorization) {
      requestCopy.headers = Object.assign({}, options.request.headers, {
        authorization: options.request.headers.authorization.replace(
          /(?<! ) .*$/,
          " [REDACTED]"
        )
      });
    }
    requestCopy.url = requestCopy.url.replace(/\bclient_secret=\w+/g, "client_secret=[REDACTED]").replace(/\baccess_token=\w+/g, "access_token=[REDACTED]");
    this.request = requestCopy;
  }
}
var VERSION$5 = "10.0.9";
var defaults_default = {
  headers: {
    "user-agent": `octokit-request.js/${VERSION$5} ${getUserAgent()}`
  }
};
function isPlainObject(value) {
  if (typeof value !== "object" || value === null) return false;
  if (Object.prototype.toString.call(value) !== "[object Object]") return false;
  const proto = Object.getPrototypeOf(value);
  if (proto === null) return true;
  const Ctor = Object.prototype.hasOwnProperty.call(proto, "constructor") && proto.constructor;
  return typeof Ctor === "function" && Ctor instanceof Ctor && Function.prototype.call(Ctor) === Function.prototype.call(value);
}
var noop$1 = () => "";
async function fetchWrapper(requestOptions) {
  const fetch2 = requestOptions.request?.fetch || globalThis.fetch;
  if (!fetch2) {
    throw new Error(
      "fetch is not set. Please pass a fetch implementation as new Octokit({ request: { fetch }}). Learn more at https://github.com/octokit/octokit.js/#fetch-missing"
    );
  }
  const log = requestOptions.request?.log || console;
  const parseSuccessResponseBody = requestOptions.request?.parseSuccessResponseBody !== false;
  const body = isPlainObject(requestOptions.body) || Array.isArray(requestOptions.body) ? JSONStringify(requestOptions.body) : requestOptions.body;
  const requestHeaders = Object.fromEntries(
    Object.entries(requestOptions.headers).map(([name, value]) => [
      name,
      String(value)
    ])
  );
  let fetchResponse;
  try {
    fetchResponse = await fetch2(requestOptions.url, {
      method: requestOptions.method,
      body,
      redirect: requestOptions.request?.redirect,
      headers: requestHeaders,
      signal: requestOptions.request?.signal,
      // duplex must be set if request.body is ReadableStream or Async Iterables.
      // See https://fetch.spec.whatwg.org/#dom-requestinit-duplex.
      ...requestOptions.body && { duplex: "half" }
    });
  } catch (error) {
    let message = "Unknown Error";
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        error.status = 500;
        throw error;
      }
      message = error.message;
      if (error.name === "TypeError" && "cause" in error) {
        if (error.cause instanceof Error) {
          message = error.cause.message;
        } else if (typeof error.cause === "string") {
          message = error.cause;
        }
      }
    }
    const requestError = new RequestError(message, 500, {
      request: requestOptions
    });
    requestError.cause = error;
    throw requestError;
  }
  const status = fetchResponse.status;
  const url = fetchResponse.url;
  const responseHeaders = {};
  for (const [key, value] of fetchResponse.headers) {
    responseHeaders[key] = value;
  }
  const octokitResponse = {
    url,
    status,
    headers: responseHeaders,
    data: ""
  };
  if ("deprecation" in responseHeaders) {
    const matches = responseHeaders.link && responseHeaders.link.match(/<([^<>]+)>; rel="deprecation"/);
    const deprecationLink = matches && matches.pop();
    log.warn(
      `[@octokit/request] "${requestOptions.method} ${requestOptions.url}" is deprecated. It is scheduled to be removed on ${responseHeaders.sunset}${deprecationLink ? `. See ${deprecationLink}` : ""}`
    );
  }
  if (status === 204 || status === 205) {
    return octokitResponse;
  }
  if (requestOptions.method === "HEAD") {
    if (status < 400) {
      return octokitResponse;
    }
    throw new RequestError(fetchResponse.statusText, status, {
      response: octokitResponse,
      request: requestOptions
    });
  }
  if (status === 304) {
    octokitResponse.data = await getResponseData(fetchResponse);
    throw new RequestError("Not modified", status, {
      response: octokitResponse,
      request: requestOptions
    });
  }
  if (status >= 400) {
    octokitResponse.data = await getResponseData(fetchResponse);
    throw new RequestError(toErrorMessage(octokitResponse.data), status, {
      response: octokitResponse,
      request: requestOptions
    });
  }
  octokitResponse.data = parseSuccessResponseBody ? await getResponseData(fetchResponse) : fetchResponse.body;
  return octokitResponse;
}
async function getResponseData(response) {
  const contentType = response.headers.get("content-type");
  if (!contentType) {
    return response.text().catch(noop$1);
  }
  const mimetype = distExports.parse(contentType);
  if (isJSONResponse(mimetype)) {
    let text = "";
    try {
      text = await response.text();
      return JSONParse(text);
    } catch (err) {
      return text;
    }
  } else if (mimetype.type.startsWith("text/") || mimetype.parameters.charset?.toLowerCase() === "utf-8") {
    return response.text().catch(noop$1);
  } else {
    return response.arrayBuffer().catch(
      /* v8 ignore next -- @preserve */
      () => new ArrayBuffer(0)
    );
  }
}
function isJSONResponse(mimetype) {
  return mimetype.type === "application/json" || mimetype.type === "application/scim+json";
}
function toErrorMessage(data) {
  if (typeof data === "string") {
    return data;
  }
  if (data instanceof ArrayBuffer) {
    return "Unknown error";
  }
  if ("message" in data) {
    const suffix = "documentation_url" in data ? ` - ${data.documentation_url}` : "";
    return Array.isArray(data.errors) ? `${data.message}: ${data.errors.map((v) => JSON.stringify(v)).join(", ")}${suffix}` : `${data.message}${suffix}`;
  }
  return `Unknown error: ${JSON.stringify(data)}`;
}
function withDefaults(oldEndpoint, newDefaults) {
  const endpoint2 = oldEndpoint.defaults(newDefaults);
  const newApi = function(route, parameters) {
    const endpointOptions = endpoint2.merge(route, parameters);
    if (!endpointOptions.request || !endpointOptions.request.hook) {
      return fetchWrapper(endpoint2.parse(endpointOptions));
    }
    const request2 = (route2, parameters2) => {
      return fetchWrapper(
        endpoint2.parse(endpoint2.merge(route2, parameters2))
      );
    };
    Object.assign(request2, {
      endpoint: endpoint2,
      defaults: withDefaults.bind(null, endpoint2)
    });
    return endpointOptions.request.hook(request2, endpointOptions);
  };
  return Object.assign(newApi, {
    endpoint: endpoint2,
    defaults: withDefaults.bind(null, endpoint2)
  });
}
var request = withDefaults(endpoint, defaults_default);
var b64url = "(?:[a-zA-Z0-9_-]+)";
var sep = "\\.";
var jwtRE = new RegExp(`^${b64url}${sep}${b64url}${sep}${b64url}$`);
var isJWT = jwtRE.test.bind(jwtRE);
async function auth(token) {
  const isApp = isJWT(token);
  const isInstallation = token.startsWith("v1.") || token.startsWith("ghs_");
  const isUserToServer = token.startsWith("ghu_");
  const tokenType = isApp ? "app" : isInstallation ? "installation" : isUserToServer ? "user-to-server" : "oauth";
  return {
    type: "token",
    token,
    tokenType
  };
}
function withAuthorizationPrefix(token) {
  if (token.split(/\./).length === 3) {
    return `bearer ${token}`;
  }
  return `token ${token}`;
}
async function hook(token, request2, route, parameters) {
  const endpoint2 = request2.endpoint.merge(
    route,
    parameters
  );
  endpoint2.headers.authorization = withAuthorizationPrefix(token);
  return request2(endpoint2);
}
var createTokenAuth = function createTokenAuth2(token) {
  if (!token) {
    throw new Error("[@octokit/auth-token] No token passed to createTokenAuth");
  }
  if (typeof token !== "string") {
    throw new Error(
      "[@octokit/auth-token] Token passed to createTokenAuth is not a string"
    );
  }
  token = token.replace(/^(token|bearer) +/i, "");
  return Object.assign(auth.bind(null, token), {
    hook: hook.bind(null, token)
  });
};
const VERSION$4 = "7.0.6";
const noop = () => {
};
const consoleWarn = console.warn.bind(console);
const consoleError = console.error.bind(console);
function createLogger(logger = {}) {
  if (typeof logger.debug !== "function") {
    logger.debug = noop;
  }
  if (typeof logger.info !== "function") {
    logger.info = noop;
  }
  if (typeof logger.warn !== "function") {
    logger.warn = consoleWarn;
  }
  if (typeof logger.error !== "function") {
    logger.error = consoleError;
  }
  return logger;
}
const userAgentTrail = `octokit-core.js/${VERSION$4} ${getUserAgent()}`;
let Octokit$1 = class Octokit {
  static VERSION = VERSION$4;
  static defaults(defaults) {
    const OctokitWithDefaults = class extends this {
      constructor(...args) {
        const options = args[0] || {};
        if (typeof defaults === "function") {
          super(defaults(options));
          return;
        }
        super(
          Object.assign(
            {},
            defaults,
            options,
            options.userAgent && defaults.userAgent ? {
              userAgent: `${options.userAgent} ${defaults.userAgent}`
            } : null
          )
        );
      }
    };
    return OctokitWithDefaults;
  }
  static plugins = [];
  /**
   * Attach a plugin (or many) to your Octokit instance.
   *
   * @example
   * const API = Octokit.plugin(plugin1, plugin2, plugin3, ...)
   */
  static plugin(...newPlugins) {
    const currentPlugins = this.plugins;
    const NewOctokit = class extends this {
      static plugins = currentPlugins.concat(
        newPlugins.filter((plugin) => !currentPlugins.includes(plugin))
      );
    };
    return NewOctokit;
  }
  constructor(options = {}) {
    const hook2 = new Hook.Collection();
    const requestDefaults = {
      baseUrl: request.endpoint.DEFAULTS.baseUrl,
      headers: {},
      request: Object.assign({}, options.request, {
        // @ts-ignore internal usage only, no need to type
        hook: hook2.bind(null, "request")
      }),
      mediaType: {
        previews: [],
        format: ""
      }
    };
    requestDefaults.headers["user-agent"] = options.userAgent ? `${options.userAgent} ${userAgentTrail}` : userAgentTrail;
    if (options.baseUrl) {
      requestDefaults.baseUrl = options.baseUrl;
    }
    if (options.previews) {
      requestDefaults.mediaType.previews = options.previews;
    }
    if (options.timeZone) {
      requestDefaults.headers["time-zone"] = options.timeZone;
    }
    this.request = request.defaults(requestDefaults);
    this.graphql = graphql.withCustomRequest(this.request).defaults(requestDefaults);
    this.log = createLogger(options.log);
    this.hook = hook2;
    if (!options.authStrategy) {
      if (!options.auth) {
        this.auth = async () => ({
          type: "unauthenticated"
        });
      } else {
        const auth2 = createTokenAuth(options.auth);
        hook2.wrap("request", auth2.hook);
        this.auth = auth2;
      }
    } else {
      const { authStrategy, ...otherOptions } = options;
      const auth2 = authStrategy(
        Object.assign(
          {
            request: this.request,
            log: this.log,
            // we pass the current octokit instance as well as its constructor options
            // to allow for authentication strategies that return a new octokit instance
            // that shares the same internal state as the current one. The original
            // requirement for this was the "event-octokit" authentication strategy
            // of https://github.com/probot/octokit-auth-probot.
            octokit: this,
            octokitOptions: otherOptions
          },
          options.auth
        )
      );
      hook2.wrap("request", auth2.hook);
      this.auth = auth2;
    }
    const classConstructor = this.constructor;
    for (let i = 0; i < classConstructor.plugins.length; ++i) {
      Object.assign(this, classConstructor.plugins[i](this, options));
    }
  }
  // assigned during constructor
  request;
  graphql;
  log;
  hook;
  // TODO: type `octokit.auth` based on passed options.authStrategy
  auth;
};
const VERSION$3 = "6.0.0";
function requestLog(octokit) {
  octokit.hook.wrap("request", (request2, options) => {
    octokit.log.debug("request", options);
    const start = Date.now();
    const requestOptions = octokit.request.endpoint.parse(options);
    const path2 = requestOptions.url.replace(options.baseUrl, "");
    return request2(options).then((response) => {
      const requestId = response.headers["x-github-request-id"];
      octokit.log.info(
        `${requestOptions.method} ${path2} - ${response.status} with id ${requestId} in ${Date.now() - start}ms`
      );
      return response;
    }).catch((error) => {
      const requestId = error.response?.headers["x-github-request-id"] || "UNKNOWN";
      octokit.log.error(
        `${requestOptions.method} ${path2} - ${error.status} with id ${requestId} in ${Date.now() - start}ms`
      );
      throw error;
    });
  });
}
requestLog.VERSION = VERSION$3;
var VERSION$2 = "0.0.0-development";
function normalizePaginatedListResponse(response) {
  if (!response.data) {
    return {
      ...response,
      data: []
    };
  }
  const responseNeedsNormalization = ("total_count" in response.data || "total_commits" in response.data) && !("url" in response.data);
  if (!responseNeedsNormalization) return response;
  const incompleteResults = response.data.incomplete_results;
  const repositorySelection = response.data.repository_selection;
  const totalCount = response.data.total_count;
  const totalCommits = response.data.total_commits;
  delete response.data.incomplete_results;
  delete response.data.repository_selection;
  delete response.data.total_count;
  delete response.data.total_commits;
  const namespaceKey = Object.keys(response.data)[0];
  const data = response.data[namespaceKey];
  response.data = data;
  if (typeof incompleteResults !== "undefined") {
    response.data.incomplete_results = incompleteResults;
  }
  if (typeof repositorySelection !== "undefined") {
    response.data.repository_selection = repositorySelection;
  }
  response.data.total_count = totalCount;
  response.data.total_commits = totalCommits;
  return response;
}
function iterator(octokit, route, parameters) {
  const options = typeof route === "function" ? route.endpoint(parameters) : octokit.request.endpoint(route, parameters);
  const requestMethod = typeof route === "function" ? route : octokit.request;
  const method = options.method;
  const headers = options.headers;
  let url = options.url;
  return {
    [Symbol.asyncIterator]: () => ({
      async next() {
        if (!url) return { done: true };
        try {
          const response = await requestMethod({ method, url, headers });
          const normalizedResponse = normalizePaginatedListResponse(response);
          url = ((normalizedResponse.headers.link || "").match(
            /<([^<>]+)>;\s*rel="next"/
          ) || [])[1];
          if (!url && "total_commits" in normalizedResponse.data) {
            const parsedUrl = new URL(normalizedResponse.url);
            const params = parsedUrl.searchParams;
            const page = parseInt(params.get("page") || "1", 10);
            const per_page = parseInt(params.get("per_page") || "250", 10);
            if (page * per_page < normalizedResponse.data.total_commits) {
              params.set("page", String(page + 1));
              url = parsedUrl.toString();
            }
          }
          return { value: normalizedResponse };
        } catch (error) {
          if (error.status !== 409) throw error;
          url = "";
          return {
            value: {
              status: 200,
              headers: {},
              data: []
            }
          };
        }
      }
    })
  };
}
function paginate(octokit, route, parameters, mapFn) {
  if (typeof parameters === "function") {
    mapFn = parameters;
    parameters = void 0;
  }
  return gather(
    octokit,
    [],
    iterator(octokit, route, parameters)[Symbol.asyncIterator](),
    mapFn
  );
}
function gather(octokit, results, iterator2, mapFn) {
  return iterator2.next().then((result) => {
    if (result.done) {
      return results;
    }
    let earlyExit = false;
    function done() {
      earlyExit = true;
    }
    results = results.concat(
      mapFn ? mapFn(result.value, done) : result.value.data
    );
    if (earlyExit) {
      return results;
    }
    return gather(octokit, results, iterator2, mapFn);
  });
}
Object.assign(paginate, {
  iterator
});
function paginateRest(octokit) {
  return {
    paginate: Object.assign(paginate.bind(null, octokit), {
      iterator: iterator.bind(null, octokit)
    })
  };
}
paginateRest.VERSION = VERSION$2;
const VERSION$1 = "17.0.0";
const Endpoints = {
  actions: {
    addCustomLabelsToSelfHostedRunnerForOrg: [
      "POST /orgs/{org}/actions/runners/{runner_id}/labels"
    ],
    addCustomLabelsToSelfHostedRunnerForRepo: [
      "POST /repos/{owner}/{repo}/actions/runners/{runner_id}/labels"
    ],
    addRepoAccessToSelfHostedRunnerGroupInOrg: [
      "PUT /orgs/{org}/actions/runner-groups/{runner_group_id}/repositories/{repository_id}"
    ],
    addSelectedRepoToOrgSecret: [
      "PUT /orgs/{org}/actions/secrets/{secret_name}/repositories/{repository_id}"
    ],
    addSelectedRepoToOrgVariable: [
      "PUT /orgs/{org}/actions/variables/{name}/repositories/{repository_id}"
    ],
    approveWorkflowRun: [
      "POST /repos/{owner}/{repo}/actions/runs/{run_id}/approve"
    ],
    cancelWorkflowRun: [
      "POST /repos/{owner}/{repo}/actions/runs/{run_id}/cancel"
    ],
    createEnvironmentVariable: [
      "POST /repos/{owner}/{repo}/environments/{environment_name}/variables"
    ],
    createHostedRunnerForOrg: ["POST /orgs/{org}/actions/hosted-runners"],
    createOrUpdateEnvironmentSecret: [
      "PUT /repos/{owner}/{repo}/environments/{environment_name}/secrets/{secret_name}"
    ],
    createOrUpdateOrgSecret: ["PUT /orgs/{org}/actions/secrets/{secret_name}"],
    createOrUpdateRepoSecret: [
      "PUT /repos/{owner}/{repo}/actions/secrets/{secret_name}"
    ],
    createOrgVariable: ["POST /orgs/{org}/actions/variables"],
    createRegistrationTokenForOrg: [
      "POST /orgs/{org}/actions/runners/registration-token"
    ],
    createRegistrationTokenForRepo: [
      "POST /repos/{owner}/{repo}/actions/runners/registration-token"
    ],
    createRemoveTokenForOrg: ["POST /orgs/{org}/actions/runners/remove-token"],
    createRemoveTokenForRepo: [
      "POST /repos/{owner}/{repo}/actions/runners/remove-token"
    ],
    createRepoVariable: ["POST /repos/{owner}/{repo}/actions/variables"],
    createWorkflowDispatch: [
      "POST /repos/{owner}/{repo}/actions/workflows/{workflow_id}/dispatches"
    ],
    deleteActionsCacheById: [
      "DELETE /repos/{owner}/{repo}/actions/caches/{cache_id}"
    ],
    deleteActionsCacheByKey: [
      "DELETE /repos/{owner}/{repo}/actions/caches{?key,ref}"
    ],
    deleteArtifact: [
      "DELETE /repos/{owner}/{repo}/actions/artifacts/{artifact_id}"
    ],
    deleteCustomImageFromOrg: [
      "DELETE /orgs/{org}/actions/hosted-runners/images/custom/{image_definition_id}"
    ],
    deleteCustomImageVersionFromOrg: [
      "DELETE /orgs/{org}/actions/hosted-runners/images/custom/{image_definition_id}/versions/{version}"
    ],
    deleteEnvironmentSecret: [
      "DELETE /repos/{owner}/{repo}/environments/{environment_name}/secrets/{secret_name}"
    ],
    deleteEnvironmentVariable: [
      "DELETE /repos/{owner}/{repo}/environments/{environment_name}/variables/{name}"
    ],
    deleteHostedRunnerForOrg: [
      "DELETE /orgs/{org}/actions/hosted-runners/{hosted_runner_id}"
    ],
    deleteOrgSecret: ["DELETE /orgs/{org}/actions/secrets/{secret_name}"],
    deleteOrgVariable: ["DELETE /orgs/{org}/actions/variables/{name}"],
    deleteRepoSecret: [
      "DELETE /repos/{owner}/{repo}/actions/secrets/{secret_name}"
    ],
    deleteRepoVariable: [
      "DELETE /repos/{owner}/{repo}/actions/variables/{name}"
    ],
    deleteSelfHostedRunnerFromOrg: [
      "DELETE /orgs/{org}/actions/runners/{runner_id}"
    ],
    deleteSelfHostedRunnerFromRepo: [
      "DELETE /repos/{owner}/{repo}/actions/runners/{runner_id}"
    ],
    deleteWorkflowRun: ["DELETE /repos/{owner}/{repo}/actions/runs/{run_id}"],
    deleteWorkflowRunLogs: [
      "DELETE /repos/{owner}/{repo}/actions/runs/{run_id}/logs"
    ],
    disableSelectedRepositoryGithubActionsOrganization: [
      "DELETE /orgs/{org}/actions/permissions/repositories/{repository_id}"
    ],
    disableWorkflow: [
      "PUT /repos/{owner}/{repo}/actions/workflows/{workflow_id}/disable"
    ],
    downloadArtifact: [
      "GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}/{archive_format}"
    ],
    downloadJobLogsForWorkflowRun: [
      "GET /repos/{owner}/{repo}/actions/jobs/{job_id}/logs"
    ],
    downloadWorkflowRunAttemptLogs: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{attempt_number}/logs"
    ],
    downloadWorkflowRunLogs: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs"
    ],
    enableSelectedRepositoryGithubActionsOrganization: [
      "PUT /orgs/{org}/actions/permissions/repositories/{repository_id}"
    ],
    enableWorkflow: [
      "PUT /repos/{owner}/{repo}/actions/workflows/{workflow_id}/enable"
    ],
    forceCancelWorkflowRun: [
      "POST /repos/{owner}/{repo}/actions/runs/{run_id}/force-cancel"
    ],
    generateRunnerJitconfigForOrg: [
      "POST /orgs/{org}/actions/runners/generate-jitconfig"
    ],
    generateRunnerJitconfigForRepo: [
      "POST /repos/{owner}/{repo}/actions/runners/generate-jitconfig"
    ],
    getActionsCacheList: ["GET /repos/{owner}/{repo}/actions/caches"],
    getActionsCacheUsage: ["GET /repos/{owner}/{repo}/actions/cache/usage"],
    getActionsCacheUsageByRepoForOrg: [
      "GET /orgs/{org}/actions/cache/usage-by-repository"
    ],
    getActionsCacheUsageForOrg: ["GET /orgs/{org}/actions/cache/usage"],
    getAllowedActionsOrganization: [
      "GET /orgs/{org}/actions/permissions/selected-actions"
    ],
    getAllowedActionsRepository: [
      "GET /repos/{owner}/{repo}/actions/permissions/selected-actions"
    ],
    getArtifact: ["GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}"],
    getCustomImageForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/images/custom/{image_definition_id}"
    ],
    getCustomImageVersionForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/images/custom/{image_definition_id}/versions/{version}"
    ],
    getCustomOidcSubClaimForRepo: [
      "GET /repos/{owner}/{repo}/actions/oidc/customization/sub"
    ],
    getEnvironmentPublicKey: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/secrets/public-key"
    ],
    getEnvironmentSecret: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/secrets/{secret_name}"
    ],
    getEnvironmentVariable: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/variables/{name}"
    ],
    getGithubActionsDefaultWorkflowPermissionsOrganization: [
      "GET /orgs/{org}/actions/permissions/workflow"
    ],
    getGithubActionsDefaultWorkflowPermissionsRepository: [
      "GET /repos/{owner}/{repo}/actions/permissions/workflow"
    ],
    getGithubActionsPermissionsOrganization: [
      "GET /orgs/{org}/actions/permissions"
    ],
    getGithubActionsPermissionsRepository: [
      "GET /repos/{owner}/{repo}/actions/permissions"
    ],
    getHostedRunnerForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/{hosted_runner_id}"
    ],
    getHostedRunnersGithubOwnedImagesForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/images/github-owned"
    ],
    getHostedRunnersLimitsForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/limits"
    ],
    getHostedRunnersMachineSpecsForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/machine-sizes"
    ],
    getHostedRunnersPartnerImagesForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/images/partner"
    ],
    getHostedRunnersPlatformsForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/platforms"
    ],
    getJobForWorkflowRun: ["GET /repos/{owner}/{repo}/actions/jobs/{job_id}"],
    getOrgPublicKey: ["GET /orgs/{org}/actions/secrets/public-key"],
    getOrgSecret: ["GET /orgs/{org}/actions/secrets/{secret_name}"],
    getOrgVariable: ["GET /orgs/{org}/actions/variables/{name}"],
    getPendingDeploymentsForRun: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/pending_deployments"
    ],
    getRepoPermissions: [
      "GET /repos/{owner}/{repo}/actions/permissions",
      {},
      { renamed: ["actions", "getGithubActionsPermissionsRepository"] }
    ],
    getRepoPublicKey: ["GET /repos/{owner}/{repo}/actions/secrets/public-key"],
    getRepoSecret: ["GET /repos/{owner}/{repo}/actions/secrets/{secret_name}"],
    getRepoVariable: ["GET /repos/{owner}/{repo}/actions/variables/{name}"],
    getReviewsForRun: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/approvals"
    ],
    getSelfHostedRunnerForOrg: ["GET /orgs/{org}/actions/runners/{runner_id}"],
    getSelfHostedRunnerForRepo: [
      "GET /repos/{owner}/{repo}/actions/runners/{runner_id}"
    ],
    getWorkflow: ["GET /repos/{owner}/{repo}/actions/workflows/{workflow_id}"],
    getWorkflowAccessToRepository: [
      "GET /repos/{owner}/{repo}/actions/permissions/access"
    ],
    getWorkflowRun: ["GET /repos/{owner}/{repo}/actions/runs/{run_id}"],
    getWorkflowRunAttempt: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{attempt_number}"
    ],
    getWorkflowRunUsage: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/timing"
    ],
    getWorkflowUsage: [
      "GET /repos/{owner}/{repo}/actions/workflows/{workflow_id}/timing"
    ],
    listArtifactsForRepo: ["GET /repos/{owner}/{repo}/actions/artifacts"],
    listCustomImageVersionsForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/images/custom/{image_definition_id}/versions"
    ],
    listCustomImagesForOrg: [
      "GET /orgs/{org}/actions/hosted-runners/images/custom"
    ],
    listEnvironmentSecrets: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/secrets"
    ],
    listEnvironmentVariables: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/variables"
    ],
    listGithubHostedRunnersInGroupForOrg: [
      "GET /orgs/{org}/actions/runner-groups/{runner_group_id}/hosted-runners"
    ],
    listHostedRunnersForOrg: ["GET /orgs/{org}/actions/hosted-runners"],
    listJobsForWorkflowRun: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/jobs"
    ],
    listJobsForWorkflowRunAttempt: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{attempt_number}/jobs"
    ],
    listLabelsForSelfHostedRunnerForOrg: [
      "GET /orgs/{org}/actions/runners/{runner_id}/labels"
    ],
    listLabelsForSelfHostedRunnerForRepo: [
      "GET /repos/{owner}/{repo}/actions/runners/{runner_id}/labels"
    ],
    listOrgSecrets: ["GET /orgs/{org}/actions/secrets"],
    listOrgVariables: ["GET /orgs/{org}/actions/variables"],
    listRepoOrganizationSecrets: [
      "GET /repos/{owner}/{repo}/actions/organization-secrets"
    ],
    listRepoOrganizationVariables: [
      "GET /repos/{owner}/{repo}/actions/organization-variables"
    ],
    listRepoSecrets: ["GET /repos/{owner}/{repo}/actions/secrets"],
    listRepoVariables: ["GET /repos/{owner}/{repo}/actions/variables"],
    listRepoWorkflows: ["GET /repos/{owner}/{repo}/actions/workflows"],
    listRunnerApplicationsForOrg: ["GET /orgs/{org}/actions/runners/downloads"],
    listRunnerApplicationsForRepo: [
      "GET /repos/{owner}/{repo}/actions/runners/downloads"
    ],
    listSelectedReposForOrgSecret: [
      "GET /orgs/{org}/actions/secrets/{secret_name}/repositories"
    ],
    listSelectedReposForOrgVariable: [
      "GET /orgs/{org}/actions/variables/{name}/repositories"
    ],
    listSelectedRepositoriesEnabledGithubActionsOrganization: [
      "GET /orgs/{org}/actions/permissions/repositories"
    ],
    listSelfHostedRunnersForOrg: ["GET /orgs/{org}/actions/runners"],
    listSelfHostedRunnersForRepo: ["GET /repos/{owner}/{repo}/actions/runners"],
    listWorkflowRunArtifacts: [
      "GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts"
    ],
    listWorkflowRuns: [
      "GET /repos/{owner}/{repo}/actions/workflows/{workflow_id}/runs"
    ],
    listWorkflowRunsForRepo: ["GET /repos/{owner}/{repo}/actions/runs"],
    reRunJobForWorkflowRun: [
      "POST /repos/{owner}/{repo}/actions/jobs/{job_id}/rerun"
    ],
    reRunWorkflow: ["POST /repos/{owner}/{repo}/actions/runs/{run_id}/rerun"],
    reRunWorkflowFailedJobs: [
      "POST /repos/{owner}/{repo}/actions/runs/{run_id}/rerun-failed-jobs"
    ],
    removeAllCustomLabelsFromSelfHostedRunnerForOrg: [
      "DELETE /orgs/{org}/actions/runners/{runner_id}/labels"
    ],
    removeAllCustomLabelsFromSelfHostedRunnerForRepo: [
      "DELETE /repos/{owner}/{repo}/actions/runners/{runner_id}/labels"
    ],
    removeCustomLabelFromSelfHostedRunnerForOrg: [
      "DELETE /orgs/{org}/actions/runners/{runner_id}/labels/{name}"
    ],
    removeCustomLabelFromSelfHostedRunnerForRepo: [
      "DELETE /repos/{owner}/{repo}/actions/runners/{runner_id}/labels/{name}"
    ],
    removeSelectedRepoFromOrgSecret: [
      "DELETE /orgs/{org}/actions/secrets/{secret_name}/repositories/{repository_id}"
    ],
    removeSelectedRepoFromOrgVariable: [
      "DELETE /orgs/{org}/actions/variables/{name}/repositories/{repository_id}"
    ],
    reviewCustomGatesForRun: [
      "POST /repos/{owner}/{repo}/actions/runs/{run_id}/deployment_protection_rule"
    ],
    reviewPendingDeploymentsForRun: [
      "POST /repos/{owner}/{repo}/actions/runs/{run_id}/pending_deployments"
    ],
    setAllowedActionsOrganization: [
      "PUT /orgs/{org}/actions/permissions/selected-actions"
    ],
    setAllowedActionsRepository: [
      "PUT /repos/{owner}/{repo}/actions/permissions/selected-actions"
    ],
    setCustomLabelsForSelfHostedRunnerForOrg: [
      "PUT /orgs/{org}/actions/runners/{runner_id}/labels"
    ],
    setCustomLabelsForSelfHostedRunnerForRepo: [
      "PUT /repos/{owner}/{repo}/actions/runners/{runner_id}/labels"
    ],
    setCustomOidcSubClaimForRepo: [
      "PUT /repos/{owner}/{repo}/actions/oidc/customization/sub"
    ],
    setGithubActionsDefaultWorkflowPermissionsOrganization: [
      "PUT /orgs/{org}/actions/permissions/workflow"
    ],
    setGithubActionsDefaultWorkflowPermissionsRepository: [
      "PUT /repos/{owner}/{repo}/actions/permissions/workflow"
    ],
    setGithubActionsPermissionsOrganization: [
      "PUT /orgs/{org}/actions/permissions"
    ],
    setGithubActionsPermissionsRepository: [
      "PUT /repos/{owner}/{repo}/actions/permissions"
    ],
    setSelectedReposForOrgSecret: [
      "PUT /orgs/{org}/actions/secrets/{secret_name}/repositories"
    ],
    setSelectedReposForOrgVariable: [
      "PUT /orgs/{org}/actions/variables/{name}/repositories"
    ],
    setSelectedRepositoriesEnabledGithubActionsOrganization: [
      "PUT /orgs/{org}/actions/permissions/repositories"
    ],
    setWorkflowAccessToRepository: [
      "PUT /repos/{owner}/{repo}/actions/permissions/access"
    ],
    updateEnvironmentVariable: [
      "PATCH /repos/{owner}/{repo}/environments/{environment_name}/variables/{name}"
    ],
    updateHostedRunnerForOrg: [
      "PATCH /orgs/{org}/actions/hosted-runners/{hosted_runner_id}"
    ],
    updateOrgVariable: ["PATCH /orgs/{org}/actions/variables/{name}"],
    updateRepoVariable: [
      "PATCH /repos/{owner}/{repo}/actions/variables/{name}"
    ]
  },
  activity: {
    checkRepoIsStarredByAuthenticatedUser: ["GET /user/starred/{owner}/{repo}"],
    deleteRepoSubscription: ["DELETE /repos/{owner}/{repo}/subscription"],
    deleteThreadSubscription: [
      "DELETE /notifications/threads/{thread_id}/subscription"
    ],
    getFeeds: ["GET /feeds"],
    getRepoSubscription: ["GET /repos/{owner}/{repo}/subscription"],
    getThread: ["GET /notifications/threads/{thread_id}"],
    getThreadSubscriptionForAuthenticatedUser: [
      "GET /notifications/threads/{thread_id}/subscription"
    ],
    listEventsForAuthenticatedUser: ["GET /users/{username}/events"],
    listNotificationsForAuthenticatedUser: ["GET /notifications"],
    listOrgEventsForAuthenticatedUser: [
      "GET /users/{username}/events/orgs/{org}"
    ],
    listPublicEvents: ["GET /events"],
    listPublicEventsForRepoNetwork: ["GET /networks/{owner}/{repo}/events"],
    listPublicEventsForUser: ["GET /users/{username}/events/public"],
    listPublicOrgEvents: ["GET /orgs/{org}/events"],
    listReceivedEventsForUser: ["GET /users/{username}/received_events"],
    listReceivedPublicEventsForUser: [
      "GET /users/{username}/received_events/public"
    ],
    listRepoEvents: ["GET /repos/{owner}/{repo}/events"],
    listRepoNotificationsForAuthenticatedUser: [
      "GET /repos/{owner}/{repo}/notifications"
    ],
    listReposStarredByAuthenticatedUser: ["GET /user/starred"],
    listReposStarredByUser: ["GET /users/{username}/starred"],
    listReposWatchedByUser: ["GET /users/{username}/subscriptions"],
    listStargazersForRepo: ["GET /repos/{owner}/{repo}/stargazers"],
    listWatchedReposForAuthenticatedUser: ["GET /user/subscriptions"],
    listWatchersForRepo: ["GET /repos/{owner}/{repo}/subscribers"],
    markNotificationsAsRead: ["PUT /notifications"],
    markRepoNotificationsAsRead: ["PUT /repos/{owner}/{repo}/notifications"],
    markThreadAsDone: ["DELETE /notifications/threads/{thread_id}"],
    markThreadAsRead: ["PATCH /notifications/threads/{thread_id}"],
    setRepoSubscription: ["PUT /repos/{owner}/{repo}/subscription"],
    setThreadSubscription: [
      "PUT /notifications/threads/{thread_id}/subscription"
    ],
    starRepoForAuthenticatedUser: ["PUT /user/starred/{owner}/{repo}"],
    unstarRepoForAuthenticatedUser: ["DELETE /user/starred/{owner}/{repo}"]
  },
  apps: {
    addRepoToInstallation: [
      "PUT /user/installations/{installation_id}/repositories/{repository_id}",
      {},
      { renamed: ["apps", "addRepoToInstallationForAuthenticatedUser"] }
    ],
    addRepoToInstallationForAuthenticatedUser: [
      "PUT /user/installations/{installation_id}/repositories/{repository_id}"
    ],
    checkToken: ["POST /applications/{client_id}/token"],
    createFromManifest: ["POST /app-manifests/{code}/conversions"],
    createInstallationAccessToken: [
      "POST /app/installations/{installation_id}/access_tokens"
    ],
    deleteAuthorization: ["DELETE /applications/{client_id}/grant"],
    deleteInstallation: ["DELETE /app/installations/{installation_id}"],
    deleteToken: ["DELETE /applications/{client_id}/token"],
    getAuthenticated: ["GET /app"],
    getBySlug: ["GET /apps/{app_slug}"],
    getInstallation: ["GET /app/installations/{installation_id}"],
    getOrgInstallation: ["GET /orgs/{org}/installation"],
    getRepoInstallation: ["GET /repos/{owner}/{repo}/installation"],
    getSubscriptionPlanForAccount: [
      "GET /marketplace_listing/accounts/{account_id}"
    ],
    getSubscriptionPlanForAccountStubbed: [
      "GET /marketplace_listing/stubbed/accounts/{account_id}"
    ],
    getUserInstallation: ["GET /users/{username}/installation"],
    getWebhookConfigForApp: ["GET /app/hook/config"],
    getWebhookDelivery: ["GET /app/hook/deliveries/{delivery_id}"],
    listAccountsForPlan: ["GET /marketplace_listing/plans/{plan_id}/accounts"],
    listAccountsForPlanStubbed: [
      "GET /marketplace_listing/stubbed/plans/{plan_id}/accounts"
    ],
    listInstallationReposForAuthenticatedUser: [
      "GET /user/installations/{installation_id}/repositories"
    ],
    listInstallationRequestsForAuthenticatedApp: [
      "GET /app/installation-requests"
    ],
    listInstallations: ["GET /app/installations"],
    listInstallationsForAuthenticatedUser: ["GET /user/installations"],
    listPlans: ["GET /marketplace_listing/plans"],
    listPlansStubbed: ["GET /marketplace_listing/stubbed/plans"],
    listReposAccessibleToInstallation: ["GET /installation/repositories"],
    listSubscriptionsForAuthenticatedUser: ["GET /user/marketplace_purchases"],
    listSubscriptionsForAuthenticatedUserStubbed: [
      "GET /user/marketplace_purchases/stubbed"
    ],
    listWebhookDeliveries: ["GET /app/hook/deliveries"],
    redeliverWebhookDelivery: [
      "POST /app/hook/deliveries/{delivery_id}/attempts"
    ],
    removeRepoFromInstallation: [
      "DELETE /user/installations/{installation_id}/repositories/{repository_id}",
      {},
      { renamed: ["apps", "removeRepoFromInstallationForAuthenticatedUser"] }
    ],
    removeRepoFromInstallationForAuthenticatedUser: [
      "DELETE /user/installations/{installation_id}/repositories/{repository_id}"
    ],
    resetToken: ["PATCH /applications/{client_id}/token"],
    revokeInstallationAccessToken: ["DELETE /installation/token"],
    scopeToken: ["POST /applications/{client_id}/token/scoped"],
    suspendInstallation: ["PUT /app/installations/{installation_id}/suspended"],
    unsuspendInstallation: [
      "DELETE /app/installations/{installation_id}/suspended"
    ],
    updateWebhookConfigForApp: ["PATCH /app/hook/config"]
  },
  billing: {
    getGithubActionsBillingOrg: ["GET /orgs/{org}/settings/billing/actions"],
    getGithubActionsBillingUser: [
      "GET /users/{username}/settings/billing/actions"
    ],
    getGithubBillingPremiumRequestUsageReportOrg: [
      "GET /organizations/{org}/settings/billing/premium_request/usage"
    ],
    getGithubBillingPremiumRequestUsageReportUser: [
      "GET /users/{username}/settings/billing/premium_request/usage"
    ],
    getGithubBillingUsageReportOrg: [
      "GET /organizations/{org}/settings/billing/usage"
    ],
    getGithubBillingUsageReportUser: [
      "GET /users/{username}/settings/billing/usage"
    ],
    getGithubPackagesBillingOrg: ["GET /orgs/{org}/settings/billing/packages"],
    getGithubPackagesBillingUser: [
      "GET /users/{username}/settings/billing/packages"
    ],
    getSharedStorageBillingOrg: [
      "GET /orgs/{org}/settings/billing/shared-storage"
    ],
    getSharedStorageBillingUser: [
      "GET /users/{username}/settings/billing/shared-storage"
    ]
  },
  campaigns: {
    createCampaign: ["POST /orgs/{org}/campaigns"],
    deleteCampaign: ["DELETE /orgs/{org}/campaigns/{campaign_number}"],
    getCampaignSummary: ["GET /orgs/{org}/campaigns/{campaign_number}"],
    listOrgCampaigns: ["GET /orgs/{org}/campaigns"],
    updateCampaign: ["PATCH /orgs/{org}/campaigns/{campaign_number}"]
  },
  checks: {
    create: ["POST /repos/{owner}/{repo}/check-runs"],
    createSuite: ["POST /repos/{owner}/{repo}/check-suites"],
    get: ["GET /repos/{owner}/{repo}/check-runs/{check_run_id}"],
    getSuite: ["GET /repos/{owner}/{repo}/check-suites/{check_suite_id}"],
    listAnnotations: [
      "GET /repos/{owner}/{repo}/check-runs/{check_run_id}/annotations"
    ],
    listForRef: ["GET /repos/{owner}/{repo}/commits/{ref}/check-runs"],
    listForSuite: [
      "GET /repos/{owner}/{repo}/check-suites/{check_suite_id}/check-runs"
    ],
    listSuitesForRef: ["GET /repos/{owner}/{repo}/commits/{ref}/check-suites"],
    rerequestRun: [
      "POST /repos/{owner}/{repo}/check-runs/{check_run_id}/rerequest"
    ],
    rerequestSuite: [
      "POST /repos/{owner}/{repo}/check-suites/{check_suite_id}/rerequest"
    ],
    setSuitesPreferences: [
      "PATCH /repos/{owner}/{repo}/check-suites/preferences"
    ],
    update: ["PATCH /repos/{owner}/{repo}/check-runs/{check_run_id}"]
  },
  codeScanning: {
    commitAutofix: [
      "POST /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}/autofix/commits"
    ],
    createAutofix: [
      "POST /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}/autofix"
    ],
    createVariantAnalysis: [
      "POST /repos/{owner}/{repo}/code-scanning/codeql/variant-analyses"
    ],
    deleteAnalysis: [
      "DELETE /repos/{owner}/{repo}/code-scanning/analyses/{analysis_id}{?confirm_delete}"
    ],
    deleteCodeqlDatabase: [
      "DELETE /repos/{owner}/{repo}/code-scanning/codeql/databases/{language}"
    ],
    getAlert: [
      "GET /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}",
      {},
      { renamedParameters: { alert_id: "alert_number" } }
    ],
    getAnalysis: [
      "GET /repos/{owner}/{repo}/code-scanning/analyses/{analysis_id}"
    ],
    getAutofix: [
      "GET /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}/autofix"
    ],
    getCodeqlDatabase: [
      "GET /repos/{owner}/{repo}/code-scanning/codeql/databases/{language}"
    ],
    getDefaultSetup: ["GET /repos/{owner}/{repo}/code-scanning/default-setup"],
    getSarif: ["GET /repos/{owner}/{repo}/code-scanning/sarifs/{sarif_id}"],
    getVariantAnalysis: [
      "GET /repos/{owner}/{repo}/code-scanning/codeql/variant-analyses/{codeql_variant_analysis_id}"
    ],
    getVariantAnalysisRepoTask: [
      "GET /repos/{owner}/{repo}/code-scanning/codeql/variant-analyses/{codeql_variant_analysis_id}/repos/{repo_owner}/{repo_name}"
    ],
    listAlertInstances: [
      "GET /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}/instances"
    ],
    listAlertsForOrg: ["GET /orgs/{org}/code-scanning/alerts"],
    listAlertsForRepo: ["GET /repos/{owner}/{repo}/code-scanning/alerts"],
    listAlertsInstances: [
      "GET /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}/instances",
      {},
      { renamed: ["codeScanning", "listAlertInstances"] }
    ],
    listCodeqlDatabases: [
      "GET /repos/{owner}/{repo}/code-scanning/codeql/databases"
    ],
    listRecentAnalyses: ["GET /repos/{owner}/{repo}/code-scanning/analyses"],
    updateAlert: [
      "PATCH /repos/{owner}/{repo}/code-scanning/alerts/{alert_number}"
    ],
    updateDefaultSetup: [
      "PATCH /repos/{owner}/{repo}/code-scanning/default-setup"
    ],
    uploadSarif: ["POST /repos/{owner}/{repo}/code-scanning/sarifs"]
  },
  codeSecurity: {
    attachConfiguration: [
      "POST /orgs/{org}/code-security/configurations/{configuration_id}/attach"
    ],
    attachEnterpriseConfiguration: [
      "POST /enterprises/{enterprise}/code-security/configurations/{configuration_id}/attach"
    ],
    createConfiguration: ["POST /orgs/{org}/code-security/configurations"],
    createConfigurationForEnterprise: [
      "POST /enterprises/{enterprise}/code-security/configurations"
    ],
    deleteConfiguration: [
      "DELETE /orgs/{org}/code-security/configurations/{configuration_id}"
    ],
    deleteConfigurationForEnterprise: [
      "DELETE /enterprises/{enterprise}/code-security/configurations/{configuration_id}"
    ],
    detachConfiguration: [
      "DELETE /orgs/{org}/code-security/configurations/detach"
    ],
    getConfiguration: [
      "GET /orgs/{org}/code-security/configurations/{configuration_id}"
    ],
    getConfigurationForRepository: [
      "GET /repos/{owner}/{repo}/code-security-configuration"
    ],
    getConfigurationsForEnterprise: [
      "GET /enterprises/{enterprise}/code-security/configurations"
    ],
    getConfigurationsForOrg: ["GET /orgs/{org}/code-security/configurations"],
    getDefaultConfigurations: [
      "GET /orgs/{org}/code-security/configurations/defaults"
    ],
    getDefaultConfigurationsForEnterprise: [
      "GET /enterprises/{enterprise}/code-security/configurations/defaults"
    ],
    getRepositoriesForConfiguration: [
      "GET /orgs/{org}/code-security/configurations/{configuration_id}/repositories"
    ],
    getRepositoriesForEnterpriseConfiguration: [
      "GET /enterprises/{enterprise}/code-security/configurations/{configuration_id}/repositories"
    ],
    getSingleConfigurationForEnterprise: [
      "GET /enterprises/{enterprise}/code-security/configurations/{configuration_id}"
    ],
    setConfigurationAsDefault: [
      "PUT /orgs/{org}/code-security/configurations/{configuration_id}/defaults"
    ],
    setConfigurationAsDefaultForEnterprise: [
      "PUT /enterprises/{enterprise}/code-security/configurations/{configuration_id}/defaults"
    ],
    updateConfiguration: [
      "PATCH /orgs/{org}/code-security/configurations/{configuration_id}"
    ],
    updateEnterpriseConfiguration: [
      "PATCH /enterprises/{enterprise}/code-security/configurations/{configuration_id}"
    ]
  },
  codesOfConduct: {
    getAllCodesOfConduct: ["GET /codes_of_conduct"],
    getConductCode: ["GET /codes_of_conduct/{key}"]
  },
  codespaces: {
    addRepositoryForSecretForAuthenticatedUser: [
      "PUT /user/codespaces/secrets/{secret_name}/repositories/{repository_id}"
    ],
    addSelectedRepoToOrgSecret: [
      "PUT /orgs/{org}/codespaces/secrets/{secret_name}/repositories/{repository_id}"
    ],
    checkPermissionsForDevcontainer: [
      "GET /repos/{owner}/{repo}/codespaces/permissions_check"
    ],
    codespaceMachinesForAuthenticatedUser: [
      "GET /user/codespaces/{codespace_name}/machines"
    ],
    createForAuthenticatedUser: ["POST /user/codespaces"],
    createOrUpdateOrgSecret: [
      "PUT /orgs/{org}/codespaces/secrets/{secret_name}"
    ],
    createOrUpdateRepoSecret: [
      "PUT /repos/{owner}/{repo}/codespaces/secrets/{secret_name}"
    ],
    createOrUpdateSecretForAuthenticatedUser: [
      "PUT /user/codespaces/secrets/{secret_name}"
    ],
    createWithPrForAuthenticatedUser: [
      "POST /repos/{owner}/{repo}/pulls/{pull_number}/codespaces"
    ],
    createWithRepoForAuthenticatedUser: [
      "POST /repos/{owner}/{repo}/codespaces"
    ],
    deleteForAuthenticatedUser: ["DELETE /user/codespaces/{codespace_name}"],
    deleteFromOrganization: [
      "DELETE /orgs/{org}/members/{username}/codespaces/{codespace_name}"
    ],
    deleteOrgSecret: ["DELETE /orgs/{org}/codespaces/secrets/{secret_name}"],
    deleteRepoSecret: [
      "DELETE /repos/{owner}/{repo}/codespaces/secrets/{secret_name}"
    ],
    deleteSecretForAuthenticatedUser: [
      "DELETE /user/codespaces/secrets/{secret_name}"
    ],
    exportForAuthenticatedUser: [
      "POST /user/codespaces/{codespace_name}/exports"
    ],
    getCodespacesForUserInOrg: [
      "GET /orgs/{org}/members/{username}/codespaces"
    ],
    getExportDetailsForAuthenticatedUser: [
      "GET /user/codespaces/{codespace_name}/exports/{export_id}"
    ],
    getForAuthenticatedUser: ["GET /user/codespaces/{codespace_name}"],
    getOrgPublicKey: ["GET /orgs/{org}/codespaces/secrets/public-key"],
    getOrgSecret: ["GET /orgs/{org}/codespaces/secrets/{secret_name}"],
    getPublicKeyForAuthenticatedUser: [
      "GET /user/codespaces/secrets/public-key"
    ],
    getRepoPublicKey: [
      "GET /repos/{owner}/{repo}/codespaces/secrets/public-key"
    ],
    getRepoSecret: [
      "GET /repos/{owner}/{repo}/codespaces/secrets/{secret_name}"
    ],
    getSecretForAuthenticatedUser: [
      "GET /user/codespaces/secrets/{secret_name}"
    ],
    listDevcontainersInRepositoryForAuthenticatedUser: [
      "GET /repos/{owner}/{repo}/codespaces/devcontainers"
    ],
    listForAuthenticatedUser: ["GET /user/codespaces"],
    listInOrganization: [
      "GET /orgs/{org}/codespaces",
      {},
      { renamedParameters: { org_id: "org" } }
    ],
    listInRepositoryForAuthenticatedUser: [
      "GET /repos/{owner}/{repo}/codespaces"
    ],
    listOrgSecrets: ["GET /orgs/{org}/codespaces/secrets"],
    listRepoSecrets: ["GET /repos/{owner}/{repo}/codespaces/secrets"],
    listRepositoriesForSecretForAuthenticatedUser: [
      "GET /user/codespaces/secrets/{secret_name}/repositories"
    ],
    listSecretsForAuthenticatedUser: ["GET /user/codespaces/secrets"],
    listSelectedReposForOrgSecret: [
      "GET /orgs/{org}/codespaces/secrets/{secret_name}/repositories"
    ],
    preFlightWithRepoForAuthenticatedUser: [
      "GET /repos/{owner}/{repo}/codespaces/new"
    ],
    publishForAuthenticatedUser: [
      "POST /user/codespaces/{codespace_name}/publish"
    ],
    removeRepositoryForSecretForAuthenticatedUser: [
      "DELETE /user/codespaces/secrets/{secret_name}/repositories/{repository_id}"
    ],
    removeSelectedRepoFromOrgSecret: [
      "DELETE /orgs/{org}/codespaces/secrets/{secret_name}/repositories/{repository_id}"
    ],
    repoMachinesForAuthenticatedUser: [
      "GET /repos/{owner}/{repo}/codespaces/machines"
    ],
    setRepositoriesForSecretForAuthenticatedUser: [
      "PUT /user/codespaces/secrets/{secret_name}/repositories"
    ],
    setSelectedReposForOrgSecret: [
      "PUT /orgs/{org}/codespaces/secrets/{secret_name}/repositories"
    ],
    startForAuthenticatedUser: ["POST /user/codespaces/{codespace_name}/start"],
    stopForAuthenticatedUser: ["POST /user/codespaces/{codespace_name}/stop"],
    stopInOrganization: [
      "POST /orgs/{org}/members/{username}/codespaces/{codespace_name}/stop"
    ],
    updateForAuthenticatedUser: ["PATCH /user/codespaces/{codespace_name}"]
  },
  copilot: {
    addCopilotSeatsForTeams: [
      "POST /orgs/{org}/copilot/billing/selected_teams"
    ],
    addCopilotSeatsForUsers: [
      "POST /orgs/{org}/copilot/billing/selected_users"
    ],
    cancelCopilotSeatAssignmentForTeams: [
      "DELETE /orgs/{org}/copilot/billing/selected_teams"
    ],
    cancelCopilotSeatAssignmentForUsers: [
      "DELETE /orgs/{org}/copilot/billing/selected_users"
    ],
    copilotMetricsForOrganization: ["GET /orgs/{org}/copilot/metrics"],
    copilotMetricsForTeam: ["GET /orgs/{org}/team/{team_slug}/copilot/metrics"],
    getCopilotOrganizationDetails: ["GET /orgs/{org}/copilot/billing"],
    getCopilotSeatDetailsForUser: [
      "GET /orgs/{org}/members/{username}/copilot"
    ],
    listCopilotSeats: ["GET /orgs/{org}/copilot/billing/seats"]
  },
  credentials: { revoke: ["POST /credentials/revoke"] },
  dependabot: {
    addSelectedRepoToOrgSecret: [
      "PUT /orgs/{org}/dependabot/secrets/{secret_name}/repositories/{repository_id}"
    ],
    createOrUpdateOrgSecret: [
      "PUT /orgs/{org}/dependabot/secrets/{secret_name}"
    ],
    createOrUpdateRepoSecret: [
      "PUT /repos/{owner}/{repo}/dependabot/secrets/{secret_name}"
    ],
    deleteOrgSecret: ["DELETE /orgs/{org}/dependabot/secrets/{secret_name}"],
    deleteRepoSecret: [
      "DELETE /repos/{owner}/{repo}/dependabot/secrets/{secret_name}"
    ],
    getAlert: ["GET /repos/{owner}/{repo}/dependabot/alerts/{alert_number}"],
    getOrgPublicKey: ["GET /orgs/{org}/dependabot/secrets/public-key"],
    getOrgSecret: ["GET /orgs/{org}/dependabot/secrets/{secret_name}"],
    getRepoPublicKey: [
      "GET /repos/{owner}/{repo}/dependabot/secrets/public-key"
    ],
    getRepoSecret: [
      "GET /repos/{owner}/{repo}/dependabot/secrets/{secret_name}"
    ],
    listAlertsForEnterprise: [
      "GET /enterprises/{enterprise}/dependabot/alerts"
    ],
    listAlertsForOrg: ["GET /orgs/{org}/dependabot/alerts"],
    listAlertsForRepo: ["GET /repos/{owner}/{repo}/dependabot/alerts"],
    listOrgSecrets: ["GET /orgs/{org}/dependabot/secrets"],
    listRepoSecrets: ["GET /repos/{owner}/{repo}/dependabot/secrets"],
    listSelectedReposForOrgSecret: [
      "GET /orgs/{org}/dependabot/secrets/{secret_name}/repositories"
    ],
    removeSelectedRepoFromOrgSecret: [
      "DELETE /orgs/{org}/dependabot/secrets/{secret_name}/repositories/{repository_id}"
    ],
    repositoryAccessForOrg: [
      "GET /organizations/{org}/dependabot/repository-access"
    ],
    setRepositoryAccessDefaultLevel: [
      "PUT /organizations/{org}/dependabot/repository-access/default-level"
    ],
    setSelectedReposForOrgSecret: [
      "PUT /orgs/{org}/dependabot/secrets/{secret_name}/repositories"
    ],
    updateAlert: [
      "PATCH /repos/{owner}/{repo}/dependabot/alerts/{alert_number}"
    ],
    updateRepositoryAccessForOrg: [
      "PATCH /organizations/{org}/dependabot/repository-access"
    ]
  },
  dependencyGraph: {
    createRepositorySnapshot: [
      "POST /repos/{owner}/{repo}/dependency-graph/snapshots"
    ],
    diffRange: [
      "GET /repos/{owner}/{repo}/dependency-graph/compare/{basehead}"
    ],
    exportSbom: ["GET /repos/{owner}/{repo}/dependency-graph/sbom"]
  },
  emojis: { get: ["GET /emojis"] },
  enterpriseTeamMemberships: {
    add: [
      "PUT /enterprises/{enterprise}/teams/{enterprise-team}/memberships/{username}"
    ],
    bulkAdd: [
      "POST /enterprises/{enterprise}/teams/{enterprise-team}/memberships/add"
    ],
    bulkRemove: [
      "POST /enterprises/{enterprise}/teams/{enterprise-team}/memberships/remove"
    ],
    get: [
      "GET /enterprises/{enterprise}/teams/{enterprise-team}/memberships/{username}"
    ],
    list: ["GET /enterprises/{enterprise}/teams/{enterprise-team}/memberships"],
    remove: [
      "DELETE /enterprises/{enterprise}/teams/{enterprise-team}/memberships/{username}"
    ]
  },
  enterpriseTeamOrganizations: {
    add: [
      "PUT /enterprises/{enterprise}/teams/{enterprise-team}/organizations/{org}"
    ],
    bulkAdd: [
      "POST /enterprises/{enterprise}/teams/{enterprise-team}/organizations/add"
    ],
    bulkRemove: [
      "POST /enterprises/{enterprise}/teams/{enterprise-team}/organizations/remove"
    ],
    delete: [
      "DELETE /enterprises/{enterprise}/teams/{enterprise-team}/organizations/{org}"
    ],
    getAssignment: [
      "GET /enterprises/{enterprise}/teams/{enterprise-team}/organizations/{org}"
    ],
    getAssignments: [
      "GET /enterprises/{enterprise}/teams/{enterprise-team}/organizations"
    ]
  },
  enterpriseTeams: {
    create: ["POST /enterprises/{enterprise}/teams"],
    delete: ["DELETE /enterprises/{enterprise}/teams/{team_slug}"],
    get: ["GET /enterprises/{enterprise}/teams/{team_slug}"],
    list: ["GET /enterprises/{enterprise}/teams"],
    update: ["PATCH /enterprises/{enterprise}/teams/{team_slug}"]
  },
  gists: {
    checkIsStarred: ["GET /gists/{gist_id}/star"],
    create: ["POST /gists"],
    createComment: ["POST /gists/{gist_id}/comments"],
    delete: ["DELETE /gists/{gist_id}"],
    deleteComment: ["DELETE /gists/{gist_id}/comments/{comment_id}"],
    fork: ["POST /gists/{gist_id}/forks"],
    get: ["GET /gists/{gist_id}"],
    getComment: ["GET /gists/{gist_id}/comments/{comment_id}"],
    getRevision: ["GET /gists/{gist_id}/{sha}"],
    list: ["GET /gists"],
    listComments: ["GET /gists/{gist_id}/comments"],
    listCommits: ["GET /gists/{gist_id}/commits"],
    listForUser: ["GET /users/{username}/gists"],
    listForks: ["GET /gists/{gist_id}/forks"],
    listPublic: ["GET /gists/public"],
    listStarred: ["GET /gists/starred"],
    star: ["PUT /gists/{gist_id}/star"],
    unstar: ["DELETE /gists/{gist_id}/star"],
    update: ["PATCH /gists/{gist_id}"],
    updateComment: ["PATCH /gists/{gist_id}/comments/{comment_id}"]
  },
  git: {
    createBlob: ["POST /repos/{owner}/{repo}/git/blobs"],
    createCommit: ["POST /repos/{owner}/{repo}/git/commits"],
    createRef: ["POST /repos/{owner}/{repo}/git/refs"],
    createTag: ["POST /repos/{owner}/{repo}/git/tags"],
    createTree: ["POST /repos/{owner}/{repo}/git/trees"],
    deleteRef: ["DELETE /repos/{owner}/{repo}/git/refs/{ref}"],
    getBlob: ["GET /repos/{owner}/{repo}/git/blobs/{file_sha}"],
    getCommit: ["GET /repos/{owner}/{repo}/git/commits/{commit_sha}"],
    getRef: ["GET /repos/{owner}/{repo}/git/ref/{ref}"],
    getTag: ["GET /repos/{owner}/{repo}/git/tags/{tag_sha}"],
    getTree: ["GET /repos/{owner}/{repo}/git/trees/{tree_sha}"],
    listMatchingRefs: ["GET /repos/{owner}/{repo}/git/matching-refs/{ref}"],
    updateRef: ["PATCH /repos/{owner}/{repo}/git/refs/{ref}"]
  },
  gitignore: {
    getAllTemplates: ["GET /gitignore/templates"],
    getTemplate: ["GET /gitignore/templates/{name}"]
  },
  hostedCompute: {
    createNetworkConfigurationForOrg: [
      "POST /orgs/{org}/settings/network-configurations"
    ],
    deleteNetworkConfigurationFromOrg: [
      "DELETE /orgs/{org}/settings/network-configurations/{network_configuration_id}"
    ],
    getNetworkConfigurationForOrg: [
      "GET /orgs/{org}/settings/network-configurations/{network_configuration_id}"
    ],
    getNetworkSettingsForOrg: [
      "GET /orgs/{org}/settings/network-settings/{network_settings_id}"
    ],
    listNetworkConfigurationsForOrg: [
      "GET /orgs/{org}/settings/network-configurations"
    ],
    updateNetworkConfigurationForOrg: [
      "PATCH /orgs/{org}/settings/network-configurations/{network_configuration_id}"
    ]
  },
  interactions: {
    getRestrictionsForAuthenticatedUser: ["GET /user/interaction-limits"],
    getRestrictionsForOrg: ["GET /orgs/{org}/interaction-limits"],
    getRestrictionsForRepo: ["GET /repos/{owner}/{repo}/interaction-limits"],
    getRestrictionsForYourPublicRepos: [
      "GET /user/interaction-limits",
      {},
      { renamed: ["interactions", "getRestrictionsForAuthenticatedUser"] }
    ],
    removeRestrictionsForAuthenticatedUser: ["DELETE /user/interaction-limits"],
    removeRestrictionsForOrg: ["DELETE /orgs/{org}/interaction-limits"],
    removeRestrictionsForRepo: [
      "DELETE /repos/{owner}/{repo}/interaction-limits"
    ],
    removeRestrictionsForYourPublicRepos: [
      "DELETE /user/interaction-limits",
      {},
      { renamed: ["interactions", "removeRestrictionsForAuthenticatedUser"] }
    ],
    setRestrictionsForAuthenticatedUser: ["PUT /user/interaction-limits"],
    setRestrictionsForOrg: ["PUT /orgs/{org}/interaction-limits"],
    setRestrictionsForRepo: ["PUT /repos/{owner}/{repo}/interaction-limits"],
    setRestrictionsForYourPublicRepos: [
      "PUT /user/interaction-limits",
      {},
      { renamed: ["interactions", "setRestrictionsForAuthenticatedUser"] }
    ]
  },
  issues: {
    addAssignees: [
      "POST /repos/{owner}/{repo}/issues/{issue_number}/assignees"
    ],
    addBlockedByDependency: [
      "POST /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by"
    ],
    addLabels: ["POST /repos/{owner}/{repo}/issues/{issue_number}/labels"],
    addSubIssue: [
      "POST /repos/{owner}/{repo}/issues/{issue_number}/sub_issues"
    ],
    checkUserCanBeAssigned: ["GET /repos/{owner}/{repo}/assignees/{assignee}"],
    checkUserCanBeAssignedToIssue: [
      "GET /repos/{owner}/{repo}/issues/{issue_number}/assignees/{assignee}"
    ],
    create: ["POST /repos/{owner}/{repo}/issues"],
    createComment: [
      "POST /repos/{owner}/{repo}/issues/{issue_number}/comments"
    ],
    createLabel: ["POST /repos/{owner}/{repo}/labels"],
    createMilestone: ["POST /repos/{owner}/{repo}/milestones"],
    deleteComment: [
      "DELETE /repos/{owner}/{repo}/issues/comments/{comment_id}"
    ],
    deleteLabel: ["DELETE /repos/{owner}/{repo}/labels/{name}"],
    deleteMilestone: [
      "DELETE /repos/{owner}/{repo}/milestones/{milestone_number}"
    ],
    get: ["GET /repos/{owner}/{repo}/issues/{issue_number}"],
    getComment: ["GET /repos/{owner}/{repo}/issues/comments/{comment_id}"],
    getEvent: ["GET /repos/{owner}/{repo}/issues/events/{event_id}"],
    getLabel: ["GET /repos/{owner}/{repo}/labels/{name}"],
    getMilestone: ["GET /repos/{owner}/{repo}/milestones/{milestone_number}"],
    getParent: ["GET /repos/{owner}/{repo}/issues/{issue_number}/parent"],
    list: ["GET /issues"],
    listAssignees: ["GET /repos/{owner}/{repo}/assignees"],
    listComments: ["GET /repos/{owner}/{repo}/issues/{issue_number}/comments"],
    listCommentsForRepo: ["GET /repos/{owner}/{repo}/issues/comments"],
    listDependenciesBlockedBy: [
      "GET /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by"
    ],
    listDependenciesBlocking: [
      "GET /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocking"
    ],
    listEvents: ["GET /repos/{owner}/{repo}/issues/{issue_number}/events"],
    listEventsForRepo: ["GET /repos/{owner}/{repo}/issues/events"],
    listEventsForTimeline: [
      "GET /repos/{owner}/{repo}/issues/{issue_number}/timeline"
    ],
    listForAuthenticatedUser: ["GET /user/issues"],
    listForOrg: ["GET /orgs/{org}/issues"],
    listForRepo: ["GET /repos/{owner}/{repo}/issues"],
    listLabelsForMilestone: [
      "GET /repos/{owner}/{repo}/milestones/{milestone_number}/labels"
    ],
    listLabelsForRepo: ["GET /repos/{owner}/{repo}/labels"],
    listLabelsOnIssue: [
      "GET /repos/{owner}/{repo}/issues/{issue_number}/labels"
    ],
    listMilestones: ["GET /repos/{owner}/{repo}/milestones"],
    listSubIssues: [
      "GET /repos/{owner}/{repo}/issues/{issue_number}/sub_issues"
    ],
    lock: ["PUT /repos/{owner}/{repo}/issues/{issue_number}/lock"],
    removeAllLabels: [
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/labels"
    ],
    removeAssignees: [
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/assignees"
    ],
    removeDependencyBlockedBy: [
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by/{issue_id}"
    ],
    removeLabel: [
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/labels/{name}"
    ],
    removeSubIssue: [
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/sub_issue"
    ],
    reprioritizeSubIssue: [
      "PATCH /repos/{owner}/{repo}/issues/{issue_number}/sub_issues/priority"
    ],
    setLabels: ["PUT /repos/{owner}/{repo}/issues/{issue_number}/labels"],
    unlock: ["DELETE /repos/{owner}/{repo}/issues/{issue_number}/lock"],
    update: ["PATCH /repos/{owner}/{repo}/issues/{issue_number}"],
    updateComment: ["PATCH /repos/{owner}/{repo}/issues/comments/{comment_id}"],
    updateLabel: ["PATCH /repos/{owner}/{repo}/labels/{name}"],
    updateMilestone: [
      "PATCH /repos/{owner}/{repo}/milestones/{milestone_number}"
    ]
  },
  licenses: {
    get: ["GET /licenses/{license}"],
    getAllCommonlyUsed: ["GET /licenses"],
    getForRepo: ["GET /repos/{owner}/{repo}/license"]
  },
  markdown: {
    render: ["POST /markdown"],
    renderRaw: [
      "POST /markdown/raw",
      { headers: { "content-type": "text/plain; charset=utf-8" } }
    ]
  },
  meta: {
    get: ["GET /meta"],
    getAllVersions: ["GET /versions"],
    getOctocat: ["GET /octocat"],
    getZen: ["GET /zen"],
    root: ["GET /"]
  },
  migrations: {
    deleteArchiveForAuthenticatedUser: [
      "DELETE /user/migrations/{migration_id}/archive"
    ],
    deleteArchiveForOrg: [
      "DELETE /orgs/{org}/migrations/{migration_id}/archive"
    ],
    downloadArchiveForOrg: [
      "GET /orgs/{org}/migrations/{migration_id}/archive"
    ],
    getArchiveForAuthenticatedUser: [
      "GET /user/migrations/{migration_id}/archive"
    ],
    getStatusForAuthenticatedUser: ["GET /user/migrations/{migration_id}"],
    getStatusForOrg: ["GET /orgs/{org}/migrations/{migration_id}"],
    listForAuthenticatedUser: ["GET /user/migrations"],
    listForOrg: ["GET /orgs/{org}/migrations"],
    listReposForAuthenticatedUser: [
      "GET /user/migrations/{migration_id}/repositories"
    ],
    listReposForOrg: ["GET /orgs/{org}/migrations/{migration_id}/repositories"],
    listReposForUser: [
      "GET /user/migrations/{migration_id}/repositories",
      {},
      { renamed: ["migrations", "listReposForAuthenticatedUser"] }
    ],
    startForAuthenticatedUser: ["POST /user/migrations"],
    startForOrg: ["POST /orgs/{org}/migrations"],
    unlockRepoForAuthenticatedUser: [
      "DELETE /user/migrations/{migration_id}/repos/{repo_name}/lock"
    ],
    unlockRepoForOrg: [
      "DELETE /orgs/{org}/migrations/{migration_id}/repos/{repo_name}/lock"
    ]
  },
  oidc: {
    getOidcCustomSubTemplateForOrg: [
      "GET /orgs/{org}/actions/oidc/customization/sub"
    ],
    updateOidcCustomSubTemplateForOrg: [
      "PUT /orgs/{org}/actions/oidc/customization/sub"
    ]
  },
  orgs: {
    addSecurityManagerTeam: [
      "PUT /orgs/{org}/security-managers/teams/{team_slug}",
      {},
      {
        deprecated: "octokit.rest.orgs.addSecurityManagerTeam() is deprecated, see https://docs.github.com/rest/orgs/security-managers#add-a-security-manager-team"
      }
    ],
    assignTeamToOrgRole: [
      "PUT /orgs/{org}/organization-roles/teams/{team_slug}/{role_id}"
    ],
    assignUserToOrgRole: [
      "PUT /orgs/{org}/organization-roles/users/{username}/{role_id}"
    ],
    blockUser: ["PUT /orgs/{org}/blocks/{username}"],
    cancelInvitation: ["DELETE /orgs/{org}/invitations/{invitation_id}"],
    checkBlockedUser: ["GET /orgs/{org}/blocks/{username}"],
    checkMembershipForUser: ["GET /orgs/{org}/members/{username}"],
    checkPublicMembershipForUser: ["GET /orgs/{org}/public_members/{username}"],
    convertMemberToOutsideCollaborator: [
      "PUT /orgs/{org}/outside_collaborators/{username}"
    ],
    createArtifactStorageRecord: [
      "POST /orgs/{org}/artifacts/metadata/storage-record"
    ],
    createInvitation: ["POST /orgs/{org}/invitations"],
    createIssueType: ["POST /orgs/{org}/issue-types"],
    createWebhook: ["POST /orgs/{org}/hooks"],
    customPropertiesForOrgsCreateOrUpdateOrganizationValues: [
      "PATCH /organizations/{org}/org-properties/values"
    ],
    customPropertiesForOrgsGetOrganizationValues: [
      "GET /organizations/{org}/org-properties/values"
    ],
    customPropertiesForReposCreateOrUpdateOrganizationDefinition: [
      "PUT /orgs/{org}/properties/schema/{custom_property_name}"
    ],
    customPropertiesForReposCreateOrUpdateOrganizationDefinitions: [
      "PATCH /orgs/{org}/properties/schema"
    ],
    customPropertiesForReposCreateOrUpdateOrganizationValues: [
      "PATCH /orgs/{org}/properties/values"
    ],
    customPropertiesForReposDeleteOrganizationDefinition: [
      "DELETE /orgs/{org}/properties/schema/{custom_property_name}"
    ],
    customPropertiesForReposGetOrganizationDefinition: [
      "GET /orgs/{org}/properties/schema/{custom_property_name}"
    ],
    customPropertiesForReposGetOrganizationDefinitions: [
      "GET /orgs/{org}/properties/schema"
    ],
    customPropertiesForReposGetOrganizationValues: [
      "GET /orgs/{org}/properties/values"
    ],
    delete: ["DELETE /orgs/{org}"],
    deleteAttestationsBulk: ["POST /orgs/{org}/attestations/delete-request"],
    deleteAttestationsById: [
      "DELETE /orgs/{org}/attestations/{attestation_id}"
    ],
    deleteAttestationsBySubjectDigest: [
      "DELETE /orgs/{org}/attestations/digest/{subject_digest}"
    ],
    deleteIssueType: ["DELETE /orgs/{org}/issue-types/{issue_type_id}"],
    deleteWebhook: ["DELETE /orgs/{org}/hooks/{hook_id}"],
    disableSelectedRepositoryImmutableReleasesOrganization: [
      "DELETE /orgs/{org}/settings/immutable-releases/repositories/{repository_id}"
    ],
    enableSelectedRepositoryImmutableReleasesOrganization: [
      "PUT /orgs/{org}/settings/immutable-releases/repositories/{repository_id}"
    ],
    get: ["GET /orgs/{org}"],
    getImmutableReleasesSettings: [
      "GET /orgs/{org}/settings/immutable-releases"
    ],
    getImmutableReleasesSettingsRepositories: [
      "GET /orgs/{org}/settings/immutable-releases/repositories"
    ],
    getMembershipForAuthenticatedUser: ["GET /user/memberships/orgs/{org}"],
    getMembershipForUser: ["GET /orgs/{org}/memberships/{username}"],
    getOrgRole: ["GET /orgs/{org}/organization-roles/{role_id}"],
    getOrgRulesetHistory: ["GET /orgs/{org}/rulesets/{ruleset_id}/history"],
    getOrgRulesetVersion: [
      "GET /orgs/{org}/rulesets/{ruleset_id}/history/{version_id}"
    ],
    getWebhook: ["GET /orgs/{org}/hooks/{hook_id}"],
    getWebhookConfigForOrg: ["GET /orgs/{org}/hooks/{hook_id}/config"],
    getWebhookDelivery: [
      "GET /orgs/{org}/hooks/{hook_id}/deliveries/{delivery_id}"
    ],
    list: ["GET /organizations"],
    listAppInstallations: ["GET /orgs/{org}/installations"],
    listArtifactStorageRecords: [
      "GET /orgs/{org}/artifacts/{subject_digest}/metadata/storage-records"
    ],
    listAttestationRepositories: ["GET /orgs/{org}/attestations/repositories"],
    listAttestations: ["GET /orgs/{org}/attestations/{subject_digest}"],
    listAttestationsBulk: [
      "POST /orgs/{org}/attestations/bulk-list{?per_page,before,after}"
    ],
    listBlockedUsers: ["GET /orgs/{org}/blocks"],
    listFailedInvitations: ["GET /orgs/{org}/failed_invitations"],
    listForAuthenticatedUser: ["GET /user/orgs"],
    listForUser: ["GET /users/{username}/orgs"],
    listInvitationTeams: ["GET /orgs/{org}/invitations/{invitation_id}/teams"],
    listIssueTypes: ["GET /orgs/{org}/issue-types"],
    listMembers: ["GET /orgs/{org}/members"],
    listMembershipsForAuthenticatedUser: ["GET /user/memberships/orgs"],
    listOrgRoleTeams: ["GET /orgs/{org}/organization-roles/{role_id}/teams"],
    listOrgRoleUsers: ["GET /orgs/{org}/organization-roles/{role_id}/users"],
    listOrgRoles: ["GET /orgs/{org}/organization-roles"],
    listOrganizationFineGrainedPermissions: [
      "GET /orgs/{org}/organization-fine-grained-permissions"
    ],
    listOutsideCollaborators: ["GET /orgs/{org}/outside_collaborators"],
    listPatGrantRepositories: [
      "GET /orgs/{org}/personal-access-tokens/{pat_id}/repositories"
    ],
    listPatGrantRequestRepositories: [
      "GET /orgs/{org}/personal-access-token-requests/{pat_request_id}/repositories"
    ],
    listPatGrantRequests: ["GET /orgs/{org}/personal-access-token-requests"],
    listPatGrants: ["GET /orgs/{org}/personal-access-tokens"],
    listPendingInvitations: ["GET /orgs/{org}/invitations"],
    listPublicMembers: ["GET /orgs/{org}/public_members"],
    listSecurityManagerTeams: [
      "GET /orgs/{org}/security-managers",
      {},
      {
        deprecated: "octokit.rest.orgs.listSecurityManagerTeams() is deprecated, see https://docs.github.com/rest/orgs/security-managers#list-security-manager-teams"
      }
    ],
    listWebhookDeliveries: ["GET /orgs/{org}/hooks/{hook_id}/deliveries"],
    listWebhooks: ["GET /orgs/{org}/hooks"],
    pingWebhook: ["POST /orgs/{org}/hooks/{hook_id}/pings"],
    redeliverWebhookDelivery: [
      "POST /orgs/{org}/hooks/{hook_id}/deliveries/{delivery_id}/attempts"
    ],
    removeMember: ["DELETE /orgs/{org}/members/{username}"],
    removeMembershipForUser: ["DELETE /orgs/{org}/memberships/{username}"],
    removeOutsideCollaborator: [
      "DELETE /orgs/{org}/outside_collaborators/{username}"
    ],
    removePublicMembershipForAuthenticatedUser: [
      "DELETE /orgs/{org}/public_members/{username}"
    ],
    removeSecurityManagerTeam: [
      "DELETE /orgs/{org}/security-managers/teams/{team_slug}",
      {},
      {
        deprecated: "octokit.rest.orgs.removeSecurityManagerTeam() is deprecated, see https://docs.github.com/rest/orgs/security-managers#remove-a-security-manager-team"
      }
    ],
    reviewPatGrantRequest: [
      "POST /orgs/{org}/personal-access-token-requests/{pat_request_id}"
    ],
    reviewPatGrantRequestsInBulk: [
      "POST /orgs/{org}/personal-access-token-requests"
    ],
    revokeAllOrgRolesTeam: [
      "DELETE /orgs/{org}/organization-roles/teams/{team_slug}"
    ],
    revokeAllOrgRolesUser: [
      "DELETE /orgs/{org}/organization-roles/users/{username}"
    ],
    revokeOrgRoleTeam: [
      "DELETE /orgs/{org}/organization-roles/teams/{team_slug}/{role_id}"
    ],
    revokeOrgRoleUser: [
      "DELETE /orgs/{org}/organization-roles/users/{username}/{role_id}"
    ],
    setImmutableReleasesSettings: [
      "PUT /orgs/{org}/settings/immutable-releases"
    ],
    setImmutableReleasesSettingsRepositories: [
      "PUT /orgs/{org}/settings/immutable-releases/repositories"
    ],
    setMembershipForUser: ["PUT /orgs/{org}/memberships/{username}"],
    setPublicMembershipForAuthenticatedUser: [
      "PUT /orgs/{org}/public_members/{username}"
    ],
    unblockUser: ["DELETE /orgs/{org}/blocks/{username}"],
    update: ["PATCH /orgs/{org}"],
    updateIssueType: ["PUT /orgs/{org}/issue-types/{issue_type_id}"],
    updateMembershipForAuthenticatedUser: [
      "PATCH /user/memberships/orgs/{org}"
    ],
    updatePatAccess: ["POST /orgs/{org}/personal-access-tokens/{pat_id}"],
    updatePatAccesses: ["POST /orgs/{org}/personal-access-tokens"],
    updateWebhook: ["PATCH /orgs/{org}/hooks/{hook_id}"],
    updateWebhookConfigForOrg: ["PATCH /orgs/{org}/hooks/{hook_id}/config"]
  },
  packages: {
    deletePackageForAuthenticatedUser: [
      "DELETE /user/packages/{package_type}/{package_name}"
    ],
    deletePackageForOrg: [
      "DELETE /orgs/{org}/packages/{package_type}/{package_name}"
    ],
    deletePackageForUser: [
      "DELETE /users/{username}/packages/{package_type}/{package_name}"
    ],
    deletePackageVersionForAuthenticatedUser: [
      "DELETE /user/packages/{package_type}/{package_name}/versions/{package_version_id}"
    ],
    deletePackageVersionForOrg: [
      "DELETE /orgs/{org}/packages/{package_type}/{package_name}/versions/{package_version_id}"
    ],
    deletePackageVersionForUser: [
      "DELETE /users/{username}/packages/{package_type}/{package_name}/versions/{package_version_id}"
    ],
    getAllPackageVersionsForAPackageOwnedByAnOrg: [
      "GET /orgs/{org}/packages/{package_type}/{package_name}/versions",
      {},
      { renamed: ["packages", "getAllPackageVersionsForPackageOwnedByOrg"] }
    ],
    getAllPackageVersionsForAPackageOwnedByTheAuthenticatedUser: [
      "GET /user/packages/{package_type}/{package_name}/versions",
      {},
      {
        renamed: [
          "packages",
          "getAllPackageVersionsForPackageOwnedByAuthenticatedUser"
        ]
      }
    ],
    getAllPackageVersionsForPackageOwnedByAuthenticatedUser: [
      "GET /user/packages/{package_type}/{package_name}/versions"
    ],
    getAllPackageVersionsForPackageOwnedByOrg: [
      "GET /orgs/{org}/packages/{package_type}/{package_name}/versions"
    ],
    getAllPackageVersionsForPackageOwnedByUser: [
      "GET /users/{username}/packages/{package_type}/{package_name}/versions"
    ],
    getPackageForAuthenticatedUser: [
      "GET /user/packages/{package_type}/{package_name}"
    ],
    getPackageForOrganization: [
      "GET /orgs/{org}/packages/{package_type}/{package_name}"
    ],
    getPackageForUser: [
      "GET /users/{username}/packages/{package_type}/{package_name}"
    ],
    getPackageVersionForAuthenticatedUser: [
      "GET /user/packages/{package_type}/{package_name}/versions/{package_version_id}"
    ],
    getPackageVersionForOrganization: [
      "GET /orgs/{org}/packages/{package_type}/{package_name}/versions/{package_version_id}"
    ],
    getPackageVersionForUser: [
      "GET /users/{username}/packages/{package_type}/{package_name}/versions/{package_version_id}"
    ],
    listDockerMigrationConflictingPackagesForAuthenticatedUser: [
      "GET /user/docker/conflicts"
    ],
    listDockerMigrationConflictingPackagesForOrganization: [
      "GET /orgs/{org}/docker/conflicts"
    ],
    listDockerMigrationConflictingPackagesForUser: [
      "GET /users/{username}/docker/conflicts"
    ],
    listPackagesForAuthenticatedUser: ["GET /user/packages"],
    listPackagesForOrganization: ["GET /orgs/{org}/packages"],
    listPackagesForUser: ["GET /users/{username}/packages"],
    restorePackageForAuthenticatedUser: [
      "POST /user/packages/{package_type}/{package_name}/restore{?token}"
    ],
    restorePackageForOrg: [
      "POST /orgs/{org}/packages/{package_type}/{package_name}/restore{?token}"
    ],
    restorePackageForUser: [
      "POST /users/{username}/packages/{package_type}/{package_name}/restore{?token}"
    ],
    restorePackageVersionForAuthenticatedUser: [
      "POST /user/packages/{package_type}/{package_name}/versions/{package_version_id}/restore"
    ],
    restorePackageVersionForOrg: [
      "POST /orgs/{org}/packages/{package_type}/{package_name}/versions/{package_version_id}/restore"
    ],
    restorePackageVersionForUser: [
      "POST /users/{username}/packages/{package_type}/{package_name}/versions/{package_version_id}/restore"
    ]
  },
  privateRegistries: {
    createOrgPrivateRegistry: ["POST /orgs/{org}/private-registries"],
    deleteOrgPrivateRegistry: [
      "DELETE /orgs/{org}/private-registries/{secret_name}"
    ],
    getOrgPrivateRegistry: ["GET /orgs/{org}/private-registries/{secret_name}"],
    getOrgPublicKey: ["GET /orgs/{org}/private-registries/public-key"],
    listOrgPrivateRegistries: ["GET /orgs/{org}/private-registries"],
    updateOrgPrivateRegistry: [
      "PATCH /orgs/{org}/private-registries/{secret_name}"
    ]
  },
  projects: {
    addItemForOrg: ["POST /orgs/{org}/projectsV2/{project_number}/items"],
    addItemForUser: [
      "POST /users/{username}/projectsV2/{project_number}/items"
    ],
    deleteItemForOrg: [
      "DELETE /orgs/{org}/projectsV2/{project_number}/items/{item_id}"
    ],
    deleteItemForUser: [
      "DELETE /users/{username}/projectsV2/{project_number}/items/{item_id}"
    ],
    getFieldForOrg: [
      "GET /orgs/{org}/projectsV2/{project_number}/fields/{field_id}"
    ],
    getFieldForUser: [
      "GET /users/{username}/projectsV2/{project_number}/fields/{field_id}"
    ],
    getForOrg: ["GET /orgs/{org}/projectsV2/{project_number}"],
    getForUser: ["GET /users/{username}/projectsV2/{project_number}"],
    getOrgItem: ["GET /orgs/{org}/projectsV2/{project_number}/items/{item_id}"],
    getUserItem: [
      "GET /users/{username}/projectsV2/{project_number}/items/{item_id}"
    ],
    listFieldsForOrg: ["GET /orgs/{org}/projectsV2/{project_number}/fields"],
    listFieldsForUser: [
      "GET /users/{username}/projectsV2/{project_number}/fields"
    ],
    listForOrg: ["GET /orgs/{org}/projectsV2"],
    listForUser: ["GET /users/{username}/projectsV2"],
    listItemsForOrg: ["GET /orgs/{org}/projectsV2/{project_number}/items"],
    listItemsForUser: [
      "GET /users/{username}/projectsV2/{project_number}/items"
    ],
    updateItemForOrg: [
      "PATCH /orgs/{org}/projectsV2/{project_number}/items/{item_id}"
    ],
    updateItemForUser: [
      "PATCH /users/{username}/projectsV2/{project_number}/items/{item_id}"
    ]
  },
  pulls: {
    checkIfMerged: ["GET /repos/{owner}/{repo}/pulls/{pull_number}/merge"],
    create: ["POST /repos/{owner}/{repo}/pulls"],
    createReplyForReviewComment: [
      "POST /repos/{owner}/{repo}/pulls/{pull_number}/comments/{comment_id}/replies"
    ],
    createReview: ["POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews"],
    createReviewComment: [
      "POST /repos/{owner}/{repo}/pulls/{pull_number}/comments"
    ],
    deletePendingReview: [
      "DELETE /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}"
    ],
    deleteReviewComment: [
      "DELETE /repos/{owner}/{repo}/pulls/comments/{comment_id}"
    ],
    dismissReview: [
      "PUT /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}/dismissals"
    ],
    get: ["GET /repos/{owner}/{repo}/pulls/{pull_number}"],
    getReview: [
      "GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}"
    ],
    getReviewComment: ["GET /repos/{owner}/{repo}/pulls/comments/{comment_id}"],
    list: ["GET /repos/{owner}/{repo}/pulls"],
    listCommentsForReview: [
      "GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}/comments"
    ],
    listCommits: ["GET /repos/{owner}/{repo}/pulls/{pull_number}/commits"],
    listFiles: ["GET /repos/{owner}/{repo}/pulls/{pull_number}/files"],
    listRequestedReviewers: [
      "GET /repos/{owner}/{repo}/pulls/{pull_number}/requested_reviewers"
    ],
    listReviewComments: [
      "GET /repos/{owner}/{repo}/pulls/{pull_number}/comments"
    ],
    listReviewCommentsForRepo: ["GET /repos/{owner}/{repo}/pulls/comments"],
    listReviews: ["GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews"],
    merge: ["PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge"],
    removeRequestedReviewers: [
      "DELETE /repos/{owner}/{repo}/pulls/{pull_number}/requested_reviewers"
    ],
    requestReviewers: [
      "POST /repos/{owner}/{repo}/pulls/{pull_number}/requested_reviewers"
    ],
    submitReview: [
      "POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}/events"
    ],
    update: ["PATCH /repos/{owner}/{repo}/pulls/{pull_number}"],
    updateBranch: [
      "PUT /repos/{owner}/{repo}/pulls/{pull_number}/update-branch"
    ],
    updateReview: [
      "PUT /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}"
    ],
    updateReviewComment: [
      "PATCH /repos/{owner}/{repo}/pulls/comments/{comment_id}"
    ]
  },
  rateLimit: { get: ["GET /rate_limit"] },
  reactions: {
    createForCommitComment: [
      "POST /repos/{owner}/{repo}/comments/{comment_id}/reactions"
    ],
    createForIssue: [
      "POST /repos/{owner}/{repo}/issues/{issue_number}/reactions"
    ],
    createForIssueComment: [
      "POST /repos/{owner}/{repo}/issues/comments/{comment_id}/reactions"
    ],
    createForPullRequestReviewComment: [
      "POST /repos/{owner}/{repo}/pulls/comments/{comment_id}/reactions"
    ],
    createForRelease: [
      "POST /repos/{owner}/{repo}/releases/{release_id}/reactions"
    ],
    createForTeamDiscussionCommentInOrg: [
      "POST /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments/{comment_number}/reactions"
    ],
    createForTeamDiscussionInOrg: [
      "POST /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/reactions"
    ],
    deleteForCommitComment: [
      "DELETE /repos/{owner}/{repo}/comments/{comment_id}/reactions/{reaction_id}"
    ],
    deleteForIssue: [
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/reactions/{reaction_id}"
    ],
    deleteForIssueComment: [
      "DELETE /repos/{owner}/{repo}/issues/comments/{comment_id}/reactions/{reaction_id}"
    ],
    deleteForPullRequestComment: [
      "DELETE /repos/{owner}/{repo}/pulls/comments/{comment_id}/reactions/{reaction_id}"
    ],
    deleteForRelease: [
      "DELETE /repos/{owner}/{repo}/releases/{release_id}/reactions/{reaction_id}"
    ],
    deleteForTeamDiscussion: [
      "DELETE /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/reactions/{reaction_id}"
    ],
    deleteForTeamDiscussionComment: [
      "DELETE /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments/{comment_number}/reactions/{reaction_id}"
    ],
    listForCommitComment: [
      "GET /repos/{owner}/{repo}/comments/{comment_id}/reactions"
    ],
    listForIssue: ["GET /repos/{owner}/{repo}/issues/{issue_number}/reactions"],
    listForIssueComment: [
      "GET /repos/{owner}/{repo}/issues/comments/{comment_id}/reactions"
    ],
    listForPullRequestReviewComment: [
      "GET /repos/{owner}/{repo}/pulls/comments/{comment_id}/reactions"
    ],
    listForRelease: [
      "GET /repos/{owner}/{repo}/releases/{release_id}/reactions"
    ],
    listForTeamDiscussionCommentInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments/{comment_number}/reactions"
    ],
    listForTeamDiscussionInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/reactions"
    ]
  },
  repos: {
    acceptInvitation: [
      "PATCH /user/repository_invitations/{invitation_id}",
      {},
      { renamed: ["repos", "acceptInvitationForAuthenticatedUser"] }
    ],
    acceptInvitationForAuthenticatedUser: [
      "PATCH /user/repository_invitations/{invitation_id}"
    ],
    addAppAccessRestrictions: [
      "POST /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/apps",
      {},
      { mapToData: "apps" }
    ],
    addCollaborator: ["PUT /repos/{owner}/{repo}/collaborators/{username}"],
    addStatusCheckContexts: [
      "POST /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks/contexts",
      {},
      { mapToData: "contexts" }
    ],
    addTeamAccessRestrictions: [
      "POST /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/teams",
      {},
      { mapToData: "teams" }
    ],
    addUserAccessRestrictions: [
      "POST /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/users",
      {},
      { mapToData: "users" }
    ],
    cancelPagesDeployment: [
      "POST /repos/{owner}/{repo}/pages/deployments/{pages_deployment_id}/cancel"
    ],
    checkAutomatedSecurityFixes: [
      "GET /repos/{owner}/{repo}/automated-security-fixes"
    ],
    checkCollaborator: ["GET /repos/{owner}/{repo}/collaborators/{username}"],
    checkImmutableReleases: ["GET /repos/{owner}/{repo}/immutable-releases"],
    checkPrivateVulnerabilityReporting: [
      "GET /repos/{owner}/{repo}/private-vulnerability-reporting"
    ],
    checkVulnerabilityAlerts: [
      "GET /repos/{owner}/{repo}/vulnerability-alerts"
    ],
    codeownersErrors: ["GET /repos/{owner}/{repo}/codeowners/errors"],
    compareCommits: ["GET /repos/{owner}/{repo}/compare/{base}...{head}"],
    compareCommitsWithBasehead: [
      "GET /repos/{owner}/{repo}/compare/{basehead}"
    ],
    createAttestation: ["POST /repos/{owner}/{repo}/attestations"],
    createAutolink: ["POST /repos/{owner}/{repo}/autolinks"],
    createCommitComment: [
      "POST /repos/{owner}/{repo}/commits/{commit_sha}/comments"
    ],
    createCommitSignatureProtection: [
      "POST /repos/{owner}/{repo}/branches/{branch}/protection/required_signatures"
    ],
    createCommitStatus: ["POST /repos/{owner}/{repo}/statuses/{sha}"],
    createDeployKey: ["POST /repos/{owner}/{repo}/keys"],
    createDeployment: ["POST /repos/{owner}/{repo}/deployments"],
    createDeploymentBranchPolicy: [
      "POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies"
    ],
    createDeploymentProtectionRule: [
      "POST /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules"
    ],
    createDeploymentStatus: [
      "POST /repos/{owner}/{repo}/deployments/{deployment_id}/statuses"
    ],
    createDispatchEvent: ["POST /repos/{owner}/{repo}/dispatches"],
    createForAuthenticatedUser: ["POST /user/repos"],
    createFork: ["POST /repos/{owner}/{repo}/forks"],
    createInOrg: ["POST /orgs/{org}/repos"],
    createOrUpdateEnvironment: [
      "PUT /repos/{owner}/{repo}/environments/{environment_name}"
    ],
    createOrUpdateFileContents: ["PUT /repos/{owner}/{repo}/contents/{path}"],
    createOrgRuleset: ["POST /orgs/{org}/rulesets"],
    createPagesDeployment: ["POST /repos/{owner}/{repo}/pages/deployments"],
    createPagesSite: ["POST /repos/{owner}/{repo}/pages"],
    createRelease: ["POST /repos/{owner}/{repo}/releases"],
    createRepoRuleset: ["POST /repos/{owner}/{repo}/rulesets"],
    createUsingTemplate: [
      "POST /repos/{template_owner}/{template_repo}/generate"
    ],
    createWebhook: ["POST /repos/{owner}/{repo}/hooks"],
    customPropertiesForReposCreateOrUpdateRepositoryValues: [
      "PATCH /repos/{owner}/{repo}/properties/values"
    ],
    customPropertiesForReposGetRepositoryValues: [
      "GET /repos/{owner}/{repo}/properties/values"
    ],
    declineInvitation: [
      "DELETE /user/repository_invitations/{invitation_id}",
      {},
      { renamed: ["repos", "declineInvitationForAuthenticatedUser"] }
    ],
    declineInvitationForAuthenticatedUser: [
      "DELETE /user/repository_invitations/{invitation_id}"
    ],
    delete: ["DELETE /repos/{owner}/{repo}"],
    deleteAccessRestrictions: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/restrictions"
    ],
    deleteAdminBranchProtection: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/enforce_admins"
    ],
    deleteAnEnvironment: [
      "DELETE /repos/{owner}/{repo}/environments/{environment_name}"
    ],
    deleteAutolink: ["DELETE /repos/{owner}/{repo}/autolinks/{autolink_id}"],
    deleteBranchProtection: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection"
    ],
    deleteCommitComment: ["DELETE /repos/{owner}/{repo}/comments/{comment_id}"],
    deleteCommitSignatureProtection: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/required_signatures"
    ],
    deleteDeployKey: ["DELETE /repos/{owner}/{repo}/keys/{key_id}"],
    deleteDeployment: [
      "DELETE /repos/{owner}/{repo}/deployments/{deployment_id}"
    ],
    deleteDeploymentBranchPolicy: [
      "DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}"
    ],
    deleteFile: ["DELETE /repos/{owner}/{repo}/contents/{path}"],
    deleteInvitation: [
      "DELETE /repos/{owner}/{repo}/invitations/{invitation_id}"
    ],
    deleteOrgRuleset: ["DELETE /orgs/{org}/rulesets/{ruleset_id}"],
    deletePagesSite: ["DELETE /repos/{owner}/{repo}/pages"],
    deletePullRequestReviewProtection: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/required_pull_request_reviews"
    ],
    deleteRelease: ["DELETE /repos/{owner}/{repo}/releases/{release_id}"],
    deleteReleaseAsset: [
      "DELETE /repos/{owner}/{repo}/releases/assets/{asset_id}"
    ],
    deleteRepoRuleset: ["DELETE /repos/{owner}/{repo}/rulesets/{ruleset_id}"],
    deleteWebhook: ["DELETE /repos/{owner}/{repo}/hooks/{hook_id}"],
    disableAutomatedSecurityFixes: [
      "DELETE /repos/{owner}/{repo}/automated-security-fixes"
    ],
    disableDeploymentProtectionRule: [
      "DELETE /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/{protection_rule_id}"
    ],
    disableImmutableReleases: [
      "DELETE /repos/{owner}/{repo}/immutable-releases"
    ],
    disablePrivateVulnerabilityReporting: [
      "DELETE /repos/{owner}/{repo}/private-vulnerability-reporting"
    ],
    disableVulnerabilityAlerts: [
      "DELETE /repos/{owner}/{repo}/vulnerability-alerts"
    ],
    downloadArchive: [
      "GET /repos/{owner}/{repo}/zipball/{ref}",
      {},
      { renamed: ["repos", "downloadZipballArchive"] }
    ],
    downloadTarballArchive: ["GET /repos/{owner}/{repo}/tarball/{ref}"],
    downloadZipballArchive: ["GET /repos/{owner}/{repo}/zipball/{ref}"],
    enableAutomatedSecurityFixes: [
      "PUT /repos/{owner}/{repo}/automated-security-fixes"
    ],
    enableImmutableReleases: ["PUT /repos/{owner}/{repo}/immutable-releases"],
    enablePrivateVulnerabilityReporting: [
      "PUT /repos/{owner}/{repo}/private-vulnerability-reporting"
    ],
    enableVulnerabilityAlerts: [
      "PUT /repos/{owner}/{repo}/vulnerability-alerts"
    ],
    generateReleaseNotes: [
      "POST /repos/{owner}/{repo}/releases/generate-notes"
    ],
    get: ["GET /repos/{owner}/{repo}"],
    getAccessRestrictions: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/restrictions"
    ],
    getAdminBranchProtection: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/enforce_admins"
    ],
    getAllDeploymentProtectionRules: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules"
    ],
    getAllEnvironments: ["GET /repos/{owner}/{repo}/environments"],
    getAllStatusCheckContexts: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks/contexts"
    ],
    getAllTopics: ["GET /repos/{owner}/{repo}/topics"],
    getAppsWithAccessToProtectedBranch: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/apps"
    ],
    getAutolink: ["GET /repos/{owner}/{repo}/autolinks/{autolink_id}"],
    getBranch: ["GET /repos/{owner}/{repo}/branches/{branch}"],
    getBranchProtection: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection"
    ],
    getBranchRules: ["GET /repos/{owner}/{repo}/rules/branches/{branch}"],
    getClones: ["GET /repos/{owner}/{repo}/traffic/clones"],
    getCodeFrequencyStats: ["GET /repos/{owner}/{repo}/stats/code_frequency"],
    getCollaboratorPermissionLevel: [
      "GET /repos/{owner}/{repo}/collaborators/{username}/permission"
    ],
    getCombinedStatusForRef: ["GET /repos/{owner}/{repo}/commits/{ref}/status"],
    getCommit: ["GET /repos/{owner}/{repo}/commits/{ref}"],
    getCommitActivityStats: ["GET /repos/{owner}/{repo}/stats/commit_activity"],
    getCommitComment: ["GET /repos/{owner}/{repo}/comments/{comment_id}"],
    getCommitSignatureProtection: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/required_signatures"
    ],
    getCommunityProfileMetrics: ["GET /repos/{owner}/{repo}/community/profile"],
    getContent: ["GET /repos/{owner}/{repo}/contents/{path}"],
    getContributorsStats: ["GET /repos/{owner}/{repo}/stats/contributors"],
    getCustomDeploymentProtectionRule: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/{protection_rule_id}"
    ],
    getDeployKey: ["GET /repos/{owner}/{repo}/keys/{key_id}"],
    getDeployment: ["GET /repos/{owner}/{repo}/deployments/{deployment_id}"],
    getDeploymentBranchPolicy: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}"
    ],
    getDeploymentStatus: [
      "GET /repos/{owner}/{repo}/deployments/{deployment_id}/statuses/{status_id}"
    ],
    getEnvironment: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}"
    ],
    getLatestPagesBuild: ["GET /repos/{owner}/{repo}/pages/builds/latest"],
    getLatestRelease: ["GET /repos/{owner}/{repo}/releases/latest"],
    getOrgRuleSuite: ["GET /orgs/{org}/rulesets/rule-suites/{rule_suite_id}"],
    getOrgRuleSuites: ["GET /orgs/{org}/rulesets/rule-suites"],
    getOrgRuleset: ["GET /orgs/{org}/rulesets/{ruleset_id}"],
    getOrgRulesets: ["GET /orgs/{org}/rulesets"],
    getPages: ["GET /repos/{owner}/{repo}/pages"],
    getPagesBuild: ["GET /repos/{owner}/{repo}/pages/builds/{build_id}"],
    getPagesDeployment: [
      "GET /repos/{owner}/{repo}/pages/deployments/{pages_deployment_id}"
    ],
    getPagesHealthCheck: ["GET /repos/{owner}/{repo}/pages/health"],
    getParticipationStats: ["GET /repos/{owner}/{repo}/stats/participation"],
    getPullRequestReviewProtection: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/required_pull_request_reviews"
    ],
    getPunchCardStats: ["GET /repos/{owner}/{repo}/stats/punch_card"],
    getReadme: ["GET /repos/{owner}/{repo}/readme"],
    getReadmeInDirectory: ["GET /repos/{owner}/{repo}/readme/{dir}"],
    getRelease: ["GET /repos/{owner}/{repo}/releases/{release_id}"],
    getReleaseAsset: ["GET /repos/{owner}/{repo}/releases/assets/{asset_id}"],
    getReleaseByTag: ["GET /repos/{owner}/{repo}/releases/tags/{tag}"],
    getRepoRuleSuite: [
      "GET /repos/{owner}/{repo}/rulesets/rule-suites/{rule_suite_id}"
    ],
    getRepoRuleSuites: ["GET /repos/{owner}/{repo}/rulesets/rule-suites"],
    getRepoRuleset: ["GET /repos/{owner}/{repo}/rulesets/{ruleset_id}"],
    getRepoRulesetHistory: [
      "GET /repos/{owner}/{repo}/rulesets/{ruleset_id}/history"
    ],
    getRepoRulesetVersion: [
      "GET /repos/{owner}/{repo}/rulesets/{ruleset_id}/history/{version_id}"
    ],
    getRepoRulesets: ["GET /repos/{owner}/{repo}/rulesets"],
    getStatusChecksProtection: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks"
    ],
    getTeamsWithAccessToProtectedBranch: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/teams"
    ],
    getTopPaths: ["GET /repos/{owner}/{repo}/traffic/popular/paths"],
    getTopReferrers: ["GET /repos/{owner}/{repo}/traffic/popular/referrers"],
    getUsersWithAccessToProtectedBranch: [
      "GET /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/users"
    ],
    getViews: ["GET /repos/{owner}/{repo}/traffic/views"],
    getWebhook: ["GET /repos/{owner}/{repo}/hooks/{hook_id}"],
    getWebhookConfigForRepo: [
      "GET /repos/{owner}/{repo}/hooks/{hook_id}/config"
    ],
    getWebhookDelivery: [
      "GET /repos/{owner}/{repo}/hooks/{hook_id}/deliveries/{delivery_id}"
    ],
    listActivities: ["GET /repos/{owner}/{repo}/activity"],
    listAttestations: [
      "GET /repos/{owner}/{repo}/attestations/{subject_digest}"
    ],
    listAutolinks: ["GET /repos/{owner}/{repo}/autolinks"],
    listBranches: ["GET /repos/{owner}/{repo}/branches"],
    listBranchesForHeadCommit: [
      "GET /repos/{owner}/{repo}/commits/{commit_sha}/branches-where-head"
    ],
    listCollaborators: ["GET /repos/{owner}/{repo}/collaborators"],
    listCommentsForCommit: [
      "GET /repos/{owner}/{repo}/commits/{commit_sha}/comments"
    ],
    listCommitCommentsForRepo: ["GET /repos/{owner}/{repo}/comments"],
    listCommitStatusesForRef: [
      "GET /repos/{owner}/{repo}/commits/{ref}/statuses"
    ],
    listCommits: ["GET /repos/{owner}/{repo}/commits"],
    listContributors: ["GET /repos/{owner}/{repo}/contributors"],
    listCustomDeploymentRuleIntegrations: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/deployment_protection_rules/apps"
    ],
    listDeployKeys: ["GET /repos/{owner}/{repo}/keys"],
    listDeploymentBranchPolicies: [
      "GET /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies"
    ],
    listDeploymentStatuses: [
      "GET /repos/{owner}/{repo}/deployments/{deployment_id}/statuses"
    ],
    listDeployments: ["GET /repos/{owner}/{repo}/deployments"],
    listForAuthenticatedUser: ["GET /user/repos"],
    listForOrg: ["GET /orgs/{org}/repos"],
    listForUser: ["GET /users/{username}/repos"],
    listForks: ["GET /repos/{owner}/{repo}/forks"],
    listInvitations: ["GET /repos/{owner}/{repo}/invitations"],
    listInvitationsForAuthenticatedUser: ["GET /user/repository_invitations"],
    listLanguages: ["GET /repos/{owner}/{repo}/languages"],
    listPagesBuilds: ["GET /repos/{owner}/{repo}/pages/builds"],
    listPublic: ["GET /repositories"],
    listPullRequestsAssociatedWithCommit: [
      "GET /repos/{owner}/{repo}/commits/{commit_sha}/pulls"
    ],
    listReleaseAssets: [
      "GET /repos/{owner}/{repo}/releases/{release_id}/assets"
    ],
    listReleases: ["GET /repos/{owner}/{repo}/releases"],
    listTags: ["GET /repos/{owner}/{repo}/tags"],
    listTeams: ["GET /repos/{owner}/{repo}/teams"],
    listWebhookDeliveries: [
      "GET /repos/{owner}/{repo}/hooks/{hook_id}/deliveries"
    ],
    listWebhooks: ["GET /repos/{owner}/{repo}/hooks"],
    merge: ["POST /repos/{owner}/{repo}/merges"],
    mergeUpstream: ["POST /repos/{owner}/{repo}/merge-upstream"],
    pingWebhook: ["POST /repos/{owner}/{repo}/hooks/{hook_id}/pings"],
    redeliverWebhookDelivery: [
      "POST /repos/{owner}/{repo}/hooks/{hook_id}/deliveries/{delivery_id}/attempts"
    ],
    removeAppAccessRestrictions: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/apps",
      {},
      { mapToData: "apps" }
    ],
    removeCollaborator: [
      "DELETE /repos/{owner}/{repo}/collaborators/{username}"
    ],
    removeStatusCheckContexts: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks/contexts",
      {},
      { mapToData: "contexts" }
    ],
    removeStatusCheckProtection: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks"
    ],
    removeTeamAccessRestrictions: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/teams",
      {},
      { mapToData: "teams" }
    ],
    removeUserAccessRestrictions: [
      "DELETE /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/users",
      {},
      { mapToData: "users" }
    ],
    renameBranch: ["POST /repos/{owner}/{repo}/branches/{branch}/rename"],
    replaceAllTopics: ["PUT /repos/{owner}/{repo}/topics"],
    requestPagesBuild: ["POST /repos/{owner}/{repo}/pages/builds"],
    setAdminBranchProtection: [
      "POST /repos/{owner}/{repo}/branches/{branch}/protection/enforce_admins"
    ],
    setAppAccessRestrictions: [
      "PUT /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/apps",
      {},
      { mapToData: "apps" }
    ],
    setStatusCheckContexts: [
      "PUT /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks/contexts",
      {},
      { mapToData: "contexts" }
    ],
    setTeamAccessRestrictions: [
      "PUT /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/teams",
      {},
      { mapToData: "teams" }
    ],
    setUserAccessRestrictions: [
      "PUT /repos/{owner}/{repo}/branches/{branch}/protection/restrictions/users",
      {},
      { mapToData: "users" }
    ],
    testPushWebhook: ["POST /repos/{owner}/{repo}/hooks/{hook_id}/tests"],
    transfer: ["POST /repos/{owner}/{repo}/transfer"],
    update: ["PATCH /repos/{owner}/{repo}"],
    updateBranchProtection: [
      "PUT /repos/{owner}/{repo}/branches/{branch}/protection"
    ],
    updateCommitComment: ["PATCH /repos/{owner}/{repo}/comments/{comment_id}"],
    updateDeploymentBranchPolicy: [
      "PUT /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies/{branch_policy_id}"
    ],
    updateInformationAboutPagesSite: ["PUT /repos/{owner}/{repo}/pages"],
    updateInvitation: [
      "PATCH /repos/{owner}/{repo}/invitations/{invitation_id}"
    ],
    updateOrgRuleset: ["PUT /orgs/{org}/rulesets/{ruleset_id}"],
    updatePullRequestReviewProtection: [
      "PATCH /repos/{owner}/{repo}/branches/{branch}/protection/required_pull_request_reviews"
    ],
    updateRelease: ["PATCH /repos/{owner}/{repo}/releases/{release_id}"],
    updateReleaseAsset: [
      "PATCH /repos/{owner}/{repo}/releases/assets/{asset_id}"
    ],
    updateRepoRuleset: ["PUT /repos/{owner}/{repo}/rulesets/{ruleset_id}"],
    updateStatusCheckPotection: [
      "PATCH /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks",
      {},
      { renamed: ["repos", "updateStatusCheckProtection"] }
    ],
    updateStatusCheckProtection: [
      "PATCH /repos/{owner}/{repo}/branches/{branch}/protection/required_status_checks"
    ],
    updateWebhook: ["PATCH /repos/{owner}/{repo}/hooks/{hook_id}"],
    updateWebhookConfigForRepo: [
      "PATCH /repos/{owner}/{repo}/hooks/{hook_id}/config"
    ],
    uploadReleaseAsset: [
      "POST /repos/{owner}/{repo}/releases/{release_id}/assets{?name,label}",
      { baseUrl: "https://uploads.github.com" }
    ]
  },
  search: {
    code: ["GET /search/code"],
    commits: ["GET /search/commits"],
    issuesAndPullRequests: ["GET /search/issues"],
    labels: ["GET /search/labels"],
    repos: ["GET /search/repositories"],
    topics: ["GET /search/topics"],
    users: ["GET /search/users"]
  },
  secretScanning: {
    createPushProtectionBypass: [
      "POST /repos/{owner}/{repo}/secret-scanning/push-protection-bypasses"
    ],
    getAlert: [
      "GET /repos/{owner}/{repo}/secret-scanning/alerts/{alert_number}"
    ],
    getScanHistory: ["GET /repos/{owner}/{repo}/secret-scanning/scan-history"],
    listAlertsForOrg: ["GET /orgs/{org}/secret-scanning/alerts"],
    listAlertsForRepo: ["GET /repos/{owner}/{repo}/secret-scanning/alerts"],
    listLocationsForAlert: [
      "GET /repos/{owner}/{repo}/secret-scanning/alerts/{alert_number}/locations"
    ],
    listOrgPatternConfigs: [
      "GET /orgs/{org}/secret-scanning/pattern-configurations"
    ],
    updateAlert: [
      "PATCH /repos/{owner}/{repo}/secret-scanning/alerts/{alert_number}"
    ],
    updateOrgPatternConfigs: [
      "PATCH /orgs/{org}/secret-scanning/pattern-configurations"
    ]
  },
  securityAdvisories: {
    createFork: [
      "POST /repos/{owner}/{repo}/security-advisories/{ghsa_id}/forks"
    ],
    createPrivateVulnerabilityReport: [
      "POST /repos/{owner}/{repo}/security-advisories/reports"
    ],
    createRepositoryAdvisory: [
      "POST /repos/{owner}/{repo}/security-advisories"
    ],
    createRepositoryAdvisoryCveRequest: [
      "POST /repos/{owner}/{repo}/security-advisories/{ghsa_id}/cve"
    ],
    getGlobalAdvisory: ["GET /advisories/{ghsa_id}"],
    getRepositoryAdvisory: [
      "GET /repos/{owner}/{repo}/security-advisories/{ghsa_id}"
    ],
    listGlobalAdvisories: ["GET /advisories"],
    listOrgRepositoryAdvisories: ["GET /orgs/{org}/security-advisories"],
    listRepositoryAdvisories: ["GET /repos/{owner}/{repo}/security-advisories"],
    updateRepositoryAdvisory: [
      "PATCH /repos/{owner}/{repo}/security-advisories/{ghsa_id}"
    ]
  },
  teams: {
    addOrUpdateMembershipForUserInOrg: [
      "PUT /orgs/{org}/teams/{team_slug}/memberships/{username}"
    ],
    addOrUpdateRepoPermissionsInOrg: [
      "PUT /orgs/{org}/teams/{team_slug}/repos/{owner}/{repo}"
    ],
    checkPermissionsForRepoInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/repos/{owner}/{repo}"
    ],
    create: ["POST /orgs/{org}/teams"],
    createDiscussionCommentInOrg: [
      "POST /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments"
    ],
    createDiscussionInOrg: ["POST /orgs/{org}/teams/{team_slug}/discussions"],
    deleteDiscussionCommentInOrg: [
      "DELETE /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments/{comment_number}"
    ],
    deleteDiscussionInOrg: [
      "DELETE /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}"
    ],
    deleteInOrg: ["DELETE /orgs/{org}/teams/{team_slug}"],
    getByName: ["GET /orgs/{org}/teams/{team_slug}"],
    getDiscussionCommentInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments/{comment_number}"
    ],
    getDiscussionInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}"
    ],
    getMembershipForUserInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/memberships/{username}"
    ],
    list: ["GET /orgs/{org}/teams"],
    listChildInOrg: ["GET /orgs/{org}/teams/{team_slug}/teams"],
    listDiscussionCommentsInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments"
    ],
    listDiscussionsInOrg: ["GET /orgs/{org}/teams/{team_slug}/discussions"],
    listForAuthenticatedUser: ["GET /user/teams"],
    listMembersInOrg: ["GET /orgs/{org}/teams/{team_slug}/members"],
    listPendingInvitationsInOrg: [
      "GET /orgs/{org}/teams/{team_slug}/invitations"
    ],
    listReposInOrg: ["GET /orgs/{org}/teams/{team_slug}/repos"],
    removeMembershipForUserInOrg: [
      "DELETE /orgs/{org}/teams/{team_slug}/memberships/{username}"
    ],
    removeRepoInOrg: [
      "DELETE /orgs/{org}/teams/{team_slug}/repos/{owner}/{repo}"
    ],
    updateDiscussionCommentInOrg: [
      "PATCH /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}/comments/{comment_number}"
    ],
    updateDiscussionInOrg: [
      "PATCH /orgs/{org}/teams/{team_slug}/discussions/{discussion_number}"
    ],
    updateInOrg: ["PATCH /orgs/{org}/teams/{team_slug}"]
  },
  users: {
    addEmailForAuthenticated: [
      "POST /user/emails",
      {},
      { renamed: ["users", "addEmailForAuthenticatedUser"] }
    ],
    addEmailForAuthenticatedUser: ["POST /user/emails"],
    addSocialAccountForAuthenticatedUser: ["POST /user/social_accounts"],
    block: ["PUT /user/blocks/{username}"],
    checkBlocked: ["GET /user/blocks/{username}"],
    checkFollowingForUser: ["GET /users/{username}/following/{target_user}"],
    checkPersonIsFollowedByAuthenticated: ["GET /user/following/{username}"],
    createGpgKeyForAuthenticated: [
      "POST /user/gpg_keys",
      {},
      { renamed: ["users", "createGpgKeyForAuthenticatedUser"] }
    ],
    createGpgKeyForAuthenticatedUser: ["POST /user/gpg_keys"],
    createPublicSshKeyForAuthenticated: [
      "POST /user/keys",
      {},
      { renamed: ["users", "createPublicSshKeyForAuthenticatedUser"] }
    ],
    createPublicSshKeyForAuthenticatedUser: ["POST /user/keys"],
    createSshSigningKeyForAuthenticatedUser: ["POST /user/ssh_signing_keys"],
    deleteAttestationsBulk: [
      "POST /users/{username}/attestations/delete-request"
    ],
    deleteAttestationsById: [
      "DELETE /users/{username}/attestations/{attestation_id}"
    ],
    deleteAttestationsBySubjectDigest: [
      "DELETE /users/{username}/attestations/digest/{subject_digest}"
    ],
    deleteEmailForAuthenticated: [
      "DELETE /user/emails",
      {},
      { renamed: ["users", "deleteEmailForAuthenticatedUser"] }
    ],
    deleteEmailForAuthenticatedUser: ["DELETE /user/emails"],
    deleteGpgKeyForAuthenticated: [
      "DELETE /user/gpg_keys/{gpg_key_id}",
      {},
      { renamed: ["users", "deleteGpgKeyForAuthenticatedUser"] }
    ],
    deleteGpgKeyForAuthenticatedUser: ["DELETE /user/gpg_keys/{gpg_key_id}"],
    deletePublicSshKeyForAuthenticated: [
      "DELETE /user/keys/{key_id}",
      {},
      { renamed: ["users", "deletePublicSshKeyForAuthenticatedUser"] }
    ],
    deletePublicSshKeyForAuthenticatedUser: ["DELETE /user/keys/{key_id}"],
    deleteSocialAccountForAuthenticatedUser: ["DELETE /user/social_accounts"],
    deleteSshSigningKeyForAuthenticatedUser: [
      "DELETE /user/ssh_signing_keys/{ssh_signing_key_id}"
    ],
    follow: ["PUT /user/following/{username}"],
    getAuthenticated: ["GET /user"],
    getById: ["GET /user/{account_id}"],
    getByUsername: ["GET /users/{username}"],
    getContextForUser: ["GET /users/{username}/hovercard"],
    getGpgKeyForAuthenticated: [
      "GET /user/gpg_keys/{gpg_key_id}",
      {},
      { renamed: ["users", "getGpgKeyForAuthenticatedUser"] }
    ],
    getGpgKeyForAuthenticatedUser: ["GET /user/gpg_keys/{gpg_key_id}"],
    getPublicSshKeyForAuthenticated: [
      "GET /user/keys/{key_id}",
      {},
      { renamed: ["users", "getPublicSshKeyForAuthenticatedUser"] }
    ],
    getPublicSshKeyForAuthenticatedUser: ["GET /user/keys/{key_id}"],
    getSshSigningKeyForAuthenticatedUser: [
      "GET /user/ssh_signing_keys/{ssh_signing_key_id}"
    ],
    list: ["GET /users"],
    listAttestations: ["GET /users/{username}/attestations/{subject_digest}"],
    listAttestationsBulk: [
      "POST /users/{username}/attestations/bulk-list{?per_page,before,after}"
    ],
    listBlockedByAuthenticated: [
      "GET /user/blocks",
      {},
      { renamed: ["users", "listBlockedByAuthenticatedUser"] }
    ],
    listBlockedByAuthenticatedUser: ["GET /user/blocks"],
    listEmailsForAuthenticated: [
      "GET /user/emails",
      {},
      { renamed: ["users", "listEmailsForAuthenticatedUser"] }
    ],
    listEmailsForAuthenticatedUser: ["GET /user/emails"],
    listFollowedByAuthenticated: [
      "GET /user/following",
      {},
      { renamed: ["users", "listFollowedByAuthenticatedUser"] }
    ],
    listFollowedByAuthenticatedUser: ["GET /user/following"],
    listFollowersForAuthenticatedUser: ["GET /user/followers"],
    listFollowersForUser: ["GET /users/{username}/followers"],
    listFollowingForUser: ["GET /users/{username}/following"],
    listGpgKeysForAuthenticated: [
      "GET /user/gpg_keys",
      {},
      { renamed: ["users", "listGpgKeysForAuthenticatedUser"] }
    ],
    listGpgKeysForAuthenticatedUser: ["GET /user/gpg_keys"],
    listGpgKeysForUser: ["GET /users/{username}/gpg_keys"],
    listPublicEmailsForAuthenticated: [
      "GET /user/public_emails",
      {},
      { renamed: ["users", "listPublicEmailsForAuthenticatedUser"] }
    ],
    listPublicEmailsForAuthenticatedUser: ["GET /user/public_emails"],
    listPublicKeysForUser: ["GET /users/{username}/keys"],
    listPublicSshKeysForAuthenticated: [
      "GET /user/keys",
      {},
      { renamed: ["users", "listPublicSshKeysForAuthenticatedUser"] }
    ],
    listPublicSshKeysForAuthenticatedUser: ["GET /user/keys"],
    listSocialAccountsForAuthenticatedUser: ["GET /user/social_accounts"],
    listSocialAccountsForUser: ["GET /users/{username}/social_accounts"],
    listSshSigningKeysForAuthenticatedUser: ["GET /user/ssh_signing_keys"],
    listSshSigningKeysForUser: ["GET /users/{username}/ssh_signing_keys"],
    setPrimaryEmailVisibilityForAuthenticated: [
      "PATCH /user/email/visibility",
      {},
      { renamed: ["users", "setPrimaryEmailVisibilityForAuthenticatedUser"] }
    ],
    setPrimaryEmailVisibilityForAuthenticatedUser: [
      "PATCH /user/email/visibility"
    ],
    unblock: ["DELETE /user/blocks/{username}"],
    unfollow: ["DELETE /user/following/{username}"],
    updateAuthenticated: ["PATCH /user"]
  }
};
var endpoints_default = Endpoints;
const endpointMethodsMap = /* @__PURE__ */ new Map();
for (const [scope, endpoints] of Object.entries(endpoints_default)) {
  for (const [methodName, endpoint2] of Object.entries(endpoints)) {
    const [route, defaults, decorations] = endpoint2;
    const [method, url] = route.split(/ /);
    const endpointDefaults = Object.assign(
      {
        method,
        url
      },
      defaults
    );
    if (!endpointMethodsMap.has(scope)) {
      endpointMethodsMap.set(scope, /* @__PURE__ */ new Map());
    }
    endpointMethodsMap.get(scope).set(methodName, {
      scope,
      methodName,
      endpointDefaults,
      decorations
    });
  }
}
const handler = {
  has({ scope }, methodName) {
    return endpointMethodsMap.get(scope).has(methodName);
  },
  getOwnPropertyDescriptor(target, methodName) {
    return {
      value: this.get(target, methodName),
      // ensures method is in the cache
      configurable: true,
      writable: true,
      enumerable: true
    };
  },
  defineProperty(target, methodName, descriptor) {
    Object.defineProperty(target.cache, methodName, descriptor);
    return true;
  },
  deleteProperty(target, methodName) {
    delete target.cache[methodName];
    return true;
  },
  ownKeys({ scope }) {
    return [...endpointMethodsMap.get(scope).keys()];
  },
  set(target, methodName, value) {
    return target.cache[methodName] = value;
  },
  get({ octokit, scope, cache }, methodName) {
    if (cache[methodName]) {
      return cache[methodName];
    }
    const method = endpointMethodsMap.get(scope).get(methodName);
    if (!method) {
      return void 0;
    }
    const { endpointDefaults, decorations } = method;
    if (decorations) {
      cache[methodName] = decorate(
        octokit,
        scope,
        methodName,
        endpointDefaults,
        decorations
      );
    } else {
      cache[methodName] = octokit.request.defaults(endpointDefaults);
    }
    return cache[methodName];
  }
};
function endpointsToMethods(octokit) {
  const newMethods = {};
  for (const scope of endpointMethodsMap.keys()) {
    newMethods[scope] = new Proxy({ octokit, scope, cache: {} }, handler);
  }
  return newMethods;
}
function decorate(octokit, scope, methodName, defaults, decorations) {
  const requestWithDefaults = octokit.request.defaults(defaults);
  function withDecorations(...args) {
    let options = requestWithDefaults.endpoint.merge(...args);
    if (decorations.mapToData) {
      options = Object.assign({}, options, {
        data: options[decorations.mapToData],
        [decorations.mapToData]: void 0
      });
      return requestWithDefaults(options);
    }
    if (decorations.renamed) {
      const [newScope, newMethodName] = decorations.renamed;
      octokit.log.warn(
        `octokit.${scope}.${methodName}() has been renamed to octokit.${newScope}.${newMethodName}()`
      );
    }
    if (decorations.deprecated) {
      octokit.log.warn(decorations.deprecated);
    }
    if (decorations.renamedParameters) {
      const options2 = requestWithDefaults.endpoint.merge(...args);
      for (const [name, alias] of Object.entries(
        decorations.renamedParameters
      )) {
        if (name in options2) {
          octokit.log.warn(
            `"${name}" parameter is deprecated for "octokit.${scope}.${methodName}()". Use "${alias}" instead`
          );
          if (!(alias in options2)) {
            options2[alias] = options2[name];
          }
          delete options2[name];
        }
      }
      return requestWithDefaults(options2);
    }
    return requestWithDefaults(...args);
  }
  return Object.assign(withDecorations, requestWithDefaults);
}
function legacyRestEndpointMethods(octokit) {
  const api = endpointsToMethods(octokit);
  return {
    ...api,
    rest: api
  };
}
legacyRestEndpointMethods.VERSION = VERSION$1;
const VERSION = "22.0.1";
const Octokit2 = Octokit$1.plugin(requestLog, legacyRestEndpointMethods, paginateRest).defaults(
  {
    userAgent: `octokit-rest.js/${VERSION}`
  }
);
function createOctokit(token) {
  return new Octokit2({ auth: token });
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
    const allRepoData = await octokit.paginate(octokit.repos.listForAuthenticatedUser, {
      visibility: "all",
      affiliation: "owner,collaborator,organization_member",
      sort: "updated",
      per_page: 100
    });
    const repos = allRepoData.map((repo) => ({
      id: repo.id,
      name: repo.name,
      full_name: repo.full_name,
      description: repo.description ?? null,
      stargazers_count: repo.stargazers_count,
      updated_at: repo.updated_at ?? (/* @__PURE__ */ new Date()).toISOString(),
      pushed_at: repo.pushed_at ?? null,
      open_issues_count: repo.open_issues_count,
      language: repo.language ?? null,
      forks_count: repo.forks_count ?? 0,
      private: repo.private ?? false,
      html_url: repo.html_url,
      owner: { login: repo.owner.login }
    }));
    const db2 = getDb();
    db2.prepare("DELETE FROM repo_cache").run();
    for (const repo of repos) {
      upsertRepoCache(repo);
    }
    return { success: true, data: repos };
  } catch (error) {
    console.error("[GitHub] handleGetRepos failed:", error);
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
async function handleGetProjects() {
  try {
    const token = getSessionToken();
    if (!token) return { success: false, error: "Not authenticated" };
    const authedGraphql = graphql.graphql.defaults({ headers: { authorization: `token ${token}` } });
    const data = await authedGraphql(`
            query {
                viewer {
                    id
                    projectsV2(first: 50) {
                        nodes {
                            id
                            number
                            title
                            shortDescription
                            url
                            closed
                            updatedAt
                            readme
                        }
                    }
                }
            }
        `);
    const projects = data.viewer.projectsV2.nodes.map((n) => ({
      id: n.id,
      number: n.number,
      title: n.title,
      shortDescription: n.shortDescription,
      url: n.url,
      closed: n.closed,
      updatedAt: n.updatedAt,
      readme: n.readme
    }));
    return { success: true, data: projects };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
async function handleCreateProject$1(title, description) {
  try {
    const token = getSessionToken();
    if (!token) return { success: false, error: "Not authenticated" };
    const authedGraphql = graphql.graphql.defaults({ headers: { authorization: `token ${token}` } });
    const viewerData = await authedGraphql(`query { viewer { id } }`);
    const ownerId = viewerData.viewer.id;
    const data = await authedGraphql(`
            mutation CreateProject($ownerId: ID!, $title: String!) {
                createProjectV2(input: { ownerId: $ownerId, title: $title }) {
                    projectV2 {
                        id
                        number
                        title
                        url
                        closed
                        updatedAt
                    }
                }
            }
        `, { ownerId, title });
    const p = data.createProjectV2.projectV2;
    const project = {
      id: p.id,
      number: p.number,
      title: p.title,
      shortDescription: description ?? null,
      url: p.url,
      closed: p.closed,
      updatedAt: p.updatedAt,
      readme: null
    };
    if (description) {
      try {
        await authedGraphql(`
                    mutation UpdateProjectDesc($projectId: ID!, $shortDescription: String!) {
                        updateProjectV2(input: { projectId: $projectId, shortDescription: $shortDescription }) {
                            projectV2 { id closed }
                        }
                    }
                `, { projectId: p.id, shortDescription: description });
      } catch {
      }
    }
    return { success: true, data: project };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
async function handleGetProjectItems(projectId) {
  try {
    const token = getSessionToken();
    if (!token) return { success: false, error: "Not authenticated" };
    const authedGraphql = graphql.graphql.defaults({ headers: { authorization: `token ${token}` } });
    const data = await authedGraphql(`
            query GetProjectItems($id: ID!) {
                node(id: $id) {
                    ... on ProjectV2 {
                        fields(first: 20) {
                            nodes {
                                ... on ProjectV2SingleSelectField {
                                    id
                                    name
                                    options {
                                        id
                                        name
                                        color
                                    }
                                }
                            }
                        }
                        items(first: 100) {
                            nodes {
                                id
                                fieldValues(first: 10) {
                                    nodes {
                                        ... on ProjectV2ItemFieldSingleSelectValue {
                                            name
                                            optionId
                                            field {
                                                ... on ProjectV2SingleSelectField {
                                                    name
                                                }
                                            }
                                        }
                                    }
                                }
                                content {
                                    __typename
                                    ... on Issue {
                                        title
                                        number
                                        state
                                        url
                                        repository { nameWithOwner }
                                    }
                                    ... on PullRequest {
                                        title
                                        number
                                        state
                                        merged
                                        url
                                        repository { nameWithOwner }
                                    }
                                    ... on DraftIssue {
                                        title
                                        body
                                    }
                                }
                            }
                        }
                    }
                }
            }
        `, { id: projectId });
    const statusField = data.node.fields.nodes.find(
      (f) => f.name?.toLowerCase() === "status" && Array.isArray(f.options)
    );
    const statusOptions = statusField?.options ?? [];
    const allItems = data.node.items.nodes.map((raw) => {
      const content = raw.content;
      const type = content.__typename ?? "DraftIssue";
      const statusValue = raw.fieldValues.nodes.find(
        (fv) => fv.field?.name?.toLowerCase() === "status"
      );
      let state = null;
      if (type === "Issue") {
        state = content.state === "CLOSED" ? "closed" : "open";
      } else if (type === "PullRequest") {
        state = content.merged ? "merged" : content.state === "CLOSED" ? "closed" : "open";
      }
      return {
        id: raw.id,
        type,
        title: content.title ?? "(untitled)",
        number: content.number ?? null,
        state,
        url: content.url ?? null,
        repoName: content.repository?.nameWithOwner ?? null,
        statusName: statusValue?.name ?? null,
        statusOptionId: statusValue?.optionId ?? null
      };
    });
    const board = {
      fieldId: statusField?.id ?? "",
      columns: statusOptions.map((opt) => ({
        option: opt,
        items: allItems.filter((item) => item.statusOptionId === opt.id)
      })),
      noStatus: allItems.filter((item) => item.statusOptionId === null)
    };
    return { success: true, data: board };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
async function handleUpdateProjectItemStatus(projectId, itemId, fieldId, optionId) {
  try {
    const token = getSessionToken();
    if (!token) return { success: false, error: "Not authenticated" };
    const authedGraphql = graphql.graphql.defaults({ headers: { authorization: `token ${token}` } });
    if (optionId === null) {
      await authedGraphql(`
                mutation ClearItemStatus($projectId: ID!, $itemId: ID!, $fieldId: ID!) {
                    clearProjectV2ItemFieldValue(input: {
                        projectId: $projectId
                        itemId: $itemId
                        fieldId: $fieldId
                    }) {
                        projectV2Item { id }
                    }
                }
            `, { projectId, itemId, fieldId });
    } else {
      await authedGraphql(`
                mutation UpdateItemStatus($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
                    updateProjectV2ItemFieldValue(input: {
                        projectId: $projectId
                        itemId: $itemId
                        fieldId: $fieldId
                        value: { singleSelectOptionId: $optionId }
                    }) {
                        projectV2Item { id }
                    }
                }
            `, { projectId, itemId, fieldId, optionId });
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
async function handleSetProjectClosed(projectId, closed) {
  try {
    const token = getSessionToken();
    if (!token) return { success: false, error: "Not authenticated" };
    const authedGraphql = graphql.graphql.defaults({ headers: { authorization: `token ${token}` } });
    await authedGraphql(`
            mutation SetProjectClosed($projectId: ID!, $closed: Boolean!) {
                updateProjectV2(input: { projectId: $projectId, closed: $closed }) {
                    projectV2 { id closed }
                }
            }
        `, { projectId, closed });
    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
function registerGitHubProjectsHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.GITHUB_GET_PROJECTS, () => handleGetProjects());
  electron.ipcMain.handle(
    IPC_CHANNELS.GITHUB_CREATE_PROJECT,
    (_, title, description) => handleCreateProject$1(title, description)
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.GITHUB_CLOSE_PROJECT,
    (_, projectId) => handleSetProjectClosed(projectId, true)
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.GITHUB_REOPEN_PROJECT,
    (_, projectId) => handleSetProjectClosed(projectId, false)
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.GITHUB_GET_PROJECT_ITEMS,
    (_, projectId) => handleGetProjectItems(projectId)
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.GITHUB_UPDATE_PROJECT_ITEM_STATUS,
    (_, projectId, itemId, fieldId, optionId) => handleUpdateProjectItemStatus(projectId, itemId, fieldId, optionId)
  );
}
function deserializeProject(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    color: row.color,
    icon: row.icon,
    tags: JSON.parse(row.tags ?? "[]"),
    repoName: row.repo_name ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
const ALLOWED_UPDATE_COLUMNS = [
  "name",
  "description",
  "status",
  "color",
  "icon",
  "tags",
  "repoName",
  "updatedAt"
];
function listProjects() {
  const db2 = getDb();
  const rows = db2.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
  return rows.map(deserializeProject);
}
function getProjectById(id) {
  const db2 = getDb();
  const row = db2.prepare("SELECT * FROM projects WHERE id = ?").get(id);
  return row ? deserializeProject(row) : null;
}
function createProject(input) {
  const db2 = getDb();
  const id = crypto$1.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(`
        INSERT INTO projects (id, name, description, status, color, icon, tags, repo_name, created_at, updated_at)
        VALUES (@id, @name, @description, @status, @color, @icon, @tags, @repo_name, @created_at, @updated_at)
    `).run({
    id,
    name: input.name,
    description: input.description ?? "",
    status: input.status ?? "active",
    color: input.color ?? "#6366f1",
    icon: input.icon ?? "Code",
    tags: JSON.stringify(input.tags ?? []),
    repo_name: input.repoName ?? null,
    created_at: now,
    updated_at: now
  });
  return getProjectById(id);
}
function updateProject(id, patch) {
  const db2 = getDb();
  const columnMap = {
    name: "name",
    description: "description",
    status: "status",
    color: "color",
    icon: "icon",
    tags: "tags",
    repoName: "repo_name",
    updatedAt: "updated_at"
  };
  const patchWithTimestamp = { ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  const setClauses = ALLOWED_UPDATE_COLUMNS.filter((key) => key in patchWithTimestamp && patchWithTimestamp[key] !== void 0).map((key) => `${columnMap[key]} = @${key}`).join(", ");
  if (!setClauses) return getProjectById(id);
  const params = { id };
  for (const key of ALLOWED_UPDATE_COLUMNS) {
    if (key in patchWithTimestamp && patchWithTimestamp[key] !== void 0) {
      params[key] = key === "tags" ? JSON.stringify(patchWithTimestamp[key]) : patchWithTimestamp[key];
    }
  }
  db2.prepare(`UPDATE projects SET ${setClauses} WHERE id = @id`).run(params);
  return getProjectById(id);
}
function archiveProject(id) {
  return updateProject(id, { status: "archived" });
}
function deleteProject(id) {
  const db2 = getDb();
  const result = db2.prepare("DELETE FROM projects WHERE id = ?").run(id);
  return result.changes > 0;
}
function listProjectsWithProgress() {
  const db2 = getDb();
  const tableExists = db2.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='validation_items'`).get();
  if (!tableExists) {
    return listProjects().map((p) => ({ ...p, validationProgress: { total: 0, ok: 0 } }));
  }
  const rows = db2.prepare(`
        SELECT
            p.*,
            COUNT(vi.id)                                        AS vi_total,
            SUM(CASE WHEN vi.status = 'ok' THEN 1 ELSE 0 END)  AS vi_ok
        FROM projects p
        LEFT JOIN validation_items vi ON vi.project_id = p.id
        GROUP BY p.id
        ORDER BY p.created_at DESC
    `).all();
  return rows.map((row) => ({
    ...deserializeProject(row),
    validationProgress: {
      total: Number(row.vi_total) || 0,
      ok: Number(row.vi_ok) || 0
    }
  }));
}
function getProjectTimeInvested(projectId) {
  const db2 = getDb();
  const stmt = db2.prepare(`
        SELECT
            COALESCE(SUM(duration_ms), 0) AS total_ms,
            COUNT(*)                       AS session_count
        FROM work_sessions
        WHERE project_id = ?
          AND duration_ms IS NOT NULL
    `);
  const row = stmt.get(projectId);
  return {
    totalMs: row.total_ms,
    sessionCount: row.session_count
  };
}
function getValidationProgressByDay(projectId) {
  const db2 = getDb();
  const stmt = db2.prepare(`
        SELECT
            date(validated_at) AS day,
            COUNT(*)           AS count
        FROM validation_items
        WHERE project_id  = ?
          AND validated_at IS NOT NULL
          AND validated_at >= date('now', '-30 days')
          AND status = 'ok'
        GROUP BY day
        ORDER BY day DESC
        LIMIT 30
    `);
  const rows = stmt.all(projectId);
  return rows.reverse();
}
function getUnstableModules(projectId) {
  const db2 = getDb();
  const stmt = db2.prepare(`
        SELECT
            vp.name  AS phase_name,
            COUNT(*) AS unstable_count
        FROM validation_phases     vp
        JOIN validation_item_phases vip ON vp.id       = vip.phase_id
        JOIN validation_items       vi  ON vi.id        = vip.item_id
        WHERE vp.project_id = ?
          AND vi.status IN ('broken', 'partial')
        GROUP BY vp.id, vp.name
        ORDER BY unstable_count DESC
        LIMIT 5
    `);
  const rows = stmt.all(projectId);
  return rows.map((r) => ({
    phaseName: r.phase_name,
    unstableCount: r.unstable_count
  }));
}
const VALID_STATUSES$1 = ["active", "paused", "completed", "archived"];
async function handleListProjects() {
  return safeHandle(() => listProjectsWithProgress());
}
async function handleGetProjectById(_event, id) {
  return safeHandle(() => getProjectById(id));
}
async function handleCreateProject(_event, input) {
  if (!input || typeof input.name !== "string" || input.name.trim().length === 0) {
    return { success: false, error: "Project name is required" };
  }
  if (input.name.trim().length > 200) {
    return { success: false, error: "Project name must be 200 characters or less" };
  }
  if (input.status !== void 0 && !VALID_STATUSES$1.includes(input.status)) {
    return { success: false, error: `Invalid project status: ${String(input.status)}` };
  }
  if (input.tags !== void 0 && !Array.isArray(input.tags)) {
    return { success: false, error: "Tags must be an array of strings" };
  }
  return safeHandle(() => createProject(input));
}
async function handleUpdateProject(_event, id, patch) {
  if (typeof id !== "string" || id.trim().length === 0) {
    return { success: false, error: "Project ID is required" };
  }
  if (patch.name !== void 0) {
    if (typeof patch.name !== "string" || patch.name.trim().length === 0) {
      return { success: false, error: "Project name cannot be empty" };
    }
    if (patch.name.trim().length > 200) {
      return { success: false, error: "Project name must be 200 characters or less" };
    }
  }
  if (patch.status !== void 0 && !VALID_STATUSES$1.includes(patch.status)) {
    return { success: false, error: `Invalid project status: ${String(patch.status)}` };
  }
  if (patch.tags !== void 0 && !Array.isArray(patch.tags)) {
    return { success: false, error: "Tags must be an array of strings" };
  }
  return safeHandle(() => updateProject(id, patch));
}
async function handleArchiveProject(_event, id) {
  return safeHandle(() => archiveProject(id));
}
async function handleDeleteProject(_event, id) {
  return safeHandle(() => deleteProject(id));
}
async function handleGetProjectMetrics(_event, projectId) {
  if (!projectId?.trim()) {
    return { success: false, error: "Project ID required" };
  }
  return safeHandle(() => {
    const timeData = getProjectTimeInvested(projectId);
    const dailyProgress = getValidationProgressByDay(projectId);
    const unstableModules = getUnstableModules(projectId);
    return {
      totalMs: timeData.totalMs,
      sessionCount: timeData.sessionCount,
      dailyProgress,
      unstableModules
    };
  });
}
function registerProjectsHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_LIST, () => handleListProjects());
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_GET_BY_ID, handleGetProjectById);
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_CREATE, handleCreateProject);
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_UPDATE, handleUpdateProject);
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_ARCHIVE, handleArchiveProject);
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_DELETE, handleDeleteProject);
  electron.ipcMain.handle(IPC_CHANNELS.PROJECTS_GET_METRICS, handleGetProjectMetrics);
}
function registerShellHandlers() {
  electron.ipcMain.handle(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, async (_, url) => {
    try {
      if (typeof url !== "string") {
        return { success: false, error: "Invalid URL" };
      }
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { success: false, error: "Only http/https URLs are allowed" };
      }
      await electron.shell.openExternal(url);
      return { success: true, data: void 0 };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : "Failed to open URL" };
    }
  });
}
function getPhasesWithProgress(projectId) {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT
      p.id,
      p.project_id   AS projectId,
      p.name,
      p.description,
      p.order_index  AS orderIndex,
      p.created_at   AS createdAt,
      COUNT(vip.item_id)                                   AS total,
      COALESCE(SUM(CASE WHEN vi.status = 'ok' THEN 1 ELSE 0 END), 0) AS ok
    FROM validation_phases p
    LEFT JOIN validation_item_phases vip ON vip.phase_id = p.id
    LEFT JOIN validation_items vi        ON vi.id = vip.item_id
    WHERE p.project_id = ?
    GROUP BY p.id
    ORDER BY p.order_index ASC
  `);
  return stmt.all(projectId);
}
function getPhaseWithItems(phaseId) {
  const db2 = getDb();
  const stmt = db2.prepare(`
    SELECT
      vi.id,
      vi.project_id   AS projectId,
      vi.text,
      vi.status,
      vi.criticality,
      vi.notes,
      vi.validated_at AS validatedAt,
      vi.created_at   AS createdAt
    FROM validation_items vi
    INNER JOIN validation_item_phases vip ON vip.item_id = vi.id
    WHERE vip.phase_id = ?
    ORDER BY vip.order_index ASC
  `);
  return stmt.all(phaseId);
}
function createPhase(projectId, name, description) {
  if (!name || name.trim() === "") throw new Error("Phase name cannot be empty");
  const db2 = getDb();
  const id = crypto$1.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  const maxRow = db2.prepare("SELECT COALESCE(MAX(order_index), -1) AS max FROM validation_phases WHERE project_id = ?").get(projectId);
  const order_index = maxRow.max + 1;
  db2.prepare(`
    INSERT INTO validation_phases (id, project_id, name, description, order_index, created_at)
    VALUES (@id, @project_id, @name, @description, @order_index, @created_at)
  `).run({ id, project_id: projectId, name, description: description ?? null, order_index, created_at });
  return getPhaseById(id);
}
function updatePhase(id, patch) {
  const db2 = getDb();
  const allowed = ["name", "description"];
  const fields = allowed.filter((k) => k in patch && patch[k] !== void 0).map((k) => `${k} = @${k}`).join(", ");
  if (!fields) return getPhaseById(id);
  db2.prepare(`UPDATE validation_phases SET ${fields} WHERE id = @id`).run({ id, ...patch });
  return getPhaseById(id);
}
function deletePhase(id) {
  const db2 = getDb();
  db2.prepare("DELETE FROM validation_phases WHERE id = ?").run(id);
}
function reorderPhases(projectId, orderedIds) {
  const db2 = getDb();
  const existingRows = db2.prepare("SELECT id FROM validation_phases WHERE project_id = ?").all(projectId);
  if (orderedIds.length !== existingRows.length) {
    throw new Error(
      `reorderPhases: expected ${existingRows.length} phase IDs but got ${orderedIds.length}`
    );
  }
  const existingIds = new Set(existingRows.map((r) => r.id));
  for (const id of orderedIds) {
    if (!existingIds.has(id)) {
      throw new Error(`reorderPhases: phase ID "${id}" does not belong to project "${projectId}"`);
    }
  }
  const update = db2.prepare(
    "UPDATE validation_phases SET order_index = @order_index WHERE id = @id AND project_id = @project_id"
  );
  const tx = db2.transaction((ids) => {
    ids.forEach((phaseId, index) => {
      update.run({ order_index: index, id: phaseId, project_id: projectId });
    });
  });
  tx(orderedIds);
}
function createItem(projectId, text, criticality = "normal") {
  if (!text || text.trim() === "") throw new Error("Item text cannot be empty");
  const db2 = getDb();
  const id = crypto$1.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(`
    INSERT INTO validation_items (id, project_id, text, status, criticality, created_at)
    VALUES (@id, @project_id, @text, 'pending', @criticality, @created_at)
  `).run({ id, project_id: projectId, text, criticality, created_at });
  return getItemById(id);
}
function addItemToPhase(itemId, phaseId, orderIndex) {
  const db2 = getDb();
  let idx = orderIndex;
  if (idx === void 0) {
    const maxRow = db2.prepare(
      "SELECT COALESCE(MAX(order_index), -1) AS max FROM validation_item_phases WHERE phase_id = ?"
    ).get(phaseId);
    idx = maxRow.max + 1;
  }
  db2.prepare(`
    INSERT INTO validation_item_phases (item_id, phase_id, order_index)
    VALUES (@item_id, @phase_id, @order_index)
  `).run({ item_id: itemId, phase_id: phaseId, order_index: idx });
}
function updateItemStatus(id, status, notes) {
  const db2 = getDb();
  const resolvedStatuses = ["ok", "broken", "partial"];
  const validated_at = resolvedStatuses.includes(status) ? (/* @__PURE__ */ new Date()).toISOString() : null;
  const notesClause = notes !== void 0 ? ", notes = @notes" : "";
  db2.prepare(
    `UPDATE validation_items SET status = @status, validated_at = @validated_at${notesClause} WHERE id = @id`
  ).run({ id, status, validated_at, ...notes !== void 0 ? { notes } : {} });
  return getItemById(id);
}
function updateItem(id, patch) {
  const db2 = getDb();
  const allowed = ["text", "criticality"];
  const fields = allowed.filter((k) => k in patch && patch[k] !== void 0).map((k) => `${k} = @${k}`).join(", ");
  if (!fields) return getItemById(id);
  db2.prepare(`UPDATE validation_items SET ${fields} WHERE id = @id`).run({ id, ...patch });
  return getItemById(id);
}
function removeItemFromPhase(itemId, phaseId) {
  const db2 = getDb();
  db2.prepare(
    "DELETE FROM validation_item_phases WHERE item_id = ? AND phase_id = ?"
  ).run(itemId, phaseId);
}
function deleteItem(id) {
  const db2 = getDb();
  db2.prepare("DELETE FROM validation_items WHERE id = ?").run(id);
}
function getValidationSummary(projectId) {
  const db2 = getDb();
  const row = db2.prepare(`
    SELECT
      COUNT(*)                                                              AS total,
      COALESCE(SUM(CASE WHEN status = 'ok'          THEN 1 ELSE 0 END), 0) AS ok,
      COALESCE(SUM(CASE WHEN status = 'broken'      THEN 1 ELSE 0 END), 0) AS broken,
      COALESCE(SUM(CASE WHEN status = 'partial'     THEN 1 ELSE 0 END), 0) AS partial,
      COALESCE(SUM(CASE WHEN status = 'unvalidated' THEN 1 ELSE 0 END), 0) AS unvalidated,
      COALESCE(SUM(CASE WHEN criticality = 'critical' AND status IN ('pending','broken') THEN 1 ELSE 0 END), 0) AS criticalPending
    FROM validation_items
    WHERE project_id = ?
  `).get(projectId);
  return row;
}
function getPhaseById(id) {
  const db2 = getDb();
  const row = db2.prepare(`
    SELECT
      id,
      project_id  AS projectId,
      name,
      description,
      order_index AS orderIndex,
      created_at  AS createdAt
    FROM validation_phases WHERE id = ?
  `).get(id);
  return row ?? null;
}
function getItemById(id) {
  const db2 = getDb();
  const row = db2.prepare(`
    SELECT
      id,
      project_id   AS projectId,
      text,
      status,
      criticality,
      notes,
      validated_at AS validatedAt,
      created_at   AS createdAt
    FROM validation_items WHERE id = ?
  `).get(id);
  return row ?? null;
}
const VALID_STATUSES = ["pending", "ok", "broken", "partial", "unvalidated"];
const VALID_CRITICALITIES = ["critical", "high", "normal", "low"];
function registerValidationIpc(ipcMainInstance) {
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_GET_PHASES,
    (_, projectId) => safeHandle(() => getPhasesWithProgress(projectId))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_GET_PHASE_ITEMS,
    (_, phaseId) => safeHandle(() => getPhaseWithItems(phaseId))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_CREATE_PHASE,
    (_, projectId, name, description) => safeHandle(() => {
      if (!name || name.trim() === "") throw new Error("Phase name cannot be empty");
      return createPhase(projectId, name, description);
    })
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_UPDATE_PHASE,
    (_, id, patch) => safeHandle(() => updatePhase(id, patch))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_DELETE_PHASE,
    (_, id) => safeHandle(() => deletePhase(id))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_REORDER_PHASES,
    (_, projectId, orderedIds) => safeHandle(() => reorderPhases(projectId, orderedIds))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_CREATE_ITEM,
    (_, projectId, text, criticality, phaseId) => safeHandle(() => {
      if (!text || text.trim() === "") throw new Error("Item text cannot be empty");
      if (criticality !== void 0 && !VALID_CRITICALITIES.includes(criticality)) {
        throw new Error(`Invalid criticality: ${criticality}`);
      }
      const db2 = getDb();
      return db2.transaction(() => {
        const item = createItem(projectId, text, criticality);
        addItemToPhase(item.id, phaseId);
        return item;
      })();
    })
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_UPDATE_ITEM_STATUS,
    (_, id, status, notes) => safeHandle(() => {
      if (!VALID_STATUSES.includes(status)) throw new Error(`Invalid status: ${status}`);
      return updateItemStatus(id, status, notes);
    })
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_UPDATE_ITEM,
    (_, id, patch) => safeHandle(() => {
      if (patch.criticality !== void 0 && !VALID_CRITICALITIES.includes(patch.criticality)) {
        throw new Error(`Invalid criticality: ${patch.criticality}`);
      }
      return updateItem(id, patch);
    })
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_REMOVE_ITEM_FROM_PHASE,
    (_, itemId, phaseId) => safeHandle(() => removeItemFromPhase(itemId, phaseId))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_DELETE_ITEM,
    (_, id) => safeHandle(() => deleteItem(id))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_GET_SUMMARY,
    (_, projectId) => safeHandle(() => getValidationSummary(projectId))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_IMPORT_JSON,
    (_, payload) => safeHandle(() => {
      const db2 = getDb();
      const { projectId, phases, mode } = payload;
      const tx = db2.transaction(() => {
        if (mode === "replace") {
          db2.prepare("DELETE FROM validation_items WHERE project_id = ?").run(projectId);
          db2.prepare("DELETE FROM validation_phases WHERE project_id = ?").run(projectId);
        }
        let createdPhases = 0;
        let createdItems = 0;
        for (const phaseData of phases) {
          const phase = createPhase(projectId, phaseData.name, phaseData.description);
          createdPhases++;
          for (const itemData of phaseData.items) {
            const criticality = itemData.criticality ?? "normal";
            const item = createItem(projectId, itemData.text, criticality);
            addItemToPhase(item.id, phase.id);
            createdItems++;
          }
        }
        return { createdPhases, createdItems };
      });
      return tx();
    })
  );
}
function listTemplates() {
  const db2 = getDb();
  const rows = db2.prepare(`SELECT id, name, description, created_at AS createdAt FROM validation_templates ORDER BY created_at DESC`).all();
  return rows;
}
function getTemplateWithPhases(templateId) {
  const db2 = getDb();
  const template = db2.prepare(`SELECT id, name, description, created_at AS createdAt FROM validation_templates WHERE id = ?`).get(templateId);
  if (!template) return null;
  const phases = db2.prepare(`
      SELECT id, template_id AS templateId, name, description, order_index AS orderIndex
      FROM template_phases
      WHERE template_id = ?
      ORDER BY order_index ASC
    `).all(templateId);
  const phaseIds = phases.map((p) => p.id);
  const allItems = phaseIds.length > 0 ? db2.prepare(
    `SELECT id, phase_id AS phaseId, text, criticality
             FROM template_items
             WHERE phase_id IN (${phaseIds.map(() => "?").join(",")})
             ORDER BY rowid ASC`
  ).all(...phaseIds) : [];
  const itemsByPhase = /* @__PURE__ */ new Map();
  for (const item of allItems) {
    const list = itemsByPhase.get(item.phaseId) ?? [];
    list.push(item);
    itemsByPhase.set(item.phaseId, list);
  }
  return {
    ...template,
    phases: phases.map((p) => ({
      ...p,
      items: itemsByPhase.get(p.id) ?? []
    }))
  };
}
function createTemplate(name, description) {
  if (!name || name.trim() === "") throw new Error("Template name cannot be empty");
  const db2 = getDb();
  const id = crypto$1.randomUUID();
  const created_at = (/* @__PURE__ */ new Date()).toISOString();
  db2.prepare(
    `INSERT INTO validation_templates (id, name, description, created_at) VALUES (?, ?, ?, ?)`
  ).run(id, name, description ?? null, created_at);
  return id;
}
function deleteTemplate(templateId) {
  const db2 = getDb();
  db2.prepare(`DELETE FROM validation_templates WHERE id = ?`).run(templateId);
}
function saveTemplateFromProject(projectId, templateName, description) {
  const db2 = getDb();
  const tx = db2.transaction(() => {
    const templateId = crypto$1.randomUUID();
    const created_at = (/* @__PURE__ */ new Date()).toISOString();
    db2.prepare(
      `INSERT INTO validation_templates (id, name, description, created_at) VALUES (?, ?, ?, ?)`
    ).run(templateId, templateName, description ?? null, created_at);
    const phases = db2.prepare(
      `SELECT id, name, description, order_index FROM validation_phases WHERE project_id = ? ORDER BY order_index ASC`
    ).all(projectId);
    for (const phase of phases) {
      const tPhaseId = crypto$1.randomUUID();
      db2.prepare(
        `INSERT INTO template_phases (id, template_id, name, description, order_index, created_at) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(tPhaseId, templateId, phase.name, phase.description, phase.order_index, created_at);
      const items = db2.prepare(
        `SELECT vi.text, vi.criticality
           FROM validation_items vi
           INNER JOIN validation_item_phases vip ON vip.item_id = vi.id
           WHERE vip.phase_id = ?
           ORDER BY vip.order_index ASC`
      ).all(phase.id);
      for (const item of items) {
        const tItemId = crypto$1.randomUUID();
        db2.prepare(
          `INSERT INTO template_items (id, phase_id, text, criticality, created_at) VALUES (?, ?, ?, ?, ?)`
        ).run(tItemId, tPhaseId, item.text, item.criticality, created_at);
      }
    }
    return templateId;
  });
  return tx();
}
function applyTemplate(projectId, templateId, mode) {
  const db2 = getDb();
  const tx = db2.transaction(() => {
    if (mode === "replace") {
      db2.prepare(`DELETE FROM validation_items WHERE project_id = ?`).run(projectId);
      db2.prepare(`DELETE FROM validation_phases WHERE project_id = ?`).run(projectId);
    }
    const template = getTemplateWithPhases(templateId);
    if (!template) throw new Error(`Template not found: ${templateId}`);
    const maxRow = db2.prepare(
      `SELECT COALESCE(MAX(order_index), -1) AS max FROM validation_phases WHERE project_id = ?`
    ).get(projectId);
    let nextOrderIndex = maxRow.max + 1;
    let createdPhases = 0;
    let createdItems = 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    for (const tPhase of template.phases) {
      const phaseId = crypto$1.randomUUID();
      db2.prepare(
        `INSERT INTO validation_phases (id, project_id, name, description, order_index, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
      ).run(phaseId, projectId, tPhase.name, tPhase.description ?? null, nextOrderIndex, now);
      nextOrderIndex++;
      createdPhases++;
      let itemOrderIndex = 0;
      for (const tItem of tPhase.items) {
        const itemId = crypto$1.randomUUID();
        db2.prepare(
          `INSERT INTO validation_items (id, project_id, text, status, criticality, created_at)
             VALUES (?, ?, ?, 'pending', ?, ?)`
        ).run(itemId, projectId, tItem.text, tItem.criticality, now);
        db2.prepare(
          `INSERT INTO validation_item_phases (item_id, phase_id, order_index) VALUES (?, ?, ?)`
        ).run(itemId, phaseId, itemOrderIndex);
        itemOrderIndex++;
        createdItems++;
      }
    }
    return { createdPhases, createdItems };
  });
  return tx();
}
function registerValidationTemplatesIpc(ipcMainInstance) {
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_LIST,
    () => safeHandle(() => listTemplates())
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_GET,
    (_, templateId) => safeHandle(() => getTemplateWithPhases(templateId))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_CREATE,
    (_, name, description) => safeHandle(() => {
      if (!name || name.trim() === "") throw new Error("Template name cannot be empty");
      return createTemplate(name, description);
    })
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_DELETE,
    (_, templateId) => safeHandle(() => deleteTemplate(templateId))
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_SAVE_FROM_PROJECT,
    (_, projectId, name, description) => safeHandle(() => {
      if (!name || name.trim() === "") throw new Error("Template name cannot be empty");
      return saveTemplateFromProject(projectId, name, description);
    })
  );
  ipcMainInstance.handle(
    IPC_CHANNELS.VALIDATION_TEMPLATES_APPLY,
    (_, projectId, templateId, mode) => safeHandle(() => {
      if (mode !== "append" && mode !== "replace") {
        throw new Error(`Invalid mode: ${mode}. Must be 'append' or 'replace'.`);
      }
      return applyTemplate(projectId, templateId, mode);
    })
  );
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
  registerGitHubProjectsHandlers();
  registerProjectsHandlers();
  registerShellHandlers();
  registerValidationIpc(electron.ipcMain);
  registerValidationTemplatesIpc(electron.ipcMain);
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
