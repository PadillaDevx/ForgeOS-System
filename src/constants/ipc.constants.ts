/**
 * @file ipc.constants.ts
 * @description IPC channel name constants for all main ↔ renderer communications.
 * These constants ensure consistent channel naming across the application.
 */

export const IPC_CHANNELS = {
    // Authentication
    AUTH_START_DEVICE_FLOW: 'auth:start-device-flow',
    AUTH_POLL_DEVICE_FLOW: 'auth:poll-device-flow',
    AUTH_SAVE_TOKEN: 'auth:save-token',
    AUTH_LOAD_TOKEN: 'auth:load-token',
    AUTH_LOGOUT: 'auth:logout',

    // Work Sessions
    SESSIONS_CREATE: 'sessions:create',
    SESSIONS_UPDATE: 'sessions:update',
    SESSIONS_GET_ALL: 'sessions:get-all',
    SESSIONS_GET_BY_REPO: 'sessions:get-by-repo',
    SESSIONS_GET_ACTIVE: 'sessions:get-active',
    SESSIONS_GET_BY_PROJECT: 'sessions:get-by-project',
    SESSIONS_DELETE: 'sessions:delete',
    SESSIONS_CLEAR_ALL: 'sessions:clear-all',

    // Checklist Items
    CHECKLIST_GET: 'checklist:get',
    CHECKLIST_ADD: 'checklist:add',
    CHECKLIST_TOGGLE: 'checklist:toggle',
    CHECKLIST_DELETE: 'checklist:delete',

    // Checklist Templates
    TEMPLATES_GET: 'templates:get',
    TEMPLATES_CREATE: 'templates:create',
    TEMPLATES_GET_ITEMS: 'templates:get-items',
    TEMPLATES_DELETE: 'templates:delete',
    TEMPLATES_ADD_ITEM: 'templates:add-item',

    // Session Notes
    NOTES_GET: 'notes:get',
    NOTES_UPSERT: 'notes:upsert',

    // GitHub API
    GITHUB_GET_REPOS: 'github:get-repos',
    GITHUB_GET_ISSUES: 'github:get-issues',
    GITHUB_GET_USER: 'github:get-user',

    // Metrics
    METRICS_GET_ALL: 'metrics:get-all',

    // Multi-user profile management
    AUTH_LIST_PROFILES: 'auth:list-profiles',
    AUTH_SWITCH_PROFILE: 'auth:switch-profile',
    AUTH_DELETE_PROFILE: 'auth:delete-profile',

    // Projects
    PROJECTS_LIST: 'projects:list',
    PROJECTS_GET_BY_ID: 'projects:get-by-id',
    PROJECTS_CREATE: 'projects:create',
    PROJECTS_UPDATE: 'projects:update',
    PROJECTS_ARCHIVE: 'projects:archive',
    PROJECTS_DELETE: 'projects:delete',
    PROJECTS_GET_METRICS: 'projects:get-metrics',

    // GitHub Projects v2 (GraphQL)
    GITHUB_GET_PROJECTS: 'github:get-projects',
    GITHUB_CREATE_PROJECT: 'github:create-project',
    GITHUB_CLOSE_PROJECT: 'github:close-project',
    GITHUB_REOPEN_PROJECT: 'github:reopen-project',
    GITHUB_GET_PROJECT_ITEMS: 'github:get-project-items',
    GITHUB_UPDATE_PROJECT_ITEM_STATUS: 'github:update-project-item-status',

    // Shell utilities
    SHELL_OPEN_EXTERNAL: 'shell:open-external',

    // Validation
    VALIDATION_GET_PHASES: 'validation:get-phases',
    VALIDATION_GET_PHASE_ITEMS: 'validation:get-phase-items',
    VALIDATION_CREATE_PHASE: 'validation:create-phase',
    VALIDATION_UPDATE_PHASE: 'validation:update-phase',
    VALIDATION_DELETE_PHASE: 'validation:delete-phase',
    VALIDATION_REORDER_PHASES: 'validation:reorder-phases',
    VALIDATION_CREATE_ITEM: 'validation:create-item',
    VALIDATION_UPDATE_ITEM_STATUS: 'validation:update-item-status',
    VALIDATION_UPDATE_ITEM: 'validation:update-item',
    VALIDATION_REMOVE_ITEM_FROM_PHASE: 'validation:remove-item-from-phase',
    VALIDATION_DELETE_ITEM: 'validation:delete-item',
    VALIDATION_GET_SUMMARY: 'validation:get-summary',
    VALIDATION_IMPORT_JSON: 'validation:import-json',

    // Validation Templates
    VALIDATION_TEMPLATES_LIST: 'validation-templates:list',
    VALIDATION_TEMPLATES_GET: 'validation-templates:get',
    VALIDATION_TEMPLATES_CREATE: 'validation-templates:create',
    VALIDATION_TEMPLATES_DELETE: 'validation-templates:delete',
    VALIDATION_TEMPLATES_SAVE_FROM_PROJECT: 'validation-templates:save-from-project',
    VALIDATION_TEMPLATES_APPLY: 'validation-templates:apply',

    // Project Notes
    PROJECT_NOTES_LIST: 'project-notes:list',
    PROJECT_NOTES_CREATE: 'project-notes:create',
    PROJECT_NOTES_UPDATE: 'project-notes:update',
    PROJECT_NOTES_DELETE: 'project-notes:delete',

    // Project History
    PROJECTS_GET_MONTHLY_HISTORY: 'projects:get-monthly-history',
    PROJECTS_GET_DAILY_FOR_MONTH: 'projects:get-daily-for-month',

    // GitHub Notifications
    GITHUB_GET_NOTIFICATIONS: 'github:get-notifications',
    GITHUB_MARK_ALL_NOTIFICATIONS_READ: 'github:mark-all-notifications-read',

    // AI Command Center
    AI_GET_PROVIDERS: 'ai:get-providers',
    AI_GET_USAGE: 'ai:get-usage',
    AI_GET_KEY: 'ai:get-key',
    CLAUDE_USAGE_GET: 'claude:usage-get',
    CLAUDE_USAGE_UPDATED: 'claude:usage-updated',
    AI_CLAUDE_CHAT: 'ai:claude-chat',
    AI_SAVE_KEY: 'ai:save-key',
    AI_DELETE_KEY: 'ai:delete-key',
    AI_LOAD_ALL_KEYS: 'ai:load-all-keys',
    AI_SAVE_PROVIDER_CONFIG: 'ai:save-provider-config',
    AI_LOAD_PROVIDER_CONFIG: 'ai:load-provider-config',

    // Auto-updater
    UPDATER_EVENT: 'updater:event',
    UPDATER_CHECK: 'updater:check',
    UPDATER_QUIT_AND_INSTALL: 'updater:quit-and-install',

    // App metadata
    APP_GET_VERSION: 'app:get-version',

    // File handler (text file upload for AI context)
    FILE_READ_TEXT: 'file:read-text',
    FILE_OPEN_DIALOG: 'file:open-dialog',
} as const

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]
