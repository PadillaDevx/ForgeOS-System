# Plan
## Problem
The AI Command Center UI exists (`src/pages/AI/`) but shows no real data — all `ai.service.ts` functions are no-op stubs. The user needs real usage data (tokens consumed, reset date, remaining) for MiniMax (has a public API), while GitHub Copilot, ChatGPT Codex, and Claude Code are rendered as "Coming Soon" cards with links to their official dashboards (no individual-user public APIs exist for those).

## Solution
Rebuild the backend with minimal, honest scope: one real integration (MiniMax via IPC to main process), three static stub providers with `officialDashboardUrl`. API keys encrypted per GitHub profile using the existing `safeStorage` pattern. API keys never cross the IPC bridge to the renderer.

---

### Feature 1: Provider Catalog & Types
Create the shared type definitions and the static provider catalog used by both the renderer and main process sides.

  - [x] Create `src/services/ai/ai-types.ts`: define `UsageData` interface (providerName, percentageUsed, used, limit, remaining, unit: 'tokens'|'requests'|'usd', resetDate?, estimatedCost?, lastSync, error?), define `AIProviderMeta` interface (id, name, isStub, officialDashboardUrl?, accentColor, descriptionKey), define `ProviderNotSupportedError extends Error` with Spanish message. JSDoc in Spanish. < 50 lines.
  - [x] Create `src/services/ai/ai-providers.catalog.ts`: export `AI_PROVIDERS_CATALOG: AIProviderMeta[]` with 4 entries: minimax (isStub: false, accentColor: '#7c3aed'), copilot (isStub: true, officialDashboardUrl: 'https://github.com/settings/copilot/usage', accentColor: '#0969da'), codex (isStub: true, officialDashboardUrl: 'https://chatgpt.com/codex', accentColor: '#10a37f'), claude-code (isStub: true, officialDashboardUrl: 'https://console.anthropic.com/settings/usage', accentColor: '#d97706'). Each entry has a `descriptionKey` i18n key (e.g. 'ai.provider.minimax.description'). Export `getProviderById(id)` helper. JSDoc in Spanish. < 60 lines.
  - [x] Run TypeScript build check (`npx tsc --noEmit`). Fix any errors.
  - [ ] Commit

### Feature 2: Main Process IPC Layer
Implement the Electron main-process side: MiniMax HTTP fetch, ai.ipc.ts handler with encrypted key storage, IPC constants, preload exposure, and registration in main.ts.

  - [x] Add 5 AI channel constants to `src/constants/ipc.constants.ts` following the existing naming convention: `AI_GET_PROVIDERS`, `AI_GET_USAGE`, `AI_SAVE_KEY`, `AI_DELETE_KEY`, `AI_LOAD_ALL_KEYS` (values: 'ai:get-providers', 'ai:get-usage', 'ai:save-key', 'ai:delete-key', 'ai:load-all-keys').
  - [x] Create `electron/ipc/ai-providers/minimax.fetch.ts`: export `fetchMiniMaxUsage(apiKey: string): Promise<UsageData>`. Use Node fetch. Call `GET https://www.minimax.io/v1/token_plan/remains` with `Authorization: Bearer {apiKey}`. Define local `MiniMaxRemainsResponse` type for the JSON response. Map response fields to `UsageData` (total_tokens→limit, used_tokens→used, remain_tokens→remaining, percentageUsed calculated). unit: 'tokens'. lastSync: ISO timestamp. On 4xx/5xx: return UsageData with zeros and `error` field populated — never throw. Import UsageData via relative path `../../../src/services/ai/ai-types`. JSDoc in Spanish. < 100 lines.
  - [x] Create `electron/ipc/ai.ipc.ts`: export `registerAIHandlers(): void`. Read `electron/ipc/ipc.utils.ts` and `electron/ipc/auth.ipc.ts` first to understand the pattern. Implement 5 handlers using `ipcMain.handle()` + `safeHandle()`: (1) `AI_GET_PROVIDERS`: return AI_PROVIDERS_CATALOG from catalog. (2) `AI_GET_USAGE(id, login)`: load key from encrypted file → call minimax.fetch → return UsageData. If no key → error. If stub id → error. API key never returned to renderer. (3) `AI_SAVE_KEY(providerId, apiKey, login)`: read+decrypt `ai-keys-{login}.enc`, update entry, re-encrypt+write. (4) `AI_DELETE_KEY(providerId, login)`: read+decrypt, delete entry, re-encrypt+write (delete file if empty). (5) `AI_LOAD_ALL_KEYS(login)`: read+decrypt, return `Record<string, boolean>` (presence flags only). Private helpers: `getKeysFilePath(login)`, `readKeysFile(login)`, `writeKeysFile(login, keys)`. Import: app, safeStorage, ipcMain from electron; path, fs from node. JSDoc in Spanish. < 180 lines.
  - [x] Add `import { registerAIHandlers } from './ipc/ai.ipc'` and call `registerAIHandlers()` in `electron/main.ts`. Read main.ts first.
  - [x] Expose 5 AI methods in `electron/preload.ts` via contextBridge following the existing pattern. Read preload.ts first. Add: `getAIProviders`, `getAIUsage(id, login)`, `saveAIKey(providerId, apiKey, login)`, `deleteAIKey(providerId, login)`, `loadAllAIKeys(login)`. Update the ElectronAPI type declaration.
  - [x] Run TypeScript build check (`npx tsc --noEmit`). Fix any errors.
  - [ ] Commit

