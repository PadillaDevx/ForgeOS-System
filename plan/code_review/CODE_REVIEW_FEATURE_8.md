# Code Review — Feature 8: Project Metrics

**Rama:** `feat/projects-db-layer`  
**Fecha:** 2026-05-15  
**Revisor:** GitHub Copilot (Claude Sonnet 4.6)  
**Estado tests:** ✅ 196/196 passing

---

## Archivos revisados

| Archivo | Tipo |
|---|---|
| `electron/db/queries/project-metrics.queries.ts` | Nuevo |
| `electron/ipc/projects.ipc.ts` | Modificado (handler `get-metrics`) |
| `src/pages/Projects/tabs/GeneralTab.tsx` | Modificado (sección metrics) |
| `electron/db/__tests__/metrics.test.ts` | Nuevo |
| `docs/architecture/projects.md` | Nuevo |
| `docs/architecture/validation.md` | Nuevo |

---

## Resumen ejecutivo

La implementación es sólida: todos los tests pasan, la estructura de capas es consistente con el resto del proyecto, y la UI maneja correctamente loading y empty state. No hay issues críticos. Se identifican **4 issues medios** y **3 bajos**.

---

## Issues Críticos

_Ninguno._

---

## Issues Medios

### M1 — `getValidationProgressByDay`: `LIMIT 30` no equivale a "últimos 30 días"

**Archivo:** `electron/db/queries/project-metrics.queries.ts` · línea 63

```sql
-- Query actual
SELECT date(validated_at) AS day, COUNT(*) AS count
FROM validation_items
WHERE project_id = ?
  AND validated_at IS NOT NULL
GROUP BY day
ORDER BY day DESC
LIMIT 30
```

**Problema:** El comentario y la documentación dicen "last 30 days", pero `LIMIT 30` limita a las **30 fechas con actividad más recientes de toda la historia**, no a los últimos 30 días del calendario. Para un proyecto con actividad esporádica, los datos del gráfico podrían venir de meses o años atrás, con la etiqueta de "progreso reciente".

**Fix recomendado:** Agregar un filtro de rango antes del `LIMIT`:
```sql
WHERE project_id = ?
  AND validated_at IS NOT NULL
  AND validated_at >= date('now', '-30 days')
```

---

### M2 — `getValidationProgressByDay`: cuenta ítems `broken`/`partial` como "progreso"

**Archivo:** `electron/db/queries/project-metrics.queries.ts` · línea 63  
**Archivo relacionado:** `src/pages/Projects/tabs/GeneralTab.tsx` · sección métricas

**Problema:** La query cuenta **todos** los ítems con `validated_at IS NOT NULL` sin importar el `status`. Un ítem marcado como `broken` o `partial` incrementa el contador de "daily progress". La UI lo etiqueta con `t('metrics.dailyProgress')`, implicando avance positivo. Un spike de ítems rotos se ve idéntico a un spike de validaciones exitosas en el gráfico de barras.

**Fix recomendado — opción A** (contar solo validaciones con resultado positivo):
```sql
AND status IN ('ok', 'partial')
```

**Fix recomendado — opción B** (ajustar semántica sin cambiar datos): renombrar la clave i18n a `metrics.validationActivity` y actualizar el label a "Actividad de validación".

---

### M3 — `preload.ts`: `projectGetMetrics` rompe la convención `verbNoun`

**Archivo:** `electron/preload.ts` · línea 147

```typescript
// Todas las demás funciones de proyectos siguen verbNoun:
listProjects, getProjectById, createProject, updateProject, archiveProject, deleteProject

// La nueva usa nounVerb:
projectGetMetrics   // ← invertido
```

**Problema:** Rompe la consistencia del objeto API expuesto al renderer. Quien lee el preload directamente (o usa autocompletado) encontrará `projectGetMetrics` al buscar funciones de `project*` en lugar de `get*`.

**Fix recomendado:** Renombrar en `preload.ts` a `getProjectMetrics` y actualizar la referencia en `ipc.bridge.ts`:
```typescript
// preload.ts
getProjectMetrics: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_GET_METRICS, projectId),

// ipc.bridge.ts
return getApi().getProjectMetrics(projectId) as Promise<IpcResponse<ProjectMetrics>>
```

---

### M4 — `GeneralTab.tsx`: `key={m.phaseName}` frágil con fases de nombre duplicado

**Archivo:** `src/pages/Projects/tabs/GeneralTab.tsx` · lista de unstable modules

```tsx
{metrics.unstableModules.map((m) => (
    <li key={m.phaseName} ...>
```

**Problema:** El esquema de `validation_phases` no tiene constraint `UNIQUE(project_id, name)`, por lo que dos fases pueden compartir nombre. Si ocurre, React usará el mismo key para dos nodos distintos, causando bugs de reconciliación silenciosos (elementos no renderizan o el DOM se desincroniza).

