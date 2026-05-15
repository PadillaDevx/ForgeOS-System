# Code Review — Feature 1: Projects — Database Layer & Data Migration

**Rama:** `feat/projects-db-layer`
**Fecha de revisión:** 2026-05-15
**Revisor:** Agente de Code Review (IA)
**Archivos revisados:**
- `electron/db/migrations/003_projects_table.sql`
- `electron/db/queries/projects.queries.ts`
- `electron/db/database.ts`
- `electron/ipc/projects.ipc.ts`
- `electron/preload.ts`
- `src/constants/ipc.constants.ts`
- `src/types/project.types.ts`
- `src/services/ipc.bridge.ts`
- `src/i18n/translations.ts`
- `src/pages/Projects/ProjectsPage.tsx`
- `electron/db/__tests__/queries.test.ts` (cobertura existente)

---

## Resumen Ejecutivo

El Feature 1 implementa la migración del almacenamiento de proyectos de JSON plano a SQLite. La arquitectura general es sólida: patrón IPC Handler → Query Function bien establecido, consultas parametrizadas sin riesgo de SQL injection, whitelist de columnas en el UPDATE dinámico, y la migración de datos legacy está bien diseñada con transacción atómica. Sin embargo, existe **un bug crítico en la capa de deserialización** que rompe silenciosamente todos los campos `snake_case` al leer de la base de datos, junto con ausencia total de tests para las nuevas funciones de queries.

**Resultado de tests:**
```
npm run pretest  →  ✅  rebuilt dependencies successfully

Test Files  3 passed (3)
      Tests  42 passed (42)
   Duration  257ms
```
✅ Todos los tests existentes pasan.
⚠️ Cobertura del Feature 1: **0 tests** — ninguna función nueva en `projects.queries.ts` ni `projects.ipc.ts` tiene test.

---

## 🔴 Problemas Críticos (Bloqueantes)

### CRIT-1: Bug de deserialización — camelCase/snake_case no mapeado

**Archivo:** `electron/db/queries/projects.queries.ts`, líneas 14–20

**Descripción:**

La función `deserializeProject` hace un spread directo de la fila de SQLite sin convertir los nombres de columna `snake_case` a las propiedades `camelCase` que define la interfaz `Project`:

```typescript
// ❌ Código actual — el spread incluye snake_case sin convertir
function deserializeProject(row: Record<string, unknown>): Project {
    return {
        ...(row as unknown as Project),   // spread: repo_name, created_at, updated_at
        tags: JSON.parse((row.tags as string | null) ?? '[]') as string[],
    }
}
```

better-sqlite3 devuelve las filas con los nombres de columna exactos del SQL (`repo_name`, `created_at`, `updated_at`). La interfaz `Project` usa `repoName`, `createdAt`, `updatedAt`. El cast `as unknown as Project` engaña al compilador pero en runtime los objetos retornados tendrán:

| Campo esperado en Project | Valor real en runtime |
|---|---|
| `project.repoName` | `undefined` |
| `project.createdAt` | `undefined` |
| `project.updatedAt` | `undefined` |
| `project.repo_name` | el valor correcto (clave inesperada) |
| `project.created_at` | el valor correcto (clave inesperada) |

**Impacto:**
- En `ProjectsPage.tsx` línea ~57: `new Date(project.createdAt).toLocaleDateString()` evalúa `new Date(undefined)` → muestra `"Invalid Date"` en la UI.
- La condición `{project.repoName && ...}` nunca es verdadera: el repositorio asociado nunca se muestra.
- `updateProject` devuelve el proyecto actualizado via `getProjectById` → también retorna objetos con estos campos rotos.

**Fix requerido:**

```typescript
function deserializeProject(row: Record<string, unknown>): Project {
    return {
        id:          row.id          as string,
        name:        row.name        as string,
        description: row.description as string,
        status:      row.status      as ProjectStatus,
        color:       row.color       as string,
        icon:        row.icon        as string,
        tags:        JSON.parse((row.tags as string | null) ?? '[]') as string[],
        repoName:    (row.repo_name  as string | null) ?? null,
        createdAt:   row.created_at  as string,
        updatedAt:   row.updated_at  as string,
    }
}
```

---

### CRIT-2: Sin tests para `projects.queries.ts`

**Archivo:** `electron/db/__tests__/queries.test.ts`

**Descripción:**

El archivo de tests existente no importa ni invoca ninguna función de `projects.queries.ts`. Las 7 funciones públicas exportadas (`listProjects`, `getProjectById`, `createProject`, `updateProject`, `archiveProject`, `deleteProject`, `listProjectsWithProgress`) tienen **cobertura de tests = 0%**.

