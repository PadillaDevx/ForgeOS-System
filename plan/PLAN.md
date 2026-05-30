<ORIGINAL_PLAN>
# AI Usage Dashboard — ForgeOS

Quiero un dashboard dentro de ForgeOS donde pueda ver el uso de mis IAs:
cuántos premium requests / tokens llevo usados, cuándo se reestablecen, etc.

Proveedores objetivo:
- ChatGPT Codex
- GitHub Copilot
- Claude Code
- MiniMax

La UI ya está creada (AICenter, tarjetas activas, tarjetas stub, modal de config).
Lo que necesito es la lógica de backend que llene de datos esa UI.

Si un proveedor no tiene API real disponible, márcalo como "Próximamente" con
link al dashboard oficial del proveedor.
</ORIGINAL_PLAN>

---

<DETAILED_PLAN>

## Problem

La UI del "Centro de IA" (`src/pages/AI/AICenter.tsx` y componentes asociados) ya existe pero no muestra datos reales — todas las funciones de `src/services/ai.service.ts` son stubs no-op. El usuario necesita visualizar el uso real de sus servicios de IA (premium requests / tokens consumidos, fecha de reset, restante) para los proveedores que realmente usa: **ChatGPT Codex, GitHub Copilot, Claude Code y MiniMax**.

Investigación de viabilidad por proveedor:

| Proveedor | API pública individual de uso | Estrategia viable |
|---|---|---|
| **MiniMax** | Sí — `GET https://www.minimax.io/v1/token_plan/remains` con `Authorization: Bearer <key>` | **Activo** vía API key |
| **GitHub Copilot** | No para usuarios individuales (solo orgs/enterprise tienen `/orgs/{org}/copilot/billing`). Premium requests no expuestos. | **Próximamente** + link a `https://github.com/settings/copilot/usage` |
| **ChatGPT Codex** | No — uso visible solo en `chatgpt.com/codex`, no hay endpoint REST público | **Próximamente** + link a `https://chatgpt.com/codex` |
| **Claude Code** | No para suscripciones Pro/Max. Admin API existe pero requiere admin key de organización. | **Próximamente** + link a `https://console.anthropic.com/settings/usage` |

Conclusión: solo **MiniMax** se implementa con datos en tiempo real. Los otros tres se renderizan como tarjetas stub "Próximamente" con CTA al dashboard oficial. Cuando alguno publique API en el futuro, agregar un proveedor activo será solo crear un archivo nuevo (arquitectura plugin).

## Solution

Reconstruir el backend con un alcance **mínimo y honesto**:

1. Una única integración real: **MiniMax** vía IPC al proceso principal de Electron.
2. Los otros tres proveedores se exponen como **metadata estática** en la respuesta de `getAIProviders()` con flag `isStub: true` y `officialDashboardUrl`.
3. Arquitectura de plugins liviana: un único archivo de metadata (`ai-providers.catalog.ts`) lista todos los proveedores conocidos. Agregar un nuevo proveedor con API real es: añadir entrada al catalog + crear su fetch en `electron/ipc/ai-providers/` + agregar case en el handler.
4. Almacenamiento de API keys: solo MiniMax requiere key. Se almacena encriptada por perfil de usuario GitHub usando `safeStorage` (mismo patrón que el token OAuth existente), en archivo `ai-keys-{login}.enc`. Formato JSON `{ [providerId]: apiKey }`.
5. UI consume `ai.service.ts` exactamente como hoy — solo cambian las implementaciones internas. El store `src/store/ai.store.ts` y los componentes `src/pages/AI/*` no se modifican (salvo ajustes menores si los IPC responses cambian de forma).
6. Sin caché. Sincronización en tiempo real al entrar a la página o al pulsar "Sincronizar".

---

## Detailed Technical Plan

### Phase 1 — Provider Catalog & Types

