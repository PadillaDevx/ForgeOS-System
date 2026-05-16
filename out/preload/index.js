"use strict";
const electron = require("electron");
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
const api = {
  // Authentication
  startDeviceFlow: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_START_DEVICE_FLOW),
  pollDeviceFlow: (deviceCode) => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_POLL_DEVICE_FLOW, deviceCode),
  saveToken: (token, login) => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_SAVE_TOKEN, token, login),
  loadToken: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOAD_TOKEN),
  logout: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGOUT),
  listProfiles: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_LIST_PROFILES),
  switchProfile: (login) => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_SWITCH_PROFILE, login),
  deleteProfile: (login) => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_DELETE_PROFILE, login),
  // Work Sessions
  createSession: (data) => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_CREATE, data),
  updateSession: (id, data) => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_UPDATE, id, data),
  getAllSessions: () => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_ALL),
  getSessionsByRepo: (repoName) => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_BY_REPO, repoName),
  getActiveSession: () => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_ACTIVE),
  getSessionsByProject: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_GET_BY_PROJECT, projectId),
  deleteSession: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_DELETE, id),
  clearAllSessions: () => electron.ipcRenderer.invoke(IPC_CHANNELS.SESSIONS_CLEAR_ALL),
  // Checklist Items
  getChecklist: (sessionId) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_GET, sessionId),
  addChecklistItem: (sessionId, text) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_ADD, sessionId, text),
  toggleChecklistItem: (id, checked) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_TOGGLE, id, checked),
  deleteChecklistItem: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHECKLIST_DELETE, id),
  // Checklist Templates
  getTemplates: () => electron.ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_GET),
  createTemplate: (name) => electron.ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_CREATE, name),
  getTemplateItems: (templateId) => electron.ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_GET_ITEMS, templateId),
  deleteTemplate: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_DELETE, id),
  addTemplateItem: (templateId, text, position) => electron.ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_ADD_ITEM, templateId, text, position),
  // Session Notes
  getNote: (sessionId) => electron.ipcRenderer.invoke(IPC_CHANNELS.NOTES_GET, sessionId),
  upsertNote: (sessionId, content) => electron.ipcRenderer.invoke(IPC_CHANNELS.NOTES_UPSERT, sessionId, content),
  // GitHub API
  getRepos: () => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_REPOS),
  getIssues: (owner, repo) => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_ISSUES, owner, repo),
  getGitHubUser: () => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_USER),
  getGitHubProjects: () => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_PROJECTS),
  createGitHubProject: (title, description) => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_CREATE_PROJECT, title, description),
  closeGitHubProject: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_CLOSE_PROJECT, projectId),
  reopenGitHubProject: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_REOPEN_PROJECT, projectId),
  getGitHubProjectItems: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_PROJECT_ITEMS, projectId),
  updateGitHubProjectItemStatus: (projectId, itemId, fieldId, optionId) => electron.ipcRenderer.invoke(IPC_CHANNELS.GITHUB_UPDATE_PROJECT_ITEM_STATUS, projectId, itemId, fieldId, optionId),
  // Metrics
  getAllMetrics: () => electron.ipcRenderer.invoke(IPC_CHANNELS.METRICS_GET_ALL),
  // Projects
  listProjects: () => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_LIST),
  getProjectById: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_BY_ID, id),
  createProject: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_CREATE, input),
  updateProject: (id, patch) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_UPDATE, id, patch),
  archiveProject: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_ARCHIVE, id),
  deleteProject: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_DELETE, id),
  getProjectMetrics: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_METRICS, projectId),
  // Shell utilities
  openExternal: (url) => electron.ipcRenderer.invoke(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, url),
  // Validation
  validationGetPhases: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_GET_PHASES, projectId),
  validationGetPhaseItems: (phaseId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_GET_PHASE_ITEMS, phaseId),
  validationCreatePhase: (projectId, name, description) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_CREATE_PHASE, projectId, name, description),
  validationUpdatePhase: (id, patch) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_UPDATE_PHASE, id, patch),
  validationDeletePhase: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_DELETE_PHASE, id),
  validationReorderPhases: (projectId, orderedIds) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_REORDER_PHASES, projectId, orderedIds),
  validationCreateItem: (projectId, text, criticality, phaseId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_CREATE_ITEM, projectId, text, criticality, phaseId),
  validationUpdateItemStatus: (id, status, notes) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_UPDATE_ITEM_STATUS, id, status, notes),
  validationUpdateItem: (id, patch) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_UPDATE_ITEM, id, patch),
  validationRemoveItemFromPhase: (itemId, phaseId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_REMOVE_ITEM_FROM_PHASE, itemId, phaseId),
  validationDeleteItem: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_DELETE_ITEM, id),
  validationGetSummary: (projectId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_GET_SUMMARY, projectId),
  validationImportJson: (payload) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_IMPORT_JSON, payload),
  // Validation Templates
  validationTemplatesList: () => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_LIST),
  validationTemplatesGet: (templateId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_GET, templateId),
  validationTemplatesCreate: (name, description) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_CREATE, name, description),
  validationTemplatesDelete: (templateId) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_DELETE, templateId),
  validationTemplatesSaveFromProject: (projectId, name, description) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_SAVE_FROM_PROJECT, projectId, name, description),
  validationTemplatesApply: (projectId, templateId, mode) => electron.ipcRenderer.invoke(IPC_CHANNELS.VALIDATION_TEMPLATES_APPLY, projectId, templateId, mode)
};
electron.contextBridge.exposeInMainWorld("electronAPI", api);