El bug CRIT-1 podría haberse detectado automáticamente con un test de integración simple que verificara `project.createdAt !== undefined` o `project.repoName` tras crear un proyecto con repositorio asociado.

Casos edge críticos sin cobertura:
- `deserializeProject` con `tags` malformado (JSON inválido en columna DB)
- `createProject` — happy path y campos opcionales omitidos
- `updateProject` con patch vacío (debe retornar proyecto sin cambios)
- `updateProject` con `repoName: null` (debe escribir `NULL` en DB)
- `archiveProject` — verifica que el status queda `'archived'`
- `deleteProject` — retorna `true` si existía, `false` si no
- `listProjects` — orden por `created_at DESC`
- `getProjectWithValidationProgress` cuando `validation_items` no existe

---

## 🟡 Problemas Medianos (Importantes, no bloqueantes)

### MED-1: N+1 queries en `listProjectsWithProgress`

**Archivo:** `electron/db/queries/projects.queries.ts`, líneas 144–151

**Descripción:**

```typescript
export function listProjectsWithProgress(): ProjectWithProgress[] {
    const projects = listProjects()               // 1 query
    return projects.map((p) => {
        const withProgress = getProjectWithValidationProgress(p.id)
        // ↑ Para cada proyecto ejecuta:
        //   1. getProjectById(id) → SELECT * FROM projects WHERE id = ?  (re-query innecesario)
        //   2. sqlite_master check → SELECT name FROM sqlite_master WHERE name='validation_items'
        return withProgress ?? { ...p, validationProgress: { total: 0, ok: 0 } }
    })
}
```

Para N proyectos se ejecutan **1 + 2N queries**. El `getProjectById` dentro de `getProjectWithValidationProgress` es completamente innecesario porque el proyecto ya fue cargado por `listProjects()`. El check de `sqlite_master` también podría ejecutarse una sola vez para toda la lista.

**Impacto:** Con 50 proyectos: 101 queries síncronas en el main process por cada carga de la página Projects.

---

### MED-2: Sin validación de input en los handlers IPC

**Archivo:** `electron/ipc/projects.ipc.ts`, líneas 55–75

**Descripción:**

`handleCreateProject` y `handleUpdateProject` pasan datos del renderer directamente a la capa de queries sin validación:

```typescript
function handleCreateProject(
    _event: Electron.IpcMainInvokeEvent,
    input: CreateProjectInput   // ❌ sin validar antes de pasarlo a la DB
): IpcResponse<Project> {
```

En una app Electron, aunque el renderer es local, los inputs de IPC no deben considerarse completamente confiables. Validaciones mínimas ausentes:
- `name` no vacío y dentro de longitud razonable (1–200 chars)
- `status` pertenece al enum `ProjectStatus`
- `color` tiene formato hex válido si se provee
- `tags` es un array de strings (no un objeto que podría corromper el JSON serializado en DB)

---

### MED-3: Sin manejo de errores en la transacción de `migrateProjectsFromJson`

**Archivo:** `electron/db/database.ts`, línea ~155

**Descripción:**

```typescript
const migrate = database.transaction(() => {
    for (const p of legacyProjects) {
        insert.run({ id: ..., ... })
    }
})
migrate()  // ❌ sin try/catch
```

Si un proyecto legacy tiene un `id` duplicado (o cualquier otro error de constraint), la excepción burbujea hasta `initDatabase()`, que tampoco tiene manejo específico para el error de migración. Un `projects.json` ligeramente malformado podría impedir que la app arranque.

**Fix sugerido:**

```typescript
try {
    migrate()
    console.log(`[DB] Migrated ${legacyProjects.length} project(s) from projects.json`)
} catch (error) {
    console.error('[DB] Failed to migrate projects.json, skipping:', error)
    return  // No renombrar .bak para permitir recuperación manual
}
```

---

