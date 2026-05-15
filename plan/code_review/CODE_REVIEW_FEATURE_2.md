# Code Review — Feature 2: Database

**Fecha:** 2026-05-14  
**Revisor:** AI Agent (Claude Sonnet 4.6)  
**Archivos revisados:**
- `electron/db/migrations/001_initial.sql`
- `electron/db/database.ts`
- `electron/db/queries/sessions.queries.ts`
- `electron/db/queries/checklist.queries.ts`
- `electron/db/queries/notes.queries.ts`
- `electron/db/queries/metrics.queries.ts`
- `electron/db/__tests__/queries.test.ts`
- `vitest.config.ts`

**Estado del test suite:** ✅ **24/24 tests passing** (186ms)

---

## Veredicto: ❌ NO APROBADO

Se encontraron **1 issue crítico** y **5 issues medianos** que deben resolverse antes de proceder al Feature 3.

---

## 🔴 Issues Críticos

### CRIT-01 — SQL Injection por nombres de columna dinámicos en `updateSession`

**Archivo:** `electron/db/queries/sessions.queries.ts`, líneas 47–53

**Código problemático:**
```typescript
const fields = Object.entries(input)
  .filter(([, v]) => v !== undefined)
  .map(([k]) => `${k} = @${k}`)   // ← nombre de columna interpolado directamente
  .join(', ')

const stmt = db.prepare(`UPDATE work_sessions SET ${fields} WHERE id = @id`)
```

**Problema:**  
Los *valores* están correctamente parametrizados (`@${k}`), pero los *nombres de columna* (`k`) se interpolan directamente en el string SQL sin validación. Los tipos TypeScript se borran en runtime; cualquier código que invoque esta función con un objeto arbitrario (por ejemplo, datos llegados por IPC desde el proceso renderer, que es un contexto Chromium no confiable) podría inyectar contenido en la estructura del query.

Aunque `better-sqlite3` rechazaría la mayoría de los payloads como error de sintaxis, el diseño no es seguro por principio. Electron expone el main process a inputs del renderer, que puede ser comprometido por XSS u otros vectores.

**Fix requerido:**
```typescript
const ALLOWED_UPDATE_COLUMNS = new Set<string>(['ended_at', 'duration_ms', 'status', 'result_note'])

const fields = Object.entries(input)
  .filter(([k, v]) => v !== undefined && ALLOWED_UPDATE_COLUMNS.has(k))
  .map(([k]) => `${k} = @${k}`)
  .join(', ')
```

---

## 🟡 Issues Medianos

### MED-01 — `database.ts` con 0% de cobertura — requisito de >= 80% no cumplido

**Archivo:** `electron/db/database.ts`

**Medición:** El reporte de cobertura muestra `database.ts: 0% Stmts / 0% Branch / 0% Funcs`. Las funciones `initDatabase()`, `getDb()` (el throw path), y `closeDatabase()` nunca son invocadas directamente en los tests. El plan requiere cobertura >= 80% para `electron/db/**`.

**Impacto:** La función `initDatabase()` contiene lógica no trivial (lectura de archivos de migración, orden alfabético, manejo de errores con `throw`). El camino crítico de error (`throw error` en `runMigrations`) está sin cobertura.

**Fix requerido:** Agregar tests en `queries.test.ts` (o un archivo separado `database.test.ts`) que cubran:
- `getDb()` lanza error cuando la DB no está inicializada
- `closeDatabase()` cierra correctamente y resetea el singleton
- `runMigrations()` con directorio inexistente (advertencia sin throw)

---

### MED-02 — `SessionStatus` mezcla español e inglés — violación del estándar de código

**Archivo:** `src/types/session.types.ts`, línea 7

**Código problemático:**
```typescript
export type SessionStatus = 'activa' | 'paused' | 'finalizada'
//                                       ^^^^^^ inglés
```

El plan define explícitamente: *"Idioma de comentarios y docs: español"*. El valor `'paused'` rompe la consistencia del dominio. Todos los literales de negocio deben estar en el mismo idioma.

**Evidencia adicional:** El test en `queries.test.ts` línea 97 usa `status: 'paused'` y compara con `'paused'` — el test es consistente con el tipo actual, pero ambos tienen el mismo defecto.

**Fix requerido:**
```typescript
export type SessionStatus = 'activa' | 'pausada' | 'finalizada'
```
Y actualizar todos los usos: `sessions.queries.ts`, `queries.test.ts` (test de update status), y cualquier otro lugar que use `'paused'`.

---

### MED-03 — Sin restricción de unicidad para sesión activa en el esquema

**Archivo:** `electron/db/migrations/001_initial.sql`

