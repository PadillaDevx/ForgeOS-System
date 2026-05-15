# Code Review — Feature 4: Validation DB Schema & IPC Layer

**Rama:** `feat/projects-db-layer`
**Fecha:** 2026-05-15
**Revisor:** GitHub Copilot (Claude Sonnet 4.6)
**Estado de tests:** ✅ 105/105 passing

---

## Resumen

Feature sólida en su conjunto. El esquema SQL está bien normalizado con la arquitectura many-to-many correcta, los handlers IPC usan el wrapper `safeHandle` de forma consistente, y los tests de queries tienen buena cobertura de los flujos principales. Se detecta un bug crítico de atomicidad en el handler `VALIDATION_CREATE_ITEM`, varios problemas medianos de validación de inputs, y ausencias de tests en los casos edge más importantes.

---

## Archivos revisados

| Archivo | Rol |
|---|---|
| `electron/db/migrations/004_validation_schema.sql` | DDL — tablas y constraints |
| `electron/db/queries/validation.queries.ts` | Queries SQLite |
| `electron/ipc/validation.ipc.ts` | Handlers IPC main process |
| `electron/main.ts` | Registro del módulo |
| `electron/preload.ts` | contextBridge API |
| `src/constants/ipc.constants.ts` | Constantes de canales |
| `src/types/validation.types.ts` | Tipos TypeScript |
| `src/services/ipc.bridge.ts` | Wrapper renderer |
| `electron/db/__tests__/queries.test.ts` | Tests de integración |

---

## 🔴 Críticos

### C-1: `VALIDATION_CREATE_ITEM` — createItem + addItemToPhase no son atómicos

**Archivo:** `electron/ipc/validation.ipc.ts` (líneas ~84–92)

```ts
safeHandle(() => {
  const item = createItem(projectId, text, criticality)  // ← INSERT en validation_items
  addItemToPhase(item.id, phaseId)                        // ← INSERT en junction table
  return item
})
```

**Problema:** Las dos operaciones no están envueltas en una transacción. Si `addItemToPhase` falla (p.ej. `phaseId` inválido dispara la FK constraint, o error interno), el item queda creado en `validation_items` sin ninguna asignación de fase. Estos items "huérfanos" son invisibles en la UI (que sólo lee items a través de fases) pero se acumulan en la base de datos sin ninguna ruta de recuperación expuesta.

**Impacto:** Corrupción silenciosa de datos en un flujo de usuario normal (crear un item con un phase ID inválido).

**Corrección sugerida:**
```ts
safeHandle(() => {
  const db = getDb()
  return db.transaction(() => {
    const item = createItem(projectId, text, criticality)
    addItemToPhase(item.id, phaseId)
    return item
  })()
})
```

---

## 🟠 Medianos

### M-1: Sin validación runtime de `status` y `criticality` en IPC handlers

**Archivo:** `electron/ipc/validation.ipc.ts`

Los handlers `VALIDATION_UPDATE_ITEM_STATUS` y `VALIDATION_CREATE_ITEM` reciben `status: ValidationStatus` y `criticality: ValidationCriticality` pero en runtime no existen los tipos TypeScript. Un valor inválido (p.ej. `status: "done"`) llega hasta la query SQLite y es rechazado por el `CHECK` constraint de SQLite, que lanza un error con el mensaje:

> `CHECK constraint failed: validation_items`

Este mensaje se expone en el `error` del `IpcResponse`, filtrando detalles internos del esquema. Además no hay forma en el renderer de distinguir entre "error de constraint" y "error de lógica".

**Corrección sugerida:** Validar contra los arrays de valores válidos antes de llamar a las queries:
```ts
const VALID_STATUSES: ValidationStatus[] = ['pending','ok','broken','partial','unvalidated']
if (!VALID_STATUSES.includes(status)) {
  return { success: false, error: `Invalid status: ${status}` }
}
```

---

### M-2: `reorderPhases` acepta arrays parciales sin error

**Archivo:** `electron/db/queries/validation.queries.ts` (línea ~137)

Si `orderedIds` tiene menos elementos que las fases existentes para el proyecto, las fases no incluidas conservan su `order_index` original. Esto produce **índices duplicados** sin ningún error ni aviso.

Ejemplo: proyecto con fases A(0), B(1), C(2). Si se llama `reorderPhases(projectId, [C.id, A.id])`, quedaría: C(0), A(1), B(1) — B y A con el mismo `order_index = 1`.

**Corrección sugerida:** Validar que `orderedIds.length` coincida con el número real de fases del proyecto antes de ejecutar la transacción, o hacer un `UPDATE ... SET order_index = NULL` previo para todas las fases del proyecto y luego asignar los nuevos índices.

---

### M-3: No hay validación de strings vacíos en `createPhase` y `createItem`

**Archivo:** `electron/ipc/validation.ipc.ts` y `electron/db/queries/validation.queries.ts`

`createPhase(projectId, "")` y `createItem(projectId, "")` se ejecutan sin error. El esquema SQL no tiene `CHECK (name != '')` ni `CHECK (text != '')`. Se pueden crear fases e items con nombre/texto vacío, lo que causará problemas en la UI.

---

### M-4: Tipos débiles en `preload.ts` para `criticality` y `status`

**Archivo:** `electron/preload.ts` (líneas ~74–77)