**`src/services/ai/ai-types.ts`** (nuevo):
- Definir interfaz `UsageData` (campos: `providerName: string`, `percentageUsed: number`, `used: number`, `limit: number`, `remaining: number`, `unit: 'tokens' | 'requests' | 'usd'`, `resetDate?: string`, `estimatedCost?: number`, `lastSync: string`, `error?: string`).
- Definir interfaz `AIProviderMeta` (campos: `id: string`, `name: string`, `isStub: boolean`, `officialDashboardUrl?: string`, `accentColor: string`, `descriptionKey: string` — clave i18n con descripción corta del proveedor).
- Definir `ProviderNotSupportedError extends Error` con mensaje en español: `"Este proveedor no tiene una API pública de uso todavía"`.
- JSDoc en español. < 50 líneas.

**`src/services/ai/ai-providers.catalog.ts`** (nuevo):
- Exportar `AI_PROVIDERS_CATALOG: AIProviderMeta[]` — array estático con los 4 proveedores:
  - `{ id: 'minimax', name: 'MiniMax', isStub: false, accentColor: '#7c3aed', descriptionKey: 'ai.provider.minimax.description' }`
  - `{ id: 'copilot', name: 'GitHub Copilot', isStub: true, officialDashboardUrl: 'https://github.com/settings/copilot/usage', accentColor: '#0969da', descriptionKey: 'ai.provider.copilot.description' }`
  - `{ id: 'codex', name: 'ChatGPT Codex', isStub: true, officialDashboardUrl: 'https://chatgpt.com/codex', accentColor: '#10a37f', descriptionKey: 'ai.provider.codex.description' }`
  - `{ id: 'claude-code', name: 'Claude Code', isStub: true, officialDashboardUrl: 'https://console.anthropic.com/settings/usage', accentColor: '#d97706', descriptionKey: 'ai.provider.claudeCode.description' }`
- Exportar `getProviderById(id: string): AIProviderMeta | undefined` helper.
- JSDoc en español. < 60 líneas.

**Nota:** Eliminada la complejidad anterior del "registry" con clases por proveedor. Catálogo estático es suficiente y más simple para 4 entradas. Cuando se agreguen más activos, sigue siendo solo una entrada en el array.

---

### Phase 2 — Main Process: Fetch & IPC

**`electron/ipc/ai-providers/minimax.fetch.ts`** (nuevo):
- Exportar `fetchMiniMaxUsage(apiKey: string): Promise<UsageData>`.
- Llamar `GET https://www.minimax.io/v1/token_plan/remains` con header `Authorization: Bearer {apiKey}` usando Node `fetch`.
- Respuesta esperada de MiniMax (verificar estructura real al implementar; documentar campos exactos en JSDoc):
  - `total_tokens` → `limit`
  - `used_tokens` → `used` 
  - `remain_tokens` → `remaining`
  - Calcular `percentageUsed = (used / limit) * 100`
- `unit: 'tokens'`. `providerName: 'MiniMax'`. `lastSync: new Date().toISOString()`.
- Si la respuesta es 4xx/5xx, NO lanzar — retornar `UsageData` con campos en 0 y `error: 'Mensaje descriptivo'`. Esto permite que la UI muestre el card en estado "Error de conexión" en lugar de crashear.
- Definir tipo local `MiniMaxRemainsResponse` para tipar el JSON de la respuesta.
- Importar `UsageData` desde `../../../src/services/ai/ai-types` (ruta relativa cross-process).
- JSDoc en español. < 100 líneas.

