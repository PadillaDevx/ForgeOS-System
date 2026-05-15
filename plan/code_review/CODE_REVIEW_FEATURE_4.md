# Code Review - Feature 4: GitHub Authentication

## Summary

Feature 4 implementa el flujo OAuth device flow de GitHub sin backend, con almacenamiento seguro del token vía `safeStorage` y restauración del estado de autenticación al arrancar la app. El código es en general limpio, bien tipado y sin errores de TypeScript. Sin embargo, hay un problema crítico de memory leak en el polling, un estado muerto en la máquina de estados, y cobertura de tests insuficiente.

**Tests:** 6/6 ✅  
**TypeCheck:** 0 errores ✅

---

## Critical Issues

### C1 — Polling sin cleanup: memory leak garantizado

**Archivo:** `src/pages/Auth/AuthPage.tsx`, líneas 65–101  
**Severidad:** CRÍTICO

La función `poll` se llama recursivamente vía `setTimeout` sin ningún mecanismo de cancelación. Si el componente desmonta durante el polling (navegación, hot reload, React StrictMode), los timers continúan ejecutándose indefinidamente en background.

```tsx
// Problema: estos setTimeout no son cancelables
const poll = async (): Promise<void> => {
  // ...
  if (tokenResult.error === 'authorization_pending') {
    setTimeout(() => { void poll() }, pollIntervalMs)  // ← sin cleanup
    return
  }
  // Unknown error — continue polling
  setTimeout(() => { void poll() }, pollIntervalMs)  // ← sin cleanup
}
setTimeout(() => { void poll() }, pollIntervalMs)  // ← primer kick-off tampoco cancelable
```

Adicionalmente, el caso de **error desconocido** (última rama) dispara polling infinito sin límite de reintentos, por ejemplo ante fallos de red persistentes.

**Fix recomendado:** Usar un `useRef<boolean>` para "cancelled" o almacenar el `setTimeout` ID en un ref, y cancelarlo en el cleanup de un `useEffect`.

---

### C2 — Polling continúa tras desmontar: setState en componente desmontado

**Archivo:** `src/pages/Auth/AuthPage.tsx`, líneas 75–87  
**Severidad:** CRÍTICO

Cuando el polling tiene éxito después de desmontar, el callback intenta ejecutar `setIsAuthenticated(true)`, `setUser(...)`, y `navigate(ROUTES.REPOS)`. Aunque en React 18 los state setters de Zustand no lanzan error tras desmontar, el `navigate` de React Router sí puede producir comportamiento indefinido. El store queda mutado sin que ningún componente lo haya pedido.

```tsx
// Esto puede ejecutarse tras unmount:
setIsAuthenticated(true)
setIsLoading(false)
setUser(userResult.data)
setError(null)
navigate(ROUTES.REPOS)
```

---

## Medium Issues

### M1 — Estado `awaiting_user` es código muerto (never rendered)

**Archivo:** `src/pages/Auth/AuthPage.tsx`, líneas 59–64  
**Severidad:** MEDIO

Dos `setStep` se ejecutan sincrónicamente en el mismo async callback sin ningún `await` entre ellos:

```tsx
setStep('awaiting_user')   // ← sobreescrito antes del próximo render
// Start polling
setStep('polling')
```

React 18 hace batching automático de todas las actualizaciones de estado, incluso dentro de `async` callbacks. El estado `awaiting_user` nunca se renderiza: el componente pasa directamente a `polling`. La UI que condiciona `step === 'awaiting_user' || step === 'polling'` funciona por casualidad, pero el estado es engañoso y la máquina de estados queda inconsistente con la intención del diseño.

Si la intención era mostrar el código al usuario ANTES de empezar a hacer polling, se necesita un `await` real o separar la lógica en dos pasos con un botón "Continuar".

---

### M2 — `setIsLoading(false)` en el flujo de auth es engañoso

**Archivo:** `src/pages/Auth/AuthPage.tsx`, línea 78  
**Severidad:** MEDIO

```tsx
setIsAuthenticated(true)
setIsLoading(false)  // ← isLoading nunca fue set a true en este flujo
setUser(userResult.data)
```

`isLoading` en el `auth.store` es únicamente establecido a `true` por `AuthInitializer` en `App.tsx`. En el flujo de `AuthPage`, el loading visual se maneja con el estado local `step`. Llamar a `setIsLoading(false)` en el store desde `handleStartAuth` mezcla responsabilidades y puede confundir a futuros mantenedores sobre qué controla `isLoading`.

---

### M3 — Cobertura de tests insuficiente para el flujo crítico

**Archivo:** `src/store/__tests__/auth.store.test.ts`  
**Severidad:** MEDIO

Los 6 tests solo verifican mutaciones simples del store (setUser, setIsAuthenticated, etc.). No existe ningún test para:

- `AuthPage.tsx`: inicio del device flow, polling, manejo de errores, estado `expired_token`
- `App.tsx > AuthInitializer`: restauración de sesión con token válido, con token inválido, sin token
- `ProtectedRoute`: redirección cuando no autenticado, spinner durante `isLoading`

