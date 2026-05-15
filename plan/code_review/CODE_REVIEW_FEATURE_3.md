# Code Review — Feature 3: IPC Bridge

**Fecha:** 2026-05-14  
**Revisor:** AI Code Review Agent  
**Tests:** 10/10 passing | **Typecheck:** 0 errores

---

## Summary

La implementación del IPC Bridge está bien estructurada: usa `contextBridge` correctamente con `contextIsolation: true` y `nodeIntegration: false`, los canales están centralizados en `ipc.constants.ts`, y los handlers de sesiones/notas/templates están bien envueltos con `safeHandle`. Sin embargo, hay **dos bugs funcionales críticos** (token no se limpia en logout, `clientId` sin validar en poll), **una debilidad de seguridad de diseño** (token viaja como argumento IPC desde el renderer) y **varios gaps en los tests** que dejan lógica de negocio sin cobertura real.

---

## Critical Issues

### CRIT-01: `sessionToken` en memoria NO se limpia al hacer logout

**Archivo:** `electron/ipc/auth.ipc.ts` (línea 194–208) + `electron/ipc/github.ipc.ts` (líneas 29–35)  
**Severidad:** Bug funcional + seguridad  

**Problema:**  
`handleLogout()` en `auth.ipc.ts` elimina el archivo cifrado del token, pero **nunca llama a `clearSessionToken()`** de `github.ipc.ts`. La variable `sessionToken` en memoria queda con el valor anterior. Cualquier llamada a `handleGetRepos()` o `handleGetIssues()` después de un logout exitoso seguirá funcionando con el token viejo hasta que la app se reinicie.

```ts
// auth.ipc.ts — handleLogout
function handleLogout(): IpcResponse<void> {
  try {
    const tokenPath = getTokenPath()
    if (fs.existsSync(tokenPath)) {
      fs.unlinkSync(tokenPath)   // ✅ Borra el archivo
    }
    return { success: true }
    // ❌ clearSessionToken() nunca es llamado
  }
}
```

`clearSessionToken()` y `setSessionToken()` están exportados en `github.ipc.ts` pero **nunca son llamados desde ningún archivo externo** — son exports huérfanos.

**Fix:**  
```ts
// auth.ipc.ts — agregar import y llamada
import { clearSessionToken } from './github.ipc'

function handleLogout(): IpcResponse<void> {
  try {
    const tokenPath = getTokenPath()
    if (fs.existsSync(tokenPath)) {
      fs.unlinkSync(tokenPath)
    }
    clearSessionToken()  // ← añadir
    return { success: true }
  } catch (error) { ... }
}
```

---

### CRIT-02: `handlePollDeviceFlow` usa `clientId` sin validar

**Archivo:** `electron/ipc/auth.ipc.ts` (líneas 84–101)  
**Severidad:** Bug funcional  

**Problema:**  
`handleStartDeviceFlow` valida correctamente `!clientId || clientId === 'YOUR_GITHUB_CLIENT_ID'`. Sin embargo, `handlePollDeviceFlow` lee `clientId` del entorno pero lo envía en el body **sin ninguna validación**:

```ts
async function handlePollDeviceFlow(deviceCode: string): Promise<...> {
  const clientId = process.env['VITE_GITHUB_CLIENT_ID']
  // ❌ Sin validación

  const response = await fetch(GITHUB_TOKEN_URL, {
    body: JSON.stringify({
      client_id: clientId,   // ← puede ser undefined
      device_code: deviceCode,
      ...
    }),
  })
}
```

Si `VITE_GITHUB_CLIENT_ID` no está definida, la solicitud va a GitHub con `"client_id": null`, lo que provocará un error de la API de GitHub en lugar del mensaje de error claro que tiene `handleStartDeviceFlow`.

**Fix:**  
```ts
async function handlePollDeviceFlow(deviceCode: string): Promise<...> {
  const clientId = process.env['VITE_GITHUB_CLIENT_ID']
  if (!clientId || clientId === 'YOUR_GITHUB_CLIENT_ID') {
    return { success: false, error: 'GitHub Client ID is not configured.' }
  }
  if (!deviceCode || typeof deviceCode !== 'string') {
    return { success: false, error: 'Invalid device code.' }
  }
  ...
}
```

