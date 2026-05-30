# AI Provider System — Architecture & Extension Guide

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Adding a New Provider](#adding-a-new-provider)
3. [Current Providers](#current-providers)
4. [IPC Channels Reference](#ipc-channels-reference)
5. [Security Notes](#security-notes)

---

## Architecture Overview

The AI provider system uses a **registry pattern** to decouple provider implementations from the UI and the main process logic. There are three main layers:

```
Renderer (React)
    └── UI Components (src/pages/AI/)
            │
            │  IPC (contextBridge)
            ▼
Main Process (Electron)
    └── ai.ipc.ts  ──►  ai-providers/*.fetch.ts
            │                  (HTTP calls to provider APIs)
            │
    (static PROVIDERS catalog + encrypted key storage)

Renderer Service Layer
    └── src/services/ai/
            ├── ai-provider.interface.ts   — AIProvider contract
            ├── ai-registry.ts             — plugin container (Map-based)
            ├── openai.provider.ts         — active provider
            ├── minimax.provider.ts        — active provider
            ├── claude.provider.ts         — stub
            ├── gemini.provider.ts         — stub
            └── copilot.provider.ts        — stub
```

### The Registry (`ai-registry.ts`)

`ai-registry.ts` is a **singleton plugin container** backed by a `Map<string, AIProvider>`. It exposes three functions:

| Function | Description |
|---|---|
| `registerProvider(provider)` | Adds or replaces a provider by `id` |
| `getProvider(id)` | Returns a single provider by `id`, or `undefined` |
| `getProviders()` | Returns all registered providers as an array |

**Auto-registration on import:** Each provider file calls `registerProvider(new XxxProvider())` at module level, so importing the file is enough to register it — no central manifest needed.

> The registry exists in the **renderer process** and holds class instances used for type metadata only. All actual API calls (usage fetching, key testing) are executed in the **main process** via IPC to avoid CORS restrictions and to keep API keys away from the renderer context.

### The Interface (`AIProvider`)

Every provider must implement:

```typescript
interface AIProvider {
    id: string                             // unique, lowercase, no spaces
    name: string                           // display name
    connected: boolean                     // has a configured API key
    isStub?: boolean                       // true → no live API available yet
    officialDashboardUrl?: string          // used by UI for stub "open dashboard" links
    getUsage(): Promise<UsageData>
    connect(apiKey: string): Promise<void>
    disconnect(): Promise<void>
    testConnection(apiKey: string): Promise<boolean>
}
```

For active providers, `getUsage()`, `connect()`, `disconnect()`, and `testConnection()` are intentionally **no-ops in the renderer** — the real implementations live in the main process (`ai.ipc.ts` + `ai-providers/*.fetch.ts`). This keeps API keys in the privileged context only.

### Data Flow for Usage Fetching

```
UI requests usage
    │
    ▼
ipcRenderer.invoke('ai:get-usage', providerId)
    │
    ▼
ai.ipc.ts → loadKeys(login) → decrypt with safeStorage
    │
    ▼
openai.fetch.ts / minimax.fetch.ts → HTTP call to provider API
    │
    ▼
UsageData object returned to renderer
```

---

## Adding a New Provider

Follow these steps to integrate a new AI provider. A **stub** provider (no public usage API) requires steps 1–4 only. A **full** provider requires all steps.

### Step 1 — Create the provider class in `src/services/ai/`

Create `src/services/ai/<name>.provider.ts`:

```typescript
import { type AIProvider, type UsageData, ProviderNotSupportedError } from './ai-provider.interface'
import { registerProvider } from './ai-registry'

export class MyProvider implements AIProvider {
    readonly id = 'myprovider'           // must be unique, lowercase
    readonly name = 'My Provider'
    connected = false
    readonly isStub = false              // set true if no usage API exists yet

    async getUsage(): Promise<UsageData> {
        throw new ProviderNotSupportedError()  // renderer never calls this directly
    }

    async connect(_apiKey: string): Promise<void> { }    // no-op in renderer
    async disconnect(): Promise<void> { }                 // no-op in renderer

    async testConnection(_apiKey: string): Promise<boolean> {
        throw new ProviderNotSupportedError()             // handled in main process
    }
}

// Auto-register on import
registerProvider(new MyProvider())
```

> For stubs, set `isStub = true` and add `readonly officialDashboardUrl = 'https://...'`.

### Step 2 — Import the provider where providers are initialized

Add the import to the file that bootstraps the registry (the AI page or a shared init module):

```typescript
import 'src/services/ai/myprovider.provider'
```

### Step 3 — Create a fetch function in `electron/ipc/ai-providers/`

Create `electron/ipc/ai-providers/myprovider.fetch.ts`:

```typescript
import type { UsageData } from '../../../src/services/ai/ai-provider.interface'

export async function fetchMyProviderUsage(apiKey: string): Promise<UsageData> {
    const lastSync = new Date().toISOString()
    const base: UsageData = {
        providerName: 'My Provider',
        percentageUsed: 0,
        used: 0,
        limit: 0,
        remaining: 0,
        unit: 'tokens',  // or 'usd' / 'requests'
        lastSync,
    }

    try {
        const response = await fetch('https://api.myprovider.com/v1/usage', {
            headers: { Authorization: `Bearer ${apiKey}` },
        })
        if (!response.ok) {
            return { ...base, error: `HTTP ${response.status}: ${response.statusText}` }
        }
        const data = await response.json()
        return {
            ...base,
            used: data.used,
            limit: data.limit,
            remaining: data.remaining,
            percentageUsed: Math.round((data.used / data.limit) * 100),
        }
    } catch (err) {
        return { ...base, error: err instanceof Error ? err.message : 'Unknown error' }
    }
}
```

> Always return a valid `UsageData` object on errors — never throw. The `error` field surfaces the message to the UI.

### Step 4 — Add the provider entry to the static catalog in `ai.ipc.ts`

In `electron/ipc/ai.ipc.ts`, add an entry to the `PROVIDERS` array:

```typescript
const PROVIDERS: ProviderMetadata[] = [
    // ... existing providers ...
    { id: 'myprovider', name: 'My Provider', isStub: false },
    // For stubs:
    // { id: 'myprovider', name: 'My Provider', isStub: true, officialDashboardUrl: 'https://...' },
]
```

### Step 5 — Wire the fetch function in the `AI_GET_USAGE` handler

In `ai.ipc.ts`, import the fetch function and add a case to the usage handler:

```typescript
import { fetchMyProviderUsage } from './ai-providers/myprovider.fetch'

// Inside the AI_GET_USAGE safeHandle callback:
if (id === 'myprovider') return fetchMyProviderUsage(apiKey)
```

### Step 6 — (Optional) Wire the `AI_TEST_CONNECTION` handler

If the provider exposes a lightweight endpoint for key validation, add a case to the `AI_TEST_CONNECTION` handler in `ai.ipc.ts`:

```typescript
if (id === 'myprovider') {
    const res = await fetch('https://api.myprovider.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
    })
    return res.ok
}
```

---

## Current Providers

| Provider | ID | Status | Usage Unit | Official Dashboard |
|---|---|---|---|---|
| OpenAI | `openai` | **Active** | USD (billing) | [platform.openai.com](https://platform.openai.com) |
| MiniMax | `minimax` | **Active** | Tokens | [minimax.io](https://www.minimax.io) |
| Claude (Anthropic) | `claude` | Stub | — | [console.anthropic.com](https://console.anthropic.com) |
| Gemini (Google) | `gemini` | Stub | — | [aistudio.google.com](https://aistudio.google.com) |
| GitHub Copilot | `copilot` | Stub | — | [github.com/settings/copilot](https://github.com/settings/copilot) |

**Active** — live API integration with usage fetching and key validation.  
**Stub** — rendered as a "Coming Soon" card in the UI; no public usage API available from the provider at this time.

### OpenAI — Implementation Details

- **Usage endpoint:** `GET https://api.openai.com/v1/dashboard/billing/usage?start_date=YYYY-MM-01&end_date=YYYY-MM-DD`
- **Auth:** `Authorization: Bearer <apiKey>`
- **Data mapping:** `total_usage` (in cents) ÷ 100 → USD
- **Connection test:** `GET https://api.openai.com/v1/models` — validates key by listing models

### MiniMax — Implementation Details

- **Usage endpoint:** `GET https://www.minimax.io/v1/token_plan/remains`
- **Auth:** `Authorization: Bearer <apiKey>`
- **Data mapping:** `total_tokens`, `used_tokens`, `remain_tokens` → `UsageData`
- **Connection test:** Calls `fetchMiniMaxUsage()` and returns `true` when `error` is absent

---

## IPC Channels Reference

All AI IPC channels are defined in `src/constants/ipc.constants.ts` under `IPC_CHANNELS`.

| Constant | Channel | Direction | Description |
|---|---|---|---|
| `AI_GET_PROVIDERS` | `ai:get-providers` | renderer → main | Returns the static `ProviderMetadata[]` catalog |
| `AI_GET_USAGE` | `ai:get-usage` | renderer → main | Fetches live usage for a given provider ID |
| `AI_TEST_CONNECTION` | `ai:test-connection` | renderer → main | Tests an API key before saving it |
| `AI_SAVE_KEY` | `ai:save-key` | renderer → main | Encrypts and persists an API key for the active profile |
| `AI_LOAD_KEY` | `ai:load-key` | renderer → main | Returns the decrypted API key for a given provider |
| `AI_DELETE_KEY` | `ai:delete-key` | renderer → main | Removes the stored key for a given provider |
| `AI_LOAD_ALL_KEYS` | `ai:load-all-keys` | renderer → main | Returns `Record<providerId, boolean>` — presence flags, never the keys themselves |

All handlers are wrapped with `safeHandle<T>()` which normalises responses to `IpcResponse<T>` and prevents unhandled promise rejections from crashing the main process.

---

## Security Notes

### Key Encryption Flow

1. **Storage:** API keys are encrypted with Electron's [`safeStorage`](https://www.electronjs.org/docs/latest/api/safe-storage) API, which uses the OS-native credential store (Keychain on macOS, libsecret on Linux, DPAPI on Windows).
2. **Per-profile files:** Each GitHub account gets its own file: `ai-keys-<login>.enc` inside Electron's `userData` directory. Switching GitHub accounts automatically isolates keys.
3. **File format:** The map `{ [providerId]: apiKey }` is JSON-serialized, then encrypted as a binary buffer. The file is unreadable without the OS-native key.
4. **Never in Zustand:** API keys are **never stored in the Zustand store or in React state**. The renderer only receives boolean presence flags (`AI_LOAD_ALL_KEYS`). The plaintext key is returned once via `AI_LOAD_KEY` exclusively for display (e.g., showing a masked value) and is never cached.
5. **Main-process-only execution:** All calls to provider APIs are made in the main process. The renderer never holds a plaintext API key beyond the brief moment the user types it into the input field.
6. **No logging:** `safeHandle` catches and returns errors without logging sensitive payloads.

### Summary

```
User types API key in UI
    │
    ▼  IPC: ai:save-key
Main process: safeStorage.encryptString(JSON.stringify(keys))
    │
    ▼
Written to: userData/ai-keys-<login>.enc  (binary, OS-encrypted)

                        ┌─── NEVER reaches Zustand
                        ├─── NEVER logged
                        └─── NEVER sent to renderer as plaintext
                             (only presence boolean via ai:load-all-keys)
```