Dado que el flujo de autenticación es el punto de entrada de toda la aplicación, la ausencia de estos tests es un riesgo significativo.

---

### M4 — Error desconocido produce polling infinito sin límite

**Archivo:** `src/pages/Auth/AuthPage.tsx`, líneas 96–99  
**Severidad:** MEDIO

```tsx
// Unknown error — continue polling
setTimeout(() => { void poll() }, pollIntervalMs)
```

Errores persistentes (red caída, respuesta inesperada del IPC, JSON malformado) provocan polling indefinido. Debe implementarse un contador de intentos máximos (e.g. 10) que lleve al estado `error` con mensaje descriptivo.

---

## Minor Issues

### Mi1 — Catch-all route produce doble redirección para usuarios no autenticados

**Archivo:** `src/App.tsx`, línea 97  
**Severidad:** MENOR

```tsx
<Route path="*" element={<Navigate to={ROUTES.REPOS} replace />} />
```

Un usuario no autenticado que visita una ruta desconocida es redirigido a `/repos`, donde `ProtectedRoute` lo redirige a `/auth`. La navegación funciona, pero el doble salto es innecesario. Sería más limpio redirigir directamente a `ROUTES.AUTH`.

---

### Mi2 — `ROUTES.ISSUES` no puede usarse directamente para navegación

**Archivo:** `src/constants/routes.constants.ts`, línea 5  

```ts
ISSUES: '/repos/:owner/:repo/issues',
```

La constante contiene parámetros de ruta (`:owner`, `:repo`). Usarla directamente en `navigate(ROUTES.ISSUES)` navegaría a la cadena literal, no a una ruta real. No hay ninguna función helper que construya esta URL. Al implementar `IssuesPage` en Feature 5, esto requerirá o bien una helper function o template strings inline, creando posibilidad de inconsistencias.

---

### Mi3 — Enlace externo en Electron puede abrir nueva ventana en lugar del navegador del sistema

**Archivo:** `src/pages/Auth/AuthPage.tsx`, línea 172  

```tsx
<a href={deviceData.verification_uri} target="_blank" rel="noopener noreferrer">
```

En Electron, sin configurar `webContents.setWindowOpenHandler` en el proceso principal, `target="_blank"` abre una nueva ventana de Electron en lugar del navegador del sistema. El usuario debe ingresar el código en su navegador real para autenticarse. Si `setWindowOpenHandler` no redirige a `shell.openExternal`, el device flow es inutilizable.

---

### Mi4 — `step` y `deviceData` podrían ser un único estado con discriminated union

**Archivo:** `src/pages/Auth/AuthPage.tsx`, líneas 31–34  

El estado local usa tres variables independientes (`step`, `deviceData`, `userCode`, `errorMessage`) que siempre deben ser consistentes entre sí. Un discriminated union (`{ step: 'idle' } | { step: 'polling', deviceData: DeviceFlowData } | ...`) haría imposibles los estados inconsistentes a nivel de tipos. No es un bug en el código actual, pero es una oportunidad de mejora de robustez.

---

### Mi5 — `AppShell.tsx` tiene sidebar placeholder que no renderiza nada visible

**Archivo:** `src/components/Layout/AppShell.tsx`, línea 16  

```tsx
<aside className="w-56 shrink-0 border-r border-evergreen-border bg-evergreen-sidebar" />
```

El elemento `<aside>` es `w-56` (224px) vacío. Las páginas autenticadas tienen ~20% del viewport ocupado por un elemento decorativo sin función. Esto es intencional (Feature 9), pero debe asegurarse que los tests de integración futuros no asuman el layout final.

---

## Tests Status

| Suite | Tests | Estado |
|---|---|---|
| `auth.store.test.ts` | 6/6 | ✅ Todos pasan |
| `AuthPage.tsx` | — | ❌ Sin tests |
| `AuthInitializer` | — | ❌ Sin tests |
| `ProtectedRoute` | — | ❌ Sin tests |

**TypeCheck:** `tsc --noEmit` → 0 errores ✅

---

## Overall Assessment

El código es correcto en condiciones normales (happy path) y el TypeScript es limpio. Sin embargo, el **problema de cleanup del polling (C1/C2) debe resolverse antes de cualquier release** — es un memory leak reproducible con React StrictMode en desarrollo y un bug real si el usuario navega o cierra la app mientras hace polling.

**Prioridad de acciones:**

1. **[Bloqueante]** Añadir cleanup del polling: usar `useEffect` con un flag de cancelación o `AbortController` para las llamadas IPC.
2. **[Bloqueante]** Añadir límite de reintentos en el caso de error desconocido.
3. **[Recomendado]** Verificar en `electron/ipc/auth.ipc.ts` que el handler de `loadToken` efectivamente establece el token en memoria (session-token.ts) para que `getGitHubUser()` funcione correctamente en `AuthInitializer`.
4. **[Recomendado]** Verificar `setWindowOpenHandler` en `electron/main.ts` para el enlace del device flow.
5. **[Deuda técnica]** Añadir tests para `AuthInitializer` y el flujo de polling completo.
6. **[Cosmético]** Aclarar o eliminar el estado `awaiting_user` que nunca se renderiza.