---

### CRIT-03: Token OAuth viaja como argumento IPC desde el renderer

**Archivos:** `electron/preload.ts` (líneas 22, 52, 65, 96) | `src/services/ipc.bridge.ts` (línea 88) | `electron/ipc/github.ipc.ts` (líneas 215–227)  
**Severidad:** Debilidad de diseño de seguridad  

**Problema:**  
`getGitHubUser(token)` y `getUser(token)` en el preload esperan que **el renderer pase el token como argumento IPC**. Esto implica que el renderer mantiene el token OAuth en memoria (store de Zustand, estado de React, etc.) y lo envía a través del canal IPC.

```ts
// preload.ts — el token viaja como argumento
getUser: (token) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_USER, token)
getGitHubUser: (token) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_USER, token)

// github.ipc.ts — y además lo almacena internamente
async function handleGetUser(token: string): Promise<IpcResponse<GitHubUser>> {
  const octokit = createOctokit(token)
  ...
  sessionToken = token   // ← token viene del renderer
}
```

El token debería vivir **únicamente en el proceso main** (guardado via `safeStorage`). El renderer no debería tener acceso al valor raw del token después de `saveToken`. La práctica correcta es que `handleGetUser` cargue el token internamente desde `handleLoadToken()`.

**Fix (dirección):**  
```ts
// github.ipc.ts — cargar el token desde safeStorage, no desde el renderer
async function handleGetUser(): Promise<IpcResponse<GitHubUser>> {
  const tokenResult = handleLoadToken()
  if (!tokenResult.success || !tokenResult.data) {
    return { success: false, error: 'No token stored.' }
  }
  const octokit = createOctokit(tokenResult.data)
  ...
}
// El preload ya no necesita exponer getUser(token) ni getGitHubUser(token)
```

---

## Medium Issues

### MED-01: `getUser` y `getGitHubUser` son duplicados que invocan el mismo canal

**Archivo:** `electron/preload.ts` (líneas 22, 52, 65, 96)  
**Problema:**  
`ElectronAPI` expone dos métodos distintos — `getUser(token)` y `getGitHubUser(token)` — que ambos invocan exactamente `IPC_CHANNELS.GITHUB_GET_USER`. `ipc.bridge.ts` solo exporta `getGitHubUser`, por lo que `getUser` es **dead code** desde la perspectiva del renderer pero sigue siendo una superficie de ataque innecesaria.

```ts
// preload.ts línea 65
getUser: (token) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_USER, token),
// preload.ts línea 96
getGitHubUser: (token) => ipcRenderer.invoke(IPC_CHANNELS.GITHUB_GET_USER, token),
// ↑ Exactamente lo mismo, canal idéntico
```

**Fix:** Eliminar `getUser` de la interfaz `ElectronAPI` y del objeto `api` en `preload.ts`. Solo conservar `getGitHubUser`.

---

### MED-02: Sin validación de inputs en handlers que reciben datos del renderer

**Archivos:** `electron/ipc/sessions.ipc.ts`, `electron/ipc/auth.ipc.ts`, `electron/ipc/github.ipc.ts`  
**Problema:**  
Los parámetros que llegan vía IPC desde el renderer son **datos no confiables**. Ningún handler valida los inputs antes de pasarlos a DB queries u operaciones del sistema:

- `handleSaveToken(token: string)` — no valida que `token` no sea string vacío
- `createSession({ repo_name, issue_id, issue_title })` — `repo_name` podría ser `""`, `issue_id` podría ser `NaN`, `issue_title` podría ser `""`
- `addChecklistItem(sessionId, text)` — `text` podría ser `""`
- `upsertNote(sessionId, content)` — `content` sin límite de longitud
- `handleGetIssues(owner, repo)` — `owner` y `repo` sin validar

Aunque `better-sqlite3` usa prepared statements (sin SQL injection), la **validación semántica** está ausente.