### Feature 3: Renderer Bridge & Service
Wire up the renderer-side service layer: update ipc.bridge.ts, rewrite ai.service.ts with real IPC calls, and fix ai.store.ts type imports.

  - [ ] Add 5 typed wrapper functions to `src/services/ipc.bridge.ts` for the new AI channels, following the exact pattern of existing wrappers. Read ipc.bridge.ts first to understand the pattern. Wrappers: `getAIProviders()`, `getAIUsage(id, login)`, `saveAIKey(providerId, apiKey, login)`, `deleteAIKey(providerId, login)`, `loadAllAIKeys(login)`. Update the ElectronAPI window type in the bridge file if needed.
  - [ ] Rewrite `src/services/ai.service.ts`: remove stubs, import UsageData and AIProviderMeta from `./ai/ai-types`. Export 5 functions calling ipc.bridge.ts wrappers: `getAIProviders()`, `getAIUsage(id, login)` — note signature change: receives `login` not `apiKey`, `saveAIKey(providerId, apiKey, login)`, `deleteAIKey(providerId, login)`, `loadAllAIKeys(login)`. Remove loadAIKey and testAIConnection. JSDoc in Spanish. < 80 lines.
  - [ ] Update `src/store/ai.store.ts`: change import of `UsageData` and `AIProviderMeta` to come from `../services/ai/ai-types` instead of the old stub location. Rest of store unchanged.
  - [ ] Run TypeScript build check (`npx tsc --noEmit`). Fix any errors.
  - [ ] Commit

### Feature 4: UI Adjustments
Fix UI components to match the new service signatures and use catalog data for colors/descriptions.

  - [ ] Update `src/pages/AI/AICenter.tsx`: remove all calls to `loadAIKey` (function no longer exists). The "Sincronizar todo" handler now calls `getAIUsage(id, login)` directly (no apiKey). Read the file first, understand all sync paths. Update individual sync handler on AIProviderCard too. No visual changes.
  - [ ] Update `src/pages/AI/components/AIConfigModal.tsx`: remove the "Probar conexión" button and all its logic (testAIConnection removed). Remove local state: isTestLoading, testResult. Simplify modal to: password input + show/hide toggle + Guardar button + Eliminar key button (if configured). Clean up unused t() calls for testConnection/connectionSuccess/connectionFailed keys. JSDoc in Spanish preserved.
  - [ ] Update `src/pages/AI/components/AIProviderCard.tsx`: read `provider.accentColor` from the catalog-provided prop instead of hardcoding per id. Ensure the accent bar and progress bar use `provider.accentColor`. Fallback to '#6b7280' if accentColor is undefined.
  - [ ] Update `src/pages/AI/components/AIProviderStubCard.tsx`: read description via `t(provider.descriptionKey as TranslationKey)` instead of hardcoded strings. Import TranslationKey if needed.
  - [ ] Run TypeScript build check (`npx tsc --noEmit`). Fix any errors.
  - [ ] Commit

### Feature 5: i18n & Documentation
Add provider description translation keys and create architecture documentation.

  - [ ] Add 4 new provider description keys to `src/i18n/translations.ts` — update both `TranslationKey` union type and both language objects (es/en): `ai.provider.minimax.description`, `ai.provider.copilot.description`, `ai.provider.codex.description`, `ai.provider.claudeCode.description`. Spanish/English values as specified in the DETAILED_PLAN.
  - [ ] Optionally remove unused keys from the `TranslationKey` union and translation objects if they are no longer referenced anywhere: `ai.configModal.testConnection`, `ai.configModal.connectionSuccess`, `ai.configModal.connectionFailed`. Search for usages first with grep before removing.
  - [ ] Create `docs/ai-providers.md` in English with: Architecture section (catalog pattern + IPC flow), Active providers section (MiniMax — how to get API key from minimax.io), Coming soon section (Copilot/Codex/Claude Code — why no public API), Adding a new provider guide (step-by-step: catalog entry + fetch file + handler case), Security section (safeStorage encryption, per-profile files, keys never reach renderer).
  - [ ] Run final TypeScript build check (`npx tsc --noEmit`). Verify 0 errors end-to-end.
  - [ ] Commit
