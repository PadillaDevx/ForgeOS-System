# Code Review — Feature 2: Projects List UI Redesign

**Rama:** `feat/projects-db-layer`
**Fecha:** 2026-05-15
**Reviewer:** AI Agent (GitHub Copilot)
**Estado de tests:** ✅ 69/69 passing

---

## Resumen Ejecutivo

Feature 2 introduce una interfaz de proyectos completamente rediseñada con tarjetas ricas, filtros por estado, un modal de creación y componentes reutilizables de selección de color e icono. La calidad general del código es alta: tipado sólido, JSDoc en todos los archivos, estructura coherente con los patrones de la app y accesibilidad parcialmente implementada.

Sin embargo, se identificaron **2 problemas críticos bloqueantes** (hardcoded strings sin i18n + `window.confirm()` no fiable en Electron), **5 problemas medianos** mayoritariamente de accesibilidad y manejo de errores, y varias observaciones menores de performance y cobertura de tests.

---

## Archivos Revisados

| Archivo | Tipo |
|---|---|
| `src/constants/project.constants.ts` | Nuevo |
| `src/components/ui/ColorPalette.tsx` | Nuevo |
| `src/components/ui/IconPicker.tsx` | Nuevo |
| `src/components/ProjectCard.tsx` | Nuevo |
| `src/pages/Projects/ProjectsPage.tsx` | Reescrito |
| `src/i18n/translations.ts` | Modificado |
| `src/components/ui/__tests__/ColorPalette.test.ts` | Nuevo |
| `src/components/ui/__tests__/IconPicker.test.ts` | Nuevo |

---

## 🔴 Problemas Críticos (Bloqueantes)

### C-1: Strings hardcodeados en inglés — rompe i18n

**Archivos:** `src/pages/Projects/ProjectsPage.tsx`
**Severidad:** Crítica — la app tiene soporte explícito ES/EN y todos los strings deben pasar por `t()`

Tres strings en el modal de creación están hardcodeados en inglés y no pasan por el sistema de traducciones:

```tsx
// Campo Tags — ayuda inferior
<p className="mt-1 font-sans text-[10px] text-evergreen-muted">
    Separate tags with commas   {/* ← NO usa t() */}
</p>

// Campo Repo — etiqueta de opcionalidad
<span className="font-normal text-evergreen-muted">(optional)</span>  {/* ← NO usa t() */}

// Confirmación de borrado
const confirmed = window.confirm('Delete this project? This action cannot be undone.')  {/* ← NO usa t() */}
```

Estas claves deben agregarse a `TranslationKey` y a los objetos `es`/`en` de `translations.ts`.

---

### C-2: `window.confirm()` no es fiable en Electron con `contextIsolation`

**Archivo:** `src/pages/Projects/ProjectsPage.tsx` — función `handleDelete`
**Severidad:** Crítica — puede producir comportamiento silencioso en producción

```tsx
const handleDelete = async (id: string): Promise<void> => {
    const confirmed = window.confirm('Delete this project? This action cannot be undone.')
    // ...
}
```

En Electron con `contextIsolation: true` y `nodeIntegration: false` (configuración habitual de seguridad), `window.confirm()` está bloqueado o se muestra sin interacción de usuario en algunas versiones. El resultado es que la confirmación devuelve `false` silenciosamente o nunca se muestra. La app ya tiene el patrón de modales React (ver `session.endModal` en la página de sesión) que debe usarse aquí en su lugar.

---

## 🟡 Problemas Medianos

### M-1: Error handling silencioso en `loadProjects`, `handleCreate` y `handleDelete`

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`

```tsx
const loadProjects = async (): Promise<void> => {
    setLoading(true)
    try {
        const result = await ipc.listProjects()
        if (result.success && result.data) {
            setProjects(result.data)
        }
        // ← Si result.success === false, se silencia el error; el usuario ve la lista vacía
    } finally {
        setLoading(false)
    }
}

const handleCreate = async (input: CreateProjectInput): Promise<void> => {
    setCreating(true)
    try {
        const result = await ipc.createProject(input)
        if (result.success) {
            setShowCreateModal(false)
            void loadProjects()
        }
        // ← Si result.success === false, el modal se queda abierto sin ningún mensaje de error
    } finally {
        setCreating(false)
    }
}
```

`handleDelete` tampoco tiene `try/catch`; si el IPC lanza una excepción, el error es uncaught.

**Corrección esperada:** añadir un estado `error: string | null` y mostrarlo en la UI, siguiendo el patrón de `ReposPage`.

---

### M-2: Botón de borrado inaccesible para usuarios de teclado

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`