**Fix (ejemplo para `handleSaveToken`):**  
```ts
function handleSaveToken(token: string): IpcResponse<void> {
  if (!token || typeof token !== 'string' || token.trim().length === 0) {
    return { success: false, error: 'Invalid token.' }
  }
  // Continuar con safeStorage...
}
```

---

### MED-03: `safeHandle` sincrónico — footgun para funciones async futuras

**Archivo:** `electron/ipc/sessions.ipc.ts` (líneas 53–62)  
**Problema:**  
```ts
function safeHandle<T>(fn: () => T): IpcResponse<T> {
  try {
    return { success: true, data: fn() }
  } catch (error) {
    return { success: false, error: ... }
  }
}
```

Si en el futuro alguien pasa una función `async` a `safeHandle`, el `try/catch` **no capturará el rechazo de la Promise** — `fn()` retornará una Promise fulfilled con el valor `IpcResponse<Promise<T>>`, y cualquier error async pasará desapercibido. Actualmente no es un bug (todas las queries son sync), pero es una trampa de mantenimiento.

**Fix:**  
```ts
async function safeHandle<T>(fn: () => T | Promise<T>): Promise<IpcResponse<T>> {
  try {
    return { success: true, data: await fn() }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}
```

---

### MED-04: Operaciones de archivo sincrónicas en el proceso main

**Archivo:** `electron/ipc/auth.ipc.ts` (líneas 126–134, 152–162, 173–180)  
**Problema:**  
`handleSaveToken`, `handleLoadToken` y `handleLogout` usan `fs.writeFileSync`, `fs.readFileSync` y `fs.unlinkSync`, que bloquean el event loop del proceso main. Para un archivo pequeño como `token.enc` esto tiene impacto mínimo en la práctica, pero es contra-indicado en el proceso principal de Electron.

**Fix (opcional/baja prioridad):** Migrar a `fs.promises.writeFile` / `readFile` / `unlink` y hacer las funciones async.

---

## Minor Issues

### MIN-01: Funciones de checklist/templates/notes en `ipc.bridge.ts` sin tipos de retorno

**Archivo:** `src/services/ipc.bridge.ts` (líneas 136–175)  
**Problema:**  
Las funciones auth y session del bridge tienen tipos de retorno explícitos (`Promise<IpcResponse<WorkSession>>`), pero las funciones de checklist, templates y notes no los tienen:

```ts
export async function getChecklist(sessionId: string) {           // ❌ sin tipo
export async function addChecklistItem(sessionId: string, text: string) {  // ❌ sin tipo
export async function getNote(sessionId: string) {                 // ❌ sin tipo
```

Esto rompe la consistencia del archivo y degrade la inferencia de tipos en los componentes que los usen.

---

### MIN-02: `github.ipc` no tiene tests

**Archivo:** `electron/ipc/__tests__/ipc.test.ts`  
**Problema:**  
`registerGithubHandlers()` no se prueba en absoluto. Los siguientes escenarios críticos no tienen cobertura:
- Verificación de que los canales `github:get-repos`, `github:get-issues`, `github:get-user` se registran
- Comportamiento cuando `sessionToken` es `null` (debería retornar error, no crash)
- Fallback a cache cuando la red falla
- Que `handleGetUser` setea `sessionToken` correctamente

---

### MIN-03: Tests de `safeHandle` y handlers de token no prueban el código real

**Archivo:** `electron/ipc/__tests__/ipc.test.ts` (líneas 100–115, 163–215)  
**Problema:**  
Los tests del bloque `"safeHandle - IpcResponse shape"` (líneas ~100–115) prueban **objetos literales hardcodeados**, no la función `safeHandle` importada:

```ts
it('should return success IpcResponse on success', () => {
  const successResult = { success: true, data: [{ id: '1' }] }  // ← objeto literal, no llama safeHandle
  expect(successResult.success).toBe(true)
})
```

Los tests de `"auth.ipc - token operations"` para encrypt/save y delete también llaman directamente a los mocks en vez de al handler real (`handleSaveToken`, `handleLogout`). Estos tests **siempre pasarán independientemente de si los handlers están rotos**.

---