**`electron/ipc/ai.ipc.ts`** (nuevo):
- Exportar `registerAIHandlers(): void`.
- Implementar 5 handlers (reducidos de 7 — eliminamos `testConnection` y `loadKey` porque ya no son necesarios al hacer el sync server-side):
  - `AI_GET_PROVIDERS`: retorna `AI_PROVIDERS_CATALOG`.
  - `AI_GET_USAGE`: `(_e, id: string, login: string) => IpcResponse<UsageData>`. Internamente: carga la key encriptada del proveedor para ese `login`, llama al fetch correspondiente, retorna el `UsageData`. Si no hay key → `{ success: false, error: 'No hay API key configurada' }`. Si `id` es de un stub → `{ success: false, error: 'Proveedor no soportado todavía' }`. **Clave de seguridad:** la API key nunca cruza el bridge IPC hacia el renderer; el renderer solo pasa `login`.
  - `AI_SAVE_KEY`: `(_e, providerId: string, apiKey: string, login: string) => IpcResponse<void>`. Lee+desencripta `ai-keys-{login}.enc` si existe, parse JSON, set `{[providerId]: apiKey}`, re-encripta con `safeStorage.encryptString()` y escribe.
  - `AI_DELETE_KEY`: `(_e, providerId: string, login: string) => IpcResponse<void>`. Lee+desencripta, delete del JSON, re-encripta y escribe (o borra el archivo si queda vacío).
  - `AI_LOAD_ALL_KEYS`: `(_e, login: string) => IpcResponse<Record<string, boolean>>`. Lee+desencripta, retorna `{ [providerId]: true }` (solo banderas de presencia, nunca las keys reales).
- Helpers privados en el mismo archivo: `getKeysFilePath(login)`, `readKeysFile(login): Record<string, string>`, `writeKeysFile(login, keys)`.
- Usar `safeHandle()` de `./ipc.utils`. Importar `app`, `safeStorage`, `ipcMain` de `electron`. Importar `path`, `fs` de node.
- JSDoc en español. < 180 líneas.

**`electron/main.ts`**: agregar `import { registerAIHandlers } from './ipc/ai.ipc'` y llamar `registerAIHandlers()` junto a los demás `register*Handlers()`.

**`src/constants/ipc.constants.ts`**: agregar 5 constantes:
- `AI_GET_PROVIDERS: 'ai:get-providers'`
- `AI_GET_USAGE: 'ai:get-usage'`
- `AI_SAVE_KEY: 'ai:save-key'`
- `AI_DELETE_KEY: 'ai:delete-key'`
- `AI_LOAD_ALL_KEYS: 'ai:load-all-keys'`

**`electron/preload.ts`**: exponer 5 métodos en `electronAPI` via `contextBridge`, siguiendo el patrón existente:
- `getAIProviders: () => ipcRenderer.invoke(IPC_CHANNELS.AI_GET_PROVIDERS)`
- `getAIUsage: (id, login) => ipcRenderer.invoke(IPC_CHANNELS.AI_GET_USAGE, id, login)`
- `saveAIKey: (providerId, apiKey, login) => ipcRenderer.invoke(...)`
- `deleteAIKey: (providerId, login) => ipcRenderer.invoke(...)`
- `loadAllAIKeys: (login) => ipcRenderer.invoke(...)`
- Actualizar el type `ElectronAPI` con las firmas exactas.

---

### Phase 3 — Renderer Bridge & Service

**`src/services/ipc.bridge.ts`**: agregar 5 wrappers tipados que llaman a `getApi().xxx()`, siguiendo el patrón existente.

**`src/services/ai.service.ts`** (reescribir, reemplazando los stubs actuales):
- Importar `UsageData`, `AIProviderMeta` desde `./ai/ai-types` (mover los tipos locales actuales del stub a `ai-types.ts`).
- Exportar 5 funciones que llaman a sus wrappers correspondientes en `ipc.bridge.ts`:
  - `getAIProviders(): Promise<IpcResponse<AIProviderMeta[]>>`
  - `getAIUsage(id: string, login: string): Promise<IpcResponse<UsageData>>` — **firma cambiada**: ya no recibe `apiKey`, recibe `login`.
  - `saveAIKey(providerId, apiKey, login)`
  - `deleteAIKey(providerId, login)`
  - `loadAllAIKeys(login): Promise<IpcResponse<Record<string, boolean>>>`
- Eliminar `loadAIKey` y `testAIConnection` (ya no son necesarios — sync ahora es server-side).
- JSDoc en español. < 80 líneas.

**`src/store/ai.store.ts`**: cambios mínimos:
- Cambiar import de `UsageData`, `AIProviderMeta` para que apunten a `../services/ai/ai-types`.
- Resto sin cambios.

---

### Phase 4 — UI Adjustments

