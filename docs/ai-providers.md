# AI Providers — ForgeOS

## Overview

The **AI Command Center** is a ForgeOS page that shows the developer's real-time AI tool usage:
tokens consumed, requests used, reset dates, and remaining quota. It covers the AI services
the developer actively uses day-to-day (MiniMax, GitHub Copilot, ChatGPT Codex, Claude Code).

Providers that expose a public individual-user usage API are rendered as **active cards** with
live data. Providers that have no such API are rendered as **stub cards** ("Coming soon") with
a direct link to their official usage dashboard.

---

## Architecture

### Security model

- API keys are stored exclusively in the **main process** (Node.js side of Electron).
- Keys are encrypted at rest with **Electron `safeStorage`** (OS keychain-backed AES encryption on macOS).
- The renderer process **never receives or sends API keys** over IPC. It only sends the GitHub
  `login` identifier so the main process knows which encrypted key file to read.
- If a provider API call fails, the error message surfaces in the UI without exposing the key.

### IPC flow

```
Renderer (React)
  └── ai.service.ts            # typed service functions
      └── ipc.bridge.ts        # getApi().xxx() wrapper
          └── preload.ts       # contextBridge.exposeInMainWorld
              └── ipcMain      # registered in electron/main.ts
                  └── ai.ipc.ts              # handler logic
                      ├── readKeysFile()     # decrypt ai-keys-{login}.enc
                      └── minimax.fetch.ts   # HTTP call to provider API
```

### Provider catalog

`src/services/ai/ai-providers.catalog.ts` is the single source of truth for all known providers.
Each entry is a plain `AIProviderMeta` object — no classes, no registry. Adding a new provider
requires only one entry in that array plus a corresponding fetch file.

---

## Supported Providers

| Provider | ID | Status | Official Dashboard |
|---|---|---|---|
| MiniMax | `minimax` | **Active** | https://www.minimax.io |
| GitHub Copilot | `copilot` | Coming soon | https://github.com/settings/copilot/usage |
| ChatGPT Codex | `codex` | Coming soon | https://chatgpt.com/codex |
| Claude | `claude` | **Active** (status line) | https://claude.ai/settings/usage |

### Why are Copilot, Codex, and Claude Code "Coming soon"?

- **GitHub Copilot** — The usage API (`/orgs/{org}/copilot/billing`) is available to organization
  administrators only. Individual user premium request counts are not exposed via a public REST
  endpoint as of 2026.
- **ChatGPT Codex** — Usage is visible only at `chatgpt.com/codex` in the browser. There is no
  public REST API for individual subscribers.
- **Claude Code** — No hay endpoint público para el uso de sesión de Pro/Max. Por eso Claude
  usa la status line (ver abajo) en lugar de una API.

When any of these providers publishes a public individual-user usage endpoint, adding real data
requires only the steps described in [Adding a New Provider](#adding-a-new-provider).

---

## Claude (Pro/Max) — límite de sesión

La tarjeta de Claude muestra el límite de sesión de 5 horas (y el semanal, si viene) de una
suscripción Pro/Max.

```
Claude Code ──stdin JSON──▶ ~/.claude/statusline.js ──escribe──▶ ~/.claude/forgeos-usage.json
                                                                        │
ForgeOS main (ClaudeUsageWatcher, fs.watch) ◀───────────────────────────┘
        │ IPC (claude:usage-updated)
        ▼
Renderer · useClaudeUsage → ClaudeUsageCard
```

- **Fuente:** el campo `rate_limits` que Claude Code envía a la status line. Solo existe en Pro/Max.
- **Sin credenciales:** ForgeOS no lee `~/.claude/.credentials.json`, no usa tokens OAuth y no
  llama a endpoints de Anthropic para esto.
- **Configuración:** ver [scripts/claude-statusline/README.md](../scripts/claude-statusline/README.md).
- **Desactualizado:** si el dato tiene más de 30 min, la tarjeta lo marca. El chat web también
  consume el límite, pero solo se refleja cuando Claude Code responde.
- **Gasto de API:** el gasto de las llamadas de Chat PLAN se muestra como dato secundario
  dentro de la misma tarjeta.

---

## MiniMax Setup

1. Log in to the **MiniMax console** at https://www.minimax.io.
2. Navigate to **API Keys** (top-right user menu → API Keys).
3. Create a new key or copy an existing one.
4. In ForgeOS, open the **AI Command Center** (left sidebar → AI icon).
5. Click **Configure** on the MiniMax card.
6. Paste your API key in the input field and click **Save**.
7. Click **Sync** on the MiniMax card to load your current token balance.

Your key is encrypted immediately on save and is never transmitted back to the renderer.

---

## Adding a New Provider

Follow these four steps to add a provider that has a public individual-user usage API:

### Step 1 — Add to the catalog

Edit `src/services/ai/ai-providers.catalog.ts` and add a new entry to `AI_PROVIDERS_CATALOG`:

```typescript
{
  id: 'my-provider',
  name: 'My Provider',
  isStub: false,
  accentColor: '#hexcolor',
  descriptionKey: 'ai.provider.myProvider.description',
}
```

### Step 2 — Create the fetch file

Create `electron/ipc/ai-providers/my-provider.fetch.ts`:

```typescript
import type { UsageData } from '../../../src/services/ai/ai-types'

export async function fetchMyProviderUsage(apiKey: string): Promise<UsageData> {
  // Call the provider API and map the response to UsageData.
  // On error: return UsageData with zeros and error field — never throw.
}
```

### Step 3 — Add the switch case in `ai.ipc.ts`

Inside the `AI_GET_USAGE` handler in `electron/ipc/ai.ipc.ts`, add a `case` for the new id:

```typescript
case 'my-provider':
  return await fetchMyProviderUsage(apiKey)
```

### Step 4 — Add the i18n key

Add the description key to `src/i18n/translations.ts`:

- In the `TranslationKey` union: `| 'ai.provider.myProvider.description'`
- In `es`: `'ai.provider.myProvider.description': 'Descripción en español'`
- In `en`: `'ai.provider.myProvider.description': 'Description in English'`

---

## Security Notes

- **Encryption at rest**: keys are encrypted with `Electron.safeStorage.encryptString()`, which
  delegates to the OS keychain on macOS (Keychain Access) and to the OS credential store on
  Windows/Linux. The raw key is never written to disk in plaintext.
- **Per-profile storage**: each GitHub account gets its own file —
  `{userData}/ai-keys-{login}.enc`. Switching profiles loads the correct key file automatically.
- **Main-process isolation**: all HTTP calls to provider APIs are made from the Electron main
  process. The renderer receives only parsed `UsageData` objects (numbers and strings), never
  credentials.
- **Error surfacing**: if a provider API call fails (network error, 4xx, 5xx), the fetch function
  returns a `UsageData` with `error` populated and numeric fields set to `0`. The UI displays an
  "Error de conexión" badge. The raw error message is logged in the main process only.