### MED-4: Sin estado de error en `ProjectsPage`

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`, líneas 265–275

**Descripción:**

```typescript
const loadProjects = async (): Promise<void> => {
    setLoading(true)
    try {
        const result = await ipc.listProjects()
        if (result.success && result.data) {
            setProjects(result.data)
        }
        // ❌ si result.success === false, el loading desaparece y se muestra estado vacío
    } finally {
        setLoading(false)
    }
}
```

El patrón del resto de la app (HistoryPage, MetricsPage) usa un estado `error` separado con mensaje visible al usuario. Igual ocurre en `handleCreate` y `handleDelete`: los errores de IPC se descartan silenciosamente.

---

## 🟢 Observaciones Menores (Sugerencias)

### OBS-1: `PRAGMA foreign_keys = ON` redundante en la migración SQL

**Archivo:** `electron/db/migrations/003_projects_table.sql`, línea 5

Este pragma ya está configurado en `database.ts` como `db.pragma('foreign_keys = ON')` antes de ejecutar las migraciones. Incluirlo en el archivo `.sql` es ruido y puede generar confusión sobre qué tiene efecto real.

---

### OBS-2: Tipos `unknown` en `ElectronAPI` para los métodos de proyectos

**Archivo:** `electron/preload.ts`, líneas 59–64

```typescript
// interface ElectronAPI
listProjects: () => Promise<unknown>
createProject: (input: unknown) => Promise<unknown>   // input sin tipar
updateProject: (id: string, patch: Record<string, unknown>) => Promise<unknown>
```

Los demás métodos como `createSession` usan tipos concretos. La brecha de tipado se cubre con casts en `ipc.bridge.ts`, pero cambios de firma en los handlers no serán detectados por el compilador. Preferible importar y reexportar los tipos necesarios desde `project.types.ts`.

---

### OBS-3: `crypto.randomUUID()` global vs importado

**Archivo:** `electron/db/database.ts`, línea ~145

```typescript
id: (p.id as string | undefined) ?? crypto.randomUUID(),
```

`projects.queries.ts` usa `import { randomUUID } from 'crypto'` de forma explícita. En `database.ts` se usa el `crypto` global (Web Crypto API). Ambos funcionan en Electron 28+, pero es inconsistente. Preferible `import { randomUUID } from 'crypto'` para uniformidad.

---

### OBS-4: String hardcodeado en inglés en `ProjectsPage`

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`, línea ~217

```tsx
<p className="py-4 text-center font-sans text-xs text-evergreen-muted">
    No repositories found    {/* ← hardcoded, debería usar t('repos.empty') */}
</p>
```

El resto de la UI usa el sistema de i18n. Esta cadena debería usar la clave de traducción existente `t('repos.empty')`.

---

### OBS-5: `validationProgress` fetched pero no renderizado

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`

La página solicita `ProjectWithProgress[]` (con `validationProgress`) pero el `ProjectCard` solo recibe y muestra la data base de `Project`. El campo enriquecido existe en los datos pero no se usa en ningún lugar de la UI, pagando el coste de la query sin beneficio visual actual.

---

### OBS-6: Sin confirmación antes de eliminar proyecto

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`, líneas 282–286

El botón de borrado ejecuta la eliminación permanente sin diálogo de confirmación. Con SQLite (sin soft-delete), la operación es irrecuperable. Considerar un modal de confirmación similar al `session.endModal`.

---

### OBS-7: `deleteProject` en el handler ignora el retorno booleano

**Archivo:** `electron/ipc/projects.ipc.ts`, línea ~113

```typescript
function handleDeleteProject(...): IpcResponse<void> {
    try {
        deleteProject(id)    // retorna boolean, se ignora
        return { success: true, data: undefined }  // siempre success aunque no existiera
    }
```

`deleteProject(id)` retorna `false` si el ID no existía. El handler retorna `{ success: true }` en ambos casos, impidiendo al renderer distinguir entre "eliminado" y "no encontrado".

---

## Resumen

| Categoría | Cantidad |
|---|---|
| 🔴 Críticos (bloqueantes) | 2 |
| 🟡 Medianos (importantes) | 4 |
| 🟢 Menores / sugerencias | 7 |

---

## Veredicto

# ❌ NEEDS_CHANGES

### Acciones obligatorias antes de merge:

1. **CRIT-1** — Corregir `deserializeProject` en `projects.queries.ts` para mapear explícitamente `repo_name → repoName`, `created_at → createdAt`, `updated_at → updatedAt`.
2. **CRIT-2** — Añadir tests de integración para todas las funciones de `projects.queries.ts` en `electron/db/__tests__/queries.test.ts`, usando la misma infraestructura de DB en memoria ya establecida.

### Acciones recomendadas (no bloqueantes):

3. **MED-1** — Optimizar `listProjectsWithProgress` para eliminar el N+1 y el re-fetch redundante por ID.
4. **MED-2** — Añadir validación de input en `handleCreateProject` / `handleUpdateProject`.
5. **MED-3** — Envolver `migrate()` en try/catch en `migrateProjectsFromJson`.
6. **MED-4** — Añadir estado de error visible en `ProjectsPage`.