```ts
validationCreateItem: (projectId: string, text: string, criticality: string | undefined, phaseId: string) => Promise<unknown>
validationUpdateItemStatus: (id: string, status: string, notes?: string) => Promise<unknown>
validationUpdateItem: (id: string, patch: { text?: string; criticality?: string }) => Promise<unknown>
```

Los parámetros `status` y `criticality` están tipados como `string` en lugar de `ValidationStatus` / `ValidationCriticality`. TypeScript no podrá detectar valores incorrectos en el renderer cuando se usen estas rutas directamente desde la preload API (en lugar de pasar por `ipc.bridge.ts`).

---

## 🟡 Menores

### m-1: `PRAGMA foreign_keys = ON` en la migración es redundante (no un bug)

**Archivo:** `electron/db/migrations/004_validation_schema.sql` (línea 5)

En SQLite el pragma `foreign_keys` es per-connection y no persistente. Ya está correctamente establecido en `database.ts` vía `db.pragma('foreign_keys = ON')` al abrir la conexión. La línea en la migración es inofensiva pero puede confundir a futuros colaboradores haciéndoles creer que es necesaria ahí.

---

### m-2: Inconsistencia en la firma de `registerValidationIpc`

**Archivo:** `electron/ipc/validation.ipc.ts` (línea ~41) y `electron/main.ts` (línea ~37)

Todos los demás registradores IPC (`registerAuthHandlers`, `registerSessionHandlers`, etc.) importan `ipcMain` directamente en el módulo. `registerValidationIpc` recibe `ipcMain` como parámetro (`registerValidationIpc(ipcMain)`), siendo el único que adopta este patrón.

No es un bug funcional, pero rompe la consistencia del proyecto y genera una pregunta sin respuesta en el sitio de llamada.

---

### m-3: Helpers privados `getPhaseById` / `getItemById` sin JSDoc

**Archivo:** `electron/db/queries/validation.queries.ts` (final del archivo)

Las funciones privadas `getPhaseById` y `getItemById` carecen de comentario JSDoc. Todo el resto del módulo está documentado.

---

### m-4: No hay manera de limpiar `notes` explícitamente

**Archivo:** `electron/db/queries/validation.queries.ts` — `updateItemStatus`

```ts
const notesClause = notes !== undefined ? ', notes = @notes' : ''
```

Si `notes` es `undefined`, la columna no se actualiza. No existe un mecanismo para **borrar** notas una vez establecidas (habría que pasar `notes: ''`, lo que sólo vacía el string). No hay un flag explícito "limpiar notas".

---

### m-5: Tests ausentes — casos edge importantes no cubiertos

| Caso no cubierto | Impacto |
|---|---|
| Import JSON modo `replace` (limpia fases previas y recrea) | No se verifica que el DELETE previo funcione correctamente |
| Import JSON modo `append` (fases se añaden a las existentes) | No hay ningún test del flujo completo de importación |
| Rollback de transacción en import cuando falla `createItem` en medio del loop | No se garantiza que el modo `replace` no deje el proyecto sin fases si falla a mitad |
| `updatePhase` con ID inexistente (debería retornar `null`) | No hay test — la función llama a `getPhaseById` que retorna `null` pero no hay test que lo confirme |
| `updateItem` con ID inexistente (debería retornar `null`) | Igual que arriba |
| `reorderPhases` con array vacío o parcial | Bug M-2 no tiene cobertura |
| `addItemToPhase` con `phaseId` inválido (FK violation) | No se testa el comportamiento esperado |
| `createPhase` con `name` vacío | No se verifica si debe fallar o pasar |

---

## Fortalezas destacadas

- ✅ **SQL injection**: todas las queries usan parámetros (`?` o `@named`). Las construcciones dinámicas de SQL en `updatePhase`/`updateItem` están restringidas a arrays `allowed` hardcodeados — seguras.
- ✅ **Transacción en import**: el handler `VALIDATION_IMPORT_JSON` usa correctamente `db.transaction()` para el bloque completo de replace+insert.
- ✅ **CASCADE correctamente configurado**: `validation_item_phases` tiene CASCADE en ambas FKs (item_id y phase_id). `validation_phases` y `validation_items` tienen CASCADE hacia `projects`. La jerarquía de borrado es correcta.
- ✅ **`safeHandle` wrapper**: uso consistente en todos los handlers, garantizando que ningún error sin capturar llegue al renderer.
- ✅ **`validated_at` semántico**: la lógica que establece/limpia `validated_at` según el status es correcta y está testeada.
- ✅ **JSDoc**: excelente cobertura de documentación en funciones públicas, types, e IPC handlers.
- ✅ **Tipos completos**: `validation.types.ts` bien estructurado, `ipc.bridge.ts` con tipos correctos para el renderer.
- ✅ **`initDatabase` establece `foreign_keys = ON`**: confirmado en `database.ts` — el PRAGMA en la migración es redundante pero la FK enforcement sí funciona.

---

## Veredicto

**NEEDS_CHANGES**

El bug crítico C-1 (atomicidad de `VALIDATION_CREATE_ITEM`) debe corregirse antes de merge. M-1 y M-2 son convenientes corregir para evitar comportamiento silenciosamente incorrecto. Los puntos menores pueden abordarse en un PR de follow-up.