Los componentes UI existen pero usan firmas viejas. Ajustes:

**`src/pages/AI/AICenter.tsx`**:
- Quitar llamadas a `loadAIKey` en el handler de "Sincronizar" (ya no existe).
- El handler "Sincronizar todo" ahora itera providers con `configuredProviders[id] === true` y llama directamente `getAIUsage(id, login)` (sin pasar API key).
- El handler "Sincronizar" individual (botón en cada card) hace lo mismo.
- Sin cambios visuales.

**`src/pages/AI/components/AIConfigModal.tsx`**:
- Quitar el botón "Probar conexión" y toda su lógica (`testAIConnection` ya no existe).
- Quitar estado local `isTestLoading`, `testResult`.
- Resto sin cambios. Simplifica el modal — ahora solo: input, Guardar, Eliminar.
- Quitar traducciones `ai.configModal.testConnection`, `ai.configModal.connectionSuccess`, `ai.configModal.connectionFailed` del uso (las claves i18n pueden quedar definidas pero sin consumir, o limpiarse del `translations.ts`).

**`src/pages/AI/components/AIProviderCard.tsx`**:
- Actualizar el import del color del accent bar — leer `provider.accentColor` del catalog en lugar de hardcodearlo por id.
- Si el provider no tiene `accentColor`, fallback a un gris neutro.

**`src/pages/AI/components/AIProviderStubCard.tsx`**:
- Leer descripción del provider via `t(provider.descriptionKey)` en lugar de hardcoded.

---

### Phase 5 — i18n Updates

Agregar a `src/i18n/translations.ts` (tanto `es` como `en`) las claves de descripción por proveedor:
- `ai.provider.minimax.description` → "Plataforma de modelos de lenguaje con plan de tokens" / "Language model platform with token plan"
- `ai.provider.copilot.description` → "Premium requests de GitHub Copilot" / "GitHub Copilot premium requests"
- `ai.provider.codex.description` → "Asistente de programación de OpenAI" / "OpenAI coding assistant"
- `ai.provider.claudeCode.description` → "Asistente CLI de Anthropic" / "Anthropic CLI assistant"

Limpiar (opcional) las claves obsoletas si ya no se usan en ningún sitio:
- `ai.configModal.testConnection`, `ai.configModal.connectionSuccess`, `ai.configModal.connectionFailed`

---

### Phase 6 — Documentation

**`docs/ai-providers.md`** (nuevo):
- Sección "Architecture": explicar el catálogo estático y el flujo IPC.
- Sección "Active providers": tabla con MiniMax (cómo obtener la API key).
- Sección "Coming soon providers": tabla con Copilot, Codex, Claude Code y por qué son stubs (no hay API pública individual hoy).
- Sección "Adding a new active provider": guía paso a paso (entrada en catalog + fetch + case en handler).
- Sección "Security": notas sobre encriptación con `safeStorage`, archivos por perfil, keys nunca cruzan al renderer.
- En inglés. Profesional.

---

## File Map

```
NEW:
  src/services/ai/
    ai-types.ts
    ai-providers.catalog.ts
  electron/ipc/
    ai.ipc.ts
    ai-providers/
      minimax.fetch.ts
  docs/
    ai-providers.md

REWRITE (currently stubs):
  src/services/ai.service.ts

MODIFY:
  src/constants/ipc.constants.ts          (add 5 AI channels)
  src/services/ipc.bridge.ts              (add 5 wrappers)
  src/store/ai.store.ts                   (update type imports)
  electron/main.ts                        (register handlers)
  electron/preload.ts                     (expose 5 channels)
  src/i18n/translations.ts                (add 4 provider description keys, optionally remove unused testConnection keys)
  src/pages/AI/AICenter.tsx               (remove loadAIKey calls)
  src/pages/AI/components/AIConfigModal.tsx (remove testConnection UI)
  src/pages/AI/components/AIProviderCard.tsx (use catalog accentColor)
  src/pages/AI/components/AIProviderStubCard.tsx (use catalog descriptionKey)
```

</DETAILED_PLAN>