**Fix recomendado — opción A** (mínimo cambio):
```tsx
key={`${m.phaseName}-${index}`}
```

**Fix recomendado — opción B** (más robusto): incluir `phaseId` en `UnstableModule` desde la query y usarlo como key.

---

## Issues Bajos

### L1 — Test faltante: comportamiento del `LIMIT` en `getValidationProgressByDay`

**Archivo:** `electron/db/__tests__/metrics.test.ts`

La suite cubre bien los casos básicos, pero no hay ningún test que verifique:
- Que se devuelven máximo 30 entradas cuando hay más de 30 días con actividad.
- Que el orden final devuelto es ascendente (el JSDoc documenta explícitamente que se invierte el resultado para que los charts rendericen izquierda-derecha).

El test "groups items correctly by day" verifica el orden relativo de 2 días, pero no el contrato del `LIMIT`.

---

### L2 — `GeneralTab.tsx`: sin guard de desmontaje en el fetch asíncrono

**Archivo:** `src/pages/Projects/tabs/GeneralTab.tsx` · `useEffect` de métricas

```typescript
useEffect(() => {
    if (isEditing) return
    setMetricsLoading(true)
    ipc.getProjectMetrics(project.id)
        .then((res) => {
            if (res.success && res.data) setMetrics(res.data)
        })
        .catch(() => { /* metrics are non-critical; ignore errors */ })
        .finally(() => setMetricsLoading(false))
}, [project.id, isEditing])
```

**Problema:** Si el usuario navega fuera del tab antes de que la promesa resuelva, los callbacks `.then/.finally` intentan actualizar estado de un componente desmontado. En React 18 no produce crash pero sí es un memory leak latente.

**Fix recomendado:**
```typescript
useEffect(() => {
    if (isEditing) return
    let cancelled = false
    setMetricsLoading(true)
    ipc.getProjectMetrics(project.id)
        .then((res) => {
            if (!cancelled && res.success && res.data) setMetrics(res.data)
        })
        .catch(() => {})
        .finally(() => { if (!cancelled) setMetricsLoading(false) })
    return () => { cancelled = true }
}, [project.id, isEditing])
```

---

### L3 — `docs/architecture/projects.md`: typo en tabla de canales IPC

**Archivo:** `docs/architecture/projects.md` · tabla IPC channels

```
| `projects:update` | `handleUpdate Project` | Partially updates project fields |
```

`handleUpdate Project` tiene un espacio en medio. El nombre real de la función es `handleUpdateProject`.

---

## Positivos destacados

- **Query layer limpio:** Los tres helpers en `project-metrics.queries.ts` son simples, enfocados y sin side effects. El patrón de prepared statements inline (justificado en el JSDoc por el ciclo de inicialización de la DB) es consistente con todo el proyecto.
- **IPC handler robusto:** `handleGetProjectMetrics` valida el input antes de tocar la DB. Las tres queries se ejecutan independientemente (sin transacción innecesaria ya que son lecturas). Errores propagados como `IpcResponse<T>`.
- **Tests de calidad:** `metrics.test.ts` tiene helpers reutilizables bien factorizados (`insertProject`, `insertSession`, `insertPhase`, `insertItem`, `linkItemToPhase`) y cubre edge cases importantes: isolation entre proyectos, `null` duration, límite de 5 módulos, mezcla de statuses.
- **UI correctamente estructurada:** Skeleton loading con `aria-busy`, empty states diferenciados por sección, y el chart solo se renderiza si hay datos — sin over-engineering.
- **Documentación:** Los dos archivos en `docs/architecture/` son claros y completos, con ERDs Mermaid, tablas de tipos, y descripciones de todos los canales IPC.

---

## Tabla resumen

| ID | Severidad | Archivo | Descripción |
|---|---|---|---|
| M1 | **Medio** | `project-metrics.queries.ts` | `LIMIT 30` ≠ "últimos 30 días calendario" |
| M2 | **Medio** | `project-metrics.queries.ts` | Broken/partial cuentan como "progreso" en el gráfico |
| M3 | **Medio** | `preload.ts` | `projectGetMetrics` rompe convención `verbNoun` |
| M4 | **Medio** | `GeneralTab.tsx` | `key={m.phaseName}` frágil con fases de nombre duplicado |
| L1 | Bajo | `metrics.test.ts` | Sin test para comportamiento del LIMIT en daily progress |
| L2 | Bajo | `GeneralTab.tsx` | Sin cleanup guard en fetch asíncrono de métricas |
| L3 | Bajo | `docs/architecture/projects.md` | Typo: `handleUpdate Project` (espacio extra) |