```tsx
<button
    className="absolute right-2 top-2 hidden ... group-hover/card:flex group-hover/card:opacity-100 ..."
>
```

El botón de borrado usa `hidden` y solo aparece con `group-hover/card`. Los usuarios que navegan con teclado (`Tab`) nunca pueden alcanzar este botón porque `hidden` retira el elemento del flujo de foco. Un usuario de teclado no puede borrar proyectos en absoluto.

**Corrección mínima:** usar `opacity-0 focus-within:opacity-100 group-hover/card:opacity-100` en lugar de `hidden/flex` para mantener el elemento en el DOM pero invisible visualmente, o añadir un menú de acciones accesible.

---

### M-3: El modal no cierra con la tecla Escape (violación WCAG 2.1 SC 2.1.2)

**Archivo:** `src/pages/Projects/ProjectsPage.tsx` — componente `CreateProjectModal`

El modal implementa `role="dialog"` y `aria-modal="true"` correctamente, pero no maneja la tecla Escape para cerrarse. Según WCAG 2.1 SC 2.1.2 (No Keyboard Trap), cuando el foco está atrapado en un modal, debe existir un mecanismo de teclado para salir.

**Corrección esperada:**
```tsx
// Añadir al div externo del modal:
onKeyDown={(e) => { if (e.key === 'Escape') onCancel() }}
```

---

### M-4: `IconPicker` declara `role="listbox"` sin navegación por teclado

**Archivo:** `src/components/ui/IconPicker.tsx`

```tsx
<div role="listbox" aria-label="Project icon">
    {PROJECT_ICONS.map((iconName) => (
        <button role="option" ... onClick={() => onChange(iconName)}>
```

El patrón ARIA `listbox/option` requiere navegación por flechas (↑↓←→) según las ARIA Authoring Practices. Sin esa lógica, el widget anuncia a los screen-readers un comportamiento que no existe. En contraste, `ColorPalette` sí implementa correctamente la navegación por flechas con `role="radiogroup"`.

**Opciones:** implementar `onKeyDown` análogo al de `ColorPalette`, o cambiar a `role="group"` con botones normales si la navegación por flechas no se va a implementar.

---

### M-5: `import * as LucideIcons` impide tree-shaking — bundle bloat duplicado

**Archivos:** `src/components/ProjectCard.tsx`, `src/components/ui/IconPicker.tsx`

```tsx
import * as LucideIcons from 'lucide-react'
const Icons = LucideIcons as unknown as Record<string, React.ComponentType<...>>
```

Este patrón importa toda la librería lucide-react (~1,500+ iconos) cuando solo se usan 20 iconos definidos en `PROJECT_ICONS`. Aparece duplicado en dos componentes.

La resolución dinámica por string es el motivo del cast, pero se puede solucionar con un mapa explícito en `project.constants.ts`:
```tsx
// En project.constants.ts:
import { Code, Server, Globe, ... } from 'lucide-react'
export const PROJECT_ICON_MAP: Record<string, React.ComponentType<...>> = { Code, Server, Globe, ... }
```

Esto eliminaría ambos `import *` y reduciría el bundle significativamente.

---

## 🔵 Observaciones Menores

### O-1: Recálculo de contadores de filtro en cada render — falta `useMemo`

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`

```tsx
const count =
    key === 'all'
        ? projects.length
        : projects.filter((p) => p.status === key).length  // ← ejecutado en cada render
```

El array `filterTabs` se recrea y los `.filter()` de contadores se ejecutan dentro del JSX. Con pocos proyectos es despreciable, pero es un patrón incorrecto que debería usar `useMemo`.

---

### O-2: `loadProjects` ausente en array de dependencias de `useEffect` — lint warning

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`

```tsx
useEffect(() => {
    void loadProjects()
}, [])  // ← eslint-plugin-react-hooks / exhaustive-deps reportaría advertencia
```

`loadProjects` está declarada dentro del componente y no en el dependency array. La solución más limpia es envolver `loadProjects` con `useCallback` o moverla fuera del componente.

---

### O-3: Tests no cubren rendering ni interacciones de los componentes

**Archivos:** `src/components/ui/__tests__/ColorPalette.test.ts`, `IconPicker.test.ts`

