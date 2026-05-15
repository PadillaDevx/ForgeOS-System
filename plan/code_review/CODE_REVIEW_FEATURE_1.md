# Code Review — Feature 1: Base Scaffolding

**Fecha:** 14 de mayo de 2026
**Branch:** `feat/devtrack-app`
**Revisor:** Agente IA (GitHub Copilot)
**Estado general:** ❌ NO APROBADO — 1 issue crítico, 2 medios, 6 bajos

---

## Resumen ejecutivo

La estructura de carpetas y la mayoría de los archivos placeholder están correctamente creados. Los archivos de configuración principales (postcss.config.js, electron-builder.config.js, index.html con CSP, READMEs, .env.example, .gitignore) son correctos. Sin embargo, hay un archivo requerido ausente (crítico), React 19 en lugar de React 18 (incumple el stack no negociable), y `tsconfig.electron.json` carece de aliases de path necesarios.

---

## Issues Críticos 🔴

### CR-1 · `src/components/ui/Spinner.tsx` no existe

**Archivo afectado:** `src/components/ui/Spinner.tsx`
**Referencia TASKS.md:** Feature 1, task "Create all page and component placeholder files"

La tarea exige explícitamente crear `src/components/ui/Spinner.tsx` como archivo placeholder. El componente no existe en el workspace. El resto de los archivos UI (Button.tsx, Badge.tsx, Input.tsx) sí están presentes.

```
src/components/ui/
  ✅ Badge.tsx
  ✅ Button.tsx
  ✅ Input.tsx
  ❌ Spinner.tsx  ← FALTA
```

**Acción requerida:** Crear `src/components/ui/Spinner.tsx` con la cabecera de archivo estándar del proyecto (mínimo el JSDoc header).

---

## Issues Medios 🟡

### CM-1 · React 19 en lugar de React 18 (stack no negociable)

**Archivo afectado:** `package.json`

El PLAN.md declara explícitamente como **no negociable**: `"React 18 + TypeScript (strict)"`. El `package.json` instala React 19:

```json
// package.json — actual
"react": "^19.2.6",
"react-dom": "^19.2.6",

// @types correspondientes
"@types/react": "^19.2.14",
"@types/react-dom": "^19.2.3"
```

React 19 introduce breaking changes frente a React 18 (Server Components API, cambios en `use`, nuevo compilador). Esto podría afectar Features posteriores (4–6) que implementan hooks personalizados y stores Zustand.

**Acción requerida:** Degradar a `react@^18.3.x`, `react-dom@^18.3.x`, `@types/react@^18.x`, `@types/react-dom@^18.x`, o documentar/aprobar formalmente el cambio de stack.

---

### CM-2 · `tsconfig.electron.json` sin `paths` para aliases

**Archivo afectado:** `tsconfig.electron.json`

El archivo de configuración TypeScript del proceso principal no incluye los aliases `@electron/*` ni `@/*`:

```json
// tsconfig.electron.json — actual
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "node",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "outDir": "dist/electron",
    "baseUrl": ".",
    "types": ["node"]
    // ← Sin "paths"
  }
}
```

Cuando el proceso principal (Feature 3+) use `import { IPC_CHANNELS } from '@electron/ipc/...'` o `import { getDb } from '@electron/db/database'`, `tsc` no podrá resolverlos usando este tsconfig. El build de `electron-vite` funcionará (porque usa su propio resolver), pero `npm run typecheck` fallará en Features posteriores si se añade un script de typecheck específico para electron.

**Acción requerida:** Añadir `paths` en `tsconfig.electron.json`:

```json
"paths": {
  "@electron/*": ["electron/*"],
  "@/*": ["src/*"]
}
```

---

## Issues Bajos 🔵

### CB-1 · `package.json` — `name` incorrecto

**Archivo afectado:** `package.json`

```json
"name": "forgeos-app"   // actual
"name": "devtrack"      // esperado por convención del proyecto
```

El nombre del package debería reflejar el nombre del proyecto. Impacto bajo pero afecta metadatos de npm y mensajes de electron-builder.

---

### CB-2 · `package.json` — `description` vacío

**Archivo afectado:** `package.json`

```json
"description": ""
```

El README.md tiene una descripción precisa del proyecto. Este campo debería poblarse con algo como `"Personal desktop application for software development traceability"`.

---

### CB-3 · `evergreen-border` bajo `borderColor` en vez de `colors`

**Archivo afectado:** `tailwind.config.js`

La tarea especifica `evergreen-border` como color token junto a los demás tokens del tema. En la implementación actual se colocó bajo `borderColor`:

```js
// actual — bajo borderColor
borderColor: {
  'evergreen-border': 'rgba(255, 255, 255, 0.08)',
},

// esperado — bajo colors (como el resto de tokens)
colors: {
  'evergreen-border': 'rgba(255, 255, 255, 0.08)',
  // ...otros tokens
}
```

Bajo `borderColor`, solo funciona `border-evergreen-border`. Si en Features posteriores se usa `bg-evergreen-border` o `divide-evergreen-border`, fallará silenciosamente (clase sin efecto). Dado que el diseño usa el color principalmente para bordes, el impacto es bajo por ahora.

---

### CB-4 · `AUTH_GET_USER` en `IPC_CHANNELS` no está en el spec de Feature 1

**Archivo afectado:** `src/constants/ipc.constants.ts`

