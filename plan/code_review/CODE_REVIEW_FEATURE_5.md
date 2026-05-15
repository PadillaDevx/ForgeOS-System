# Code Review — Feature 5: Validation Tab UI

**Rama:** `feat/projects-db-layer`
**Fecha:** 2026-05-15
**Archivos revisados:**
- `src/components/validation/CriticalityBadge.tsx`
- `src/components/validation/StatusButton.tsx`
- `src/components/validation/ValidationItemRow.tsx`
- `src/components/validation/PhaseCard.tsx`
- `src/components/validation/ValidationSummaryHeader.tsx`
- `src/pages/Projects/tabs/ValidationTab.tsx`
- `src/components/validation/__tests__/validation.test.tsx`

---

## Resumen

La feature implementa un sistema de validación completo: fases arrastrables (dnd-kit), ítems con estado/criticidad, edición inline, notas y resumen estadístico. La arquitectura es sólida, el código está bien estructurado y los 133 tests pasan. Sin embargo, hay **2 bugs críticos** (uno de pérdida silenciosa de datos y otro de fallos IPC sin feedback), varios problemas medianos de accesibilidad y optimistic-update incompleto, y algunos menores de rendimiento y a11y.

---

## 🔴 Críticos

### C-1: Las notas nunca se persisten (pérdida silenciosa de datos)

**Archivo:** `src/components/validation/ValidationItemRow.tsx`

```tsx
const commitNotes = (): void => {
    const trimmed = notesValue.trim()
    if (trimmed !== (item.notes ?? '')) {
        // Persist notes via updateItemStatus (notes param) — caller handles IPC
        onStatusChange(item.id, item.status) // re-use to trigger save with notes
    }
    setShowNotes(false)
}
```

**Problema:** El comentario asume que `onStatusChange` pasará `notesValue` al IPC, pero `notesValue` es estado local privado de `ValidationItemRow` — jamás se pasa hacia afuera. `PhaseCard.handleStatusChange` sólo llama a `ipc.validationUpdateItemStatus(itemId, status)`, sin parámetro de notas. El campo `notes` no tiene callback propio en la interfaz de props (`onUpdateNotes` no existe). Toda edición de notas se **descarta silenciosamente** al hacer blur en el textarea.

**Fix necesario:** Añadir `onUpdateNotes: (itemId: string, notes: string) => void` a `ValidationItemRowProps` y llamarlo en `commitNotes`, mapeado a `ipc.validationUpdateItem(itemId, { notes })` en `PhaseCard`.

---

### C-2: Fallos de IPC silenciados sin feedback al usuario

**Archivo:** `src/components/validation/PhaseCard.tsx`

```tsx
const handleStatusChange = async (itemId: string, status: ValidationStatus): Promise<void> => {
    const res = await ipc.validationUpdateItemStatus(itemId, status)
    if (res.success && res.data) {
        setItems((prev) => prev.map((it) => (it.id === itemId ? res.data! : it)))
        onItemsChange(phase.id)
    }
    // res.success === false → sin revert, sin toast, sin log
}
```

El mismo patrón se repite en `handleUpdateText`, `handleUpdateCriticality`, `handleRemoveFromPhase` y `handleDeleteItem`: si el IPC falla, la UI queda en un estado inconsistente (el estado optimista del ítem permanece, pero el dato no se guardó en DB). El usuario no recibe ningún aviso.

Asimismo, `ValidationTab.handleDeletePhase` elimina la fase del estado sin verificar el éxito del IPC:

```tsx
const handleDeletePhase = useCallback(async (phaseId: string): Promise<void> => {
    await ipc.validationDeletePhase(phaseId)
    setPhases((prev) => prev.filter((p) => p.id !== phaseId))  // sin comprobar éxito
    void refreshSummary()
}, [refreshSummary])
```

**Fix necesario:** Añadir bloque `else` (o `try/catch`) con revert del estado y notificación al usuario (toast/banner de error) en todos los handlers IPC críticos.

---

## 🟡 Medianos

### M-1: `handleMoveUp` / `handleMoveDown` no revierten el optimistic update

**Archivo:** `src/pages/Projects/tabs/ValidationTab.tsx`

```tsx
const handleMoveUp = useCallback(async (phaseId: string): Promise<void> => {
    const reordered = arrayMove(phases, idx, idx - 1)
    setPhases(reordered)                                          // optimistic
    await ipc.validationReorderPhases(project.id, ...)           // si falla, no hay revert
}, [phases, project.id])
```

`handleDragEnd` sí revierte (`setPhases(phases)` en el `else`), pero `handleMoveUp`/`handleMoveDown` no. Inconsistencia en el contrato de robustez.

---

### M-2: Botón de eliminar ítem inaccesible a teclado y dispositivos táctiles

**Archivo:** `src/components/validation/ValidationItemRow.tsx`

```tsx
{isHovered && (
    <button type="button" onClick={handleDeleteClick} ...>
        {confirmDelete ? <span>del?</span> : <Trash2 size={13} />}
    </button>
)}
```

`isHovered` sólo se activa mediante `onMouseEnter`. Usuarios de teclado o pantallas táctiles **nunca** pueden eliminar ítems. Además, `confirmDelete` no tiene `onBlur` de reset (a diferencia del botón de eliminar fase en `PhaseCard` que sí lo tiene), dejando el estado `confirmDelete: true` atrapado si el usuario hace click y luego tabula.