Los tests solo verifican que las constantes tienen el tamaño y valores correctos y que los componentes son funciones exportadas. No hay ningún test que verifique:
- Que `ColorPalette` renderiza 12 swatches
- Que llamar a un swatch invoca `onChange` con el hex correcto
- Que `aria-checked` cambia al seleccionar un color
- Que la navegación por flechas mueve el foco correctamente en `ColorPalette`
- Que `IconPicker` llama `onChange` con el nombre correcto al hacer click

Tampoco existe ningún archivo de test para `ProjectCard.tsx` ni `ProjectsPage.tsx`.

---

### O-4: Placeholder `"0h"` en `ProjectCard` fuera de i18n

**Archivo:** `src/components/ProjectCard.tsx`

```tsx
<span className="shrink-0 font-mono text-[10px] text-evergreen-muted">0h</span>
```

El JSDoc documenta que es un placeholder para Feature 3, lo cual es aceptable. Sin embargo, cuando Feature 3 implemente el tiempo real, el sufijo de unidad debería pasar por `t()` para soportar variaciones de localización.

---

### O-5: `handleCreate` hace full-reload en vez de actualización optimista

**Archivo:** `src/pages/Projects/ProjectsPage.tsx`

```tsx
if (result.success) {
    setShowCreateModal(false)
    void loadProjects()  // ← recarga todos los proyectos via IPC
}
```

Cuando la creación tiene éxito, `result.data` ya contiene el nuevo proyecto. Se podría agregar directamente a `projects` para evitar el round-trip extra: `setProjects((prev) => [result.data!, ...prev])`.

---

### O-6: Focus management en `ColorPalette` depende de estructura DOM frágil

**Archivo:** `src/components/ui/ColorPalette.tsx`

```tsx
const parent = e.currentTarget.parentElement?.parentElement
if (parent) {
    const buttons = parent.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    buttons[next]?.focus()
}
```

El código asume que `div[role="radiogroup"]` es el `parentElement.parentElement` del botón. Cualquier cambio en el JSX que añada un wrapper intermedio romperá silenciosamente la navegación por teclado. Es más robusto usar `e.currentTarget.closest('[role="radiogroup"]')`.

---

## Resumen de Hallazgos

| ID | Severidad | Descripción |
|---|---|---|
| C-1 | 🔴 Crítico | Strings hardcodeados sin i18n (`Separate tags with commas`, `(optional)`, confirm dialog) |
| C-2 | 🔴 Crítico | `window.confirm()` no fiable en Electron con `contextIsolation` |
| M-1 | 🟡 Medio | Error handling silencioso en `loadProjects`, `handleCreate`, `handleDelete` |
| M-2 | 🟡 Medio | Botón de borrado inaccesible para teclado (CSS `hidden`) |
| M-3 | 🟡 Medio | Modal no cierra con Escape (WCAG 2.1 SC 2.1.2) |
| M-4 | 🟡 Medio | `IconPicker` con `role="listbox"` sin navegación por teclado |
| M-5 | 🟡 Medio | `import * as LucideIcons` impide tree-shaking (bundle bloat, duplicado en 2 archivos) |
| O-1 | 🔵 Menor | Contadores de filtro recalculados en cada render, falta `useMemo` |
| O-2 | 🔵 Menor | `loadProjects` ausente en deps de `useEffect` |
| O-3 | 🔵 Menor | Tests sin rendering ni interacciones; sin tests para `ProjectCard` y `ProjectsPage` |
| O-4 | 🔵 Menor | Placeholder `"0h"` no en i18n |
| O-5 | 🔵 Menor | Full-reload al crear proyecto en vez de actualización optimista |
| O-6 | 🔵 Menor | Focus management en `ColorPalette` depende de estructura DOM frágil |

---

## Veredicto

### ❌ NEEDS_CHANGES

Los problemas **C-1** y **C-2** son bloqueantes: C-1 rompe la internacionalización (requisito funcional de la app) y C-2 puede hacer que la confirmación de borrado no funcione en producción en Electron. Ambos deben resolverse antes de mergear.

Los problemas **M-2**, **M-3** y **M-4** son deficiencias de accesibilidad que deben abordarse dado que la app ya tiene ARIA implementado en otros componentes. **M-5** (bundle bloat) debe resolverse para no sentar un patrón incorrecto que se replique en features futuros.

La arquitectura general, el tipado TypeScript, la composición de componentes y el diseño visual son de alta calidad. Con los fixes indicados este Feature puede ser aprobado.