### MIN-04: `checked: 0 | 1` no se valida en runtime

**Archivo:** `electron/ipc/sessions.ipc.ts` (línea ~95) | `electron/preload.ts` (línea 36)  
**Problema:**  
El tipo `0 | 1` es una restricción TypeScript que desaparece en runtime. Un renderer malicioso o un bug podría pasar `checked: 2` o `checked: "true"` y la query de SQLite lo aceptaría silenciosamente.

**Fix:**  
```ts
ipcMain.handle(IPC_CHANNELS.CHECKLIST_TOGGLE, (_, id: string, checked: unknown) => {
  if (checked !== 0 && checked !== 1) {
    return { success: false, error: 'checked must be 0 or 1' }
  }
  return safeHandle(() => toggleChecklistItem(id, checked))
})
```

---

### MIN-05: `console.log` de session ID en `main.ts`

**Archivo:** `electron/main.ts` (línea ~63)  
```ts
console.log(`[Main] Auto-paused active session: ${activeSession.id}`)
```
Aunque el ID de sesión no es un secreto, expone datos operacionales en stdout en producción. Considerar eliminar o condicionar a `IS_DEV`.

---

## Tests Status

```
 ✓ electron/ipc/__tests__/ipc.test.ts (10 tests)

  IPC Handler Registration
    sessions.ipc - registerSessionHandlers
      ✓ should register all session IPC channels
    auth.ipc - registerAuthHandlers
      ✓ should register all auth IPC channels
    safeHandle - IpcResponse shape
      ✓ should return success IpcResponse on success
      ✓ should return error IpcResponse on thrown error
    auth.ipc - token operations
      ✓ should return error when VITE_GITHUB_CLIENT_ID is not set
      ✓ should return success: true and data: null when token file does not exist
      ✓ should encrypt and write token file on save
      ✓ should delete token file on logout
    sessions.ipc - safeHandle wraps query errors
      ✓ should return IpcResponse with success:false when query throws
      ✓ should return IpcResponse with success:true when query succeeds

 Test Files: 1 passed | 1 total
 Tests:      10 passed | 10 total
```

**Typecheck:** `tsc --noEmit` sin errores.

**Gaps de cobertura identificados:**
- ❌ `registerGithubHandlers()` — 0 tests
- ❌ Lógica de cache fallback en `github.ipc.ts` — 0 tests  
- ❌ `safeHandle` real no es ejercitado — tests usan objetos literales
- ❌ Handlers reales de token (`handleSaveToken`, `handleLoadToken`, `handleLogout`) no son llamados directamente en tests
- ❌ Escenario de `sessionToken` null en `handleGetRepos`/`handleGetIssues`

---

## Overall Assessment

| Área | Estado |
|---|---|
| Arquitectura IPC (contextBridge, isolación) | ✅ Correcto |
| Canales IPC — consistencia preload ↔ handlers | ✅ Consistentes (con un duplicado) |
| Error handling (try/catch en handlers) | ✅ Presente en todos |
| Logging de tokens | ✅ No se loguean tokens |
| Limpieza de token en logout | ❌ Bug — `clearSessionToken()` nunca llamado |
| Validación de inputs IPC (renderer → main) | ❌ Ausente en todos los handlers |
| Token en memoria del renderer | ⚠️ Debilidad de diseño — token pasa por IPC args |
| `clientId` en `pollDeviceFlow` | ❌ Bug — sin validación |
| Cobertura de tests | ⚠️ Parcial — `github.ipc` sin tests, mocks simulan lógica |
| Tipos de retorno en bridge | ⚠️ Inconsistentes (checklist/templates sin tipos) |

**Bugs a corregir obligatoriamente antes de release:**
1. CRIT-01: Llamar `clearSessionToken()` en `handleLogout`
2. CRIT-02: Validar `clientId` en `handlePollDeviceFlow`

**Mejoras recomendadas de seguridad:**
3. CRIT-03: Eliminar el token como argumento IPC — cargarlo internamente en `handleGetUser`
4. MED-02: Agregar validación básica de inputs en los handlers más críticos (`saveToken`, `createSession`, `getIssues`)