La tarea dice "populate IPC_CHANNELS for **auth, sessions, checklist, notes, github, metrics**". El canal `AUTH_GET_USER` añadido no forma parte del spec de Feature 1. Además, Feature 3 (IPC Bridge) ya define `GITHUB_GET_USER` para obtener datos del usuario autenticado — `AUTH_GET_USER` es semánticamente redundante y podría generar confusión sobre qué handler gestiona cada canal.

```ts
AUTH_GET_USER: 'auth:get-user',    // ← no en spec, redundante con GITHUB_GET_USER
GITHUB_GET_USER: 'github:get-user' // ← correcto
```

---

### CB-5 · `MetricsData` en `session.types.ts` fuera de scope

**Archivo afectado:** `src/types/session.types.ts`

La tarea de Feature 1 especifica que `session.types.ts` debe contener: `WorkSession, ChecklistItem, SessionNote, IssueSnapshot, ChecklistTemplate, ChecklistTemplateItem`. La interfaz `MetricsData` exportada al final del archivo no corresponde a Feature 1 — es una responsabilidad de Feature 7 (Analytics) o debería estar en un `metrics.types.ts` dedicado.

---

### CB-6 · `db.constants.ts` incluye tablas de Feature 5

**Archivo afectado:** `src/constants/db.constants.ts`

Las constantes `REPO_CACHE` y `ISSUE_CACHE` corresponden a tablas que no existen aún en la migración SQL de Feature 1. Se definen en Feature 5 (Repos & Issues). Incluirlas prematuramente en Feature 1 crea una inconsistencia con el esquema SQL actual (`001_initial.sql` no contiene esas tablas).

```ts
TABLE_NAMES = {
  // ...tablas del esquema Feature 1 ✅
  REPO_CACHE: 'repo_cache',         // ← Feature 5
  ISSUE_CACHE: 'issue_cache',       // ← Feature 5
}
```

---

## Lo que está correcto ✅

| Área | Estado |
|---|---|
| `electron-builder.config.js` | ✅ appId, productName, asar, targets Mac/Win, output |
| `postcss.config.js` | ✅ tailwindcss + autoprefixer |
| `tailwind.config.js` colores | ✅ Los 7 tokens de color evergreen correctos |
| `tailwind.config.js` fuentes | ✅ JetBrains Mono (mono) + Inter (sans) |
| `electron.vite.config.ts` | ✅ main/preload/renderer separados, plugin react, alias @ |
| `tsconfig.json` | ✅ strict, ES2022, ESNext, bundler resolution, paths @/* y @electron/*, ignoreDeprecations 6.0 |
| `tsconfig.electron.json` | ✅ CommonJS, node resolution, types:["node"] |
| `index.html` | ✅ CSP header presente, div#root, script type module |
| `package.json` scripts | ✅ dev, build, preview, test, test:coverage, typecheck |
| `package.json` deps | ✅ Todas las prod deps del spec presentes |
| `package.json` devDeps | ✅ Todas las dev deps del spec presentes |
| `ipc.constants.ts` | ✅ Todos los canales requeridos presentes (con excepción CB-4) |
| `routes.constants.ts` | ✅ Todas las rutas del spec |
| `db.constants.ts` tablas F1 | ✅ Las 6 tablas del esquema inicial |
| `github.types.ts` | ✅ GitHubUser, GitHubRepo, GitHubIssue, GitHubLabel |
| `session.types.ts` | ✅ Las 6 interfaces requeridas (más MetricsData extra — ver CB-5) |
| `ipc.types.ts` | ✅ `IpcResponse<T>` genérico correcto |
| Estructura de carpetas | ✅ Todos los directorios presentes |
| Archivos placeholder electron/ | ✅ Todos con JSDoc header (main, preload, ipc/*, db/*) |
| Archivos placeholder src/ | ✅ Todos con JSDoc header (excepto Spinner.tsx — CR-1) |
| `README.md` (root) | ✅ Descripción, setup, env vars, comandos |
| `electron/README.md` | ✅ Responsabilidades, patrón IPC, convenciones |
| `src/README.md` | ✅ State management, routing, design system |
| `.env.example` | ✅ `VITE_GITHUB_CLIENT_ID=YOUR_GITHUB_CLIENT_ID` |
| `.gitignore` | ✅ node_modules, dist, .env, *.db, .DS_Store, coverage |
| `git status` | ✅ Solo TASKS.md modificado + nuevos archivos sin commitear |

---

## Resumen de acciones requeridas

| # | Severidad | Acción |
|---|---|---|
| CR-1 | 🔴 Crítico | Crear `src/components/ui/Spinner.tsx` con JSDoc header |
| CM-1 | 🟡 Medio | Degradar React a v18 o aprobar formalmente v19 |
| CM-2 | 🟡 Medio | Añadir `paths` en `tsconfig.electron.json` |
| CB-1 | 🔵 Bajo | Corregir `name` en package.json a `"devtrack"` |
| CB-2 | 🔵 Bajo | Completar `description` en package.json |
| CB-3 | 🔵 Bajo | Mover `evergreen-border` de `borderColor` a `colors` en tailwind.config.js |
| CB-4 | 🔵 Bajo | Eliminar `AUTH_GET_USER` de IPC_CHANNELS |
| CB-5 | 🔵 Bajo | Mover `MetricsData` fuera de session.types.ts |
| CB-6 | 🔵 Bajo | Eliminar `REPO_CACHE`/`ISSUE_CACHE` de db.constants.ts hasta Feature 5 |