**Problema:** No existe ningún constraint o índice parcial que impida tener múltiples filas con `status = 'activa'` simultáneamente. La función `getActiveSession()` usa `LIMIT 1`, retornando una fila arbitraria si hay más de una sesión activa. Esto es una inconsistencia de datos silenciosa.

**Fix requerido** (opción A — partial index, requiere SQLite 3.8.9+):
```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_session
  ON work_sessions (status)
  WHERE status = 'activa';
```

**Fix alternativo** (opción B — enforced en application layer): Agregar una verificación en `createSession()` que llame a `getActiveSession()` y lance un error descriptivo si ya existe una sesión activa.

---

### MED-04 — Branch no cubierto en `toggleChecklistItem` (null return)

**Archivo:** `electron/db/queries/checklist.queries.ts`, línea 38  
**Cobertura reportada:** Branch 50% en `checklist.queries.ts`

**Problema:** No hay test que verifique el comportamiento de `toggleChecklistItem` cuando el `id` no existe. La función retorna `null` en ese caso, pero el test suite no lo ejercita.

**Fix requerido:** Agregar test:
```typescript
it('should return null when toggling non-existent checklist item', () => {
  const result = toggleChecklistItem('non-existent-id', 1)
  expect(result).toBeNull()
})
```

---

### MED-05 — Branch no cubierto en `updateSession` cuando `input` está vacío

**Archivo:** `electron/db/queries/sessions.queries.ts`, línea 54  
**Cobertura reportada:** Branch 83.33% / línea 54 uncovered

**Problema:** El early return `if (!fields) return getSessionById(id)` nunca se ejercita. No hay test que invoque `updateSession(id, {})`.

**Fix requerido:** Agregar test:
```typescript
it('should return existing session when called with empty update input', () => {
  const session = createSession({ repo_name: 'r/repo', issue_id: 1, issue_title: 'T' })
  const result = updateSession(session.id, {})
  expect(result).not.toBeNull()
  expect(result!.id).toBe(session.id)
})
```

---

## ✅ Aspectos Correctos

| Aspecto | Estado |
|---|---|
| Todos los queries usan statements preparados (valores) | ✅ |
| `foreign_keys = ON` habilitado en `database.ts` con `db.pragma()` | ✅ |
| Singleton correctamente implementado con guard `if (db)` | ✅ |
| WAL mode configurado correctamente | ✅ |
| Sin uso de `any` explícito | ✅ |
| JSDoc en todas las funciones públicas | ✅ |
| `ON DELETE CASCADE` en todas las foreign keys | ✅ |
| Migraciones ejecutadas en orden alfabético | ✅ |
| `upsertNote` implementado correctamente con `INSERT OR REPLACE` | ✅ |
| `metrics.queries.ts` — queries de agregación en SQL puro sin ORM | ✅ |
| `getChecklistCompletionRate` maneja `NULL` de `SUM()` con `?? 0` | ✅ |
| UUIDs generados con `crypto.randomUUID()` (criptográficamente seguro) | ✅ |
| Test de CASCADE delete para templates funciona correctamente | ✅ |
| Cobertura de `electron/db/queries/` ≈ 98.86% stmts | ✅ |

---

## Resumen de Issues

| ID | Severidad | Archivo | Descripción |
|---|---|---|---|
| CRIT-01 | 🔴 Crítico | `sessions.queries.ts:47–53` | SQL injection por nombres de columna dinámicos en `updateSession` |
| MED-01 | 🟡 Medio | `database.ts` | 0% cobertura — `initDatabase`, `getDb` throw path, `closeDatabase` sin tests |
| MED-02 | 🟡 Medio | `session.types.ts:7` | `SessionStatus` mezcla español/inglés (`'paused'` vs `'activa'`) |
| MED-03 | 🟡 Medio | `001_initial.sql` | Sin constraint de unicidad para sesión activa |
| MED-04 | 🟡 Medio | `checklist.queries.ts:38` | Branch null return de `toggleChecklistItem` sin cobertura |
| MED-05 | 🟡 Medio | `sessions.queries.ts:54` | Branch empty-input early return de `updateSession` sin cobertura |

---

## Acción requerida

Resolver todos los issues antes de proceder al Feature 3. El orden sugerido:

1. **CRIT-01** — Agregar allowlist de columnas en `updateSession`
2. **MED-02** — Renombrar `'paused'` → `'pausada'` en el tipo y todos sus usos
3. **MED-03** — Agregar índice único parcial en la migración
4. **MED-04 + MED-05** — Agregar los dos tests faltantes
5. **MED-01** — Agregar tests para `database.ts` (pueden ser mínimos: test del throw y del close)