---

### M-3: Drag & drop sin soporte de teclado (KeyboardSensor ausente)

**Archivo:** `src/pages/Projects/tabs/ValidationTab.tsx`

```tsx
const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
)
```

Solo se registra `PointerSensor`. dnd-kit ofrece `KeyboardSensor` que permite reordenar fases con teclas de flecha. Sin él, el drag handle tiene `aria-label="Drag to reorder"` pero pulsar Enter/Space sobre él no inicia ninguna interacción. Los botones ▲/▼ son un buen complemento, pero no reemplazan un drag accesible.

---

### M-4: Memory leak potencial en el loader de ítems de `PhaseCard`

**Archivo:** `src/components/validation/PhaseCard.tsx`

```tsx
useEffect(() => {
    if (!expanded) return
    const load = async (): Promise<void> => {
        setLoadingItems(true)
        try {
            const res = await ipc.validationGetPhaseItems(phase.id)
            if (res.success && res.data) setItems(res.data)
        } finally {
            setLoadingItems(false)
        }
    }
    void load()
}, [phase.id, expanded])
```

No hay cleanup ni abort. Si el componente se desmonta mientras la petición IPC está en vuelo, se llamará `setItems`/`setLoadingItems` sobre un componente desmontado. En React 18 ya no produce crash, pero puede generar actualizaciones fantasma si el componente remonta rápidamente con el mismo `phase.id`.

**Fix:** Añadir flag de cancelación con `let cancelled = false` y `return () => { cancelled = true }`, o usar `AbortController` si el IPC lo admite.

---

### M-5: Re-renders innecesarios — handlers en `PhaseCard` sin `useCallback`

**Archivo:** `src/components/validation/PhaseCard.tsx`

Los handlers `handleStatusChange`, `handleUpdateText`, `handleUpdateCriticality`, `handleRemoveFromPhase`, `handleDeleteItem` y `commitNewItem` se redefinen en cada render de `PhaseCard`. Como se pasan como props a cada `ValidationItemRow`, todos los ítems re-renderizan cuando cambia cualquier estado del padre (p. ej. `addingItem`, `loadingItems`, `newItemText`). Con listas largas, esto es un costo observable.

---

## 🔵 Menores

### m-1: `focus:outline-none` sin fallback `focus-visible`

Todos los botones e inputs interactivos usan `focus:outline-none` a secas, eliminando el ring de foco para usuarios de teclado. El patrón correcto en Tailwind es `focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400` para mantener accesibilidad sin afectar la estética con el mouse.

Afecta: todos los botones en `PhaseCard`, `ValidationItemRow`, `StatusButton`, `ValidationTab`.

---

### m-2: `aria-expanded` ausente en botón de colapso de fase

**Archivo:** `src/components/validation/PhaseCard.tsx`

```tsx
<button
    aria-label={expanded ? 'Collapse phase' : 'Expand phase'}
    ...
>
```

El `aria-label` cambia, pero `aria-expanded={expanded}` es el atributo semántico estándar para este patrón. Los lectores de pantalla lo esperan para anunciar el estado correctamente.

---

### m-3: Tests cubren solo lógica pura, sin cobertura de rendering

**Archivo:** `src/components/validation/__tests__/validation.test.tsx`

Los tests verifican `nextStatus`, los mapas de clases/etiquetas y el cálculo de progreso, pero no hay tests de rendering con `@testing-library/react`. Quedan sin cobertura:
- Que `StatusButton` llame a `onClick` con el status correcto al hacer click.
- Que `CriticalityBadge` renderice el texto y la clase correcta según la prop.
- Que `ValidationSummaryHeader` muestre los valores del `summary`.
- Que `ValidationItemRow` entre en modo edición al hacer click/Enter sobre el texto.

---

### m-4: Objeto de opciones de `useSensor` recreado en cada render

**Archivo:** `src/pages/Projects/tabs/ValidationTab.tsx`

```tsx
useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
```

El objeto `{ activationConstraint: { distance: 5 } }` es nuevo en cada render. Aunque dnd-kit probablemente lo memoíza internamente, el patrón correcto es elevar la constante fuera del componente o memorizarla con `useMemo`.

---

### m-5: `span[role="button"]` podría ser `button` nativo

**Archivos:** `ValidationItemRow.tsx` y `PhaseCard.tsx`

Los spans con `role="button"` + `tabIndex={0}` + `onKeyDown` son funcionalmente equivalentes a un `<button>`, pero el elemento nativo ofrece semántica mejor, soporte de formularios y eventos de teclado (Space/Enter) por defecto sin necesidad de handlers manuales.

---

## Veredicto

| Categoría | Cant. |
|-----------|-------|
| 🔴 Críticos | 2 |
| 🟡 Medianos | 5 |
| 🔵 Menores  | 5 |

**❌ NO aprobado para merge.**

Los dos críticos son bloqueantes: **C-1** (notas perdidas en silencio) es una regresión funcional confirmada — el usuario edita, guarda y los datos desaparecen. **C-2** (fallos IPC sin feedback ni revert) hace la UI infiable bajo condiciones de error. Ambos deben corregirse antes de merge. Los medianos M-2 y M-3 (accesibilidad de delete y teclado en dnd) son recomendados resolver también en la misma iteración dada la complejidad baja del fix.

