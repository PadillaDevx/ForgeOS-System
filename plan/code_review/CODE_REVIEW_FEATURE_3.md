# Code Review — Feature 3: Project Detail View & Tabs

**Rama:** `feat/projects-db-layer`
**Fecha:** 2026-05-15
**Revisor:** AI Code Review Agent
**Tests:** 83/83 ✓ (6 suites, `vitest run`)

---

## Resumen

Feature 3 introduce `ProjectDetailPage` con arquitectura de 5 tabs (General, GitHub, Issues, Sessions, Validation placeholder), rutas nuevas, y lógica de edición/archivo en `GeneralTab`. El código está bien estructurado, no se encontraron vulnerabilidades de seguridad críticas ni memory leaks. Los problemas identificados son principalmente de ineficiencia en fetching de datos, accesibilidad incompleta en formularios, y un fallo silencioso en la acción de archivo.

---

## CRÍTICOS

_No se encontraron issues críticos._

---

## MEDIANOS

### M-1 · `GitHubTab` fetchea TODOS los repos para encontrar uno
**Archivo:** `src/pages/Projects/tabs/GitHubTab.tsx` — líneas 49–59

```tsx
const result = await ipc.getRepos()
// ...
const found = result.data.find(
    (r) => r.full_name === project.repoName || r.name === project.repoName
)
```

Se llama a `ipc.getRepos()` que descarga **todos** los repositorios paginados del usuario solo para hacer un `Array.find`. Si el usuario tiene 100+ repos esto transfiere datos innecesarios por IPC. El bridge ya expone `getRepoByName` o podría usarse el endpoint `GET /repos/{owner}/{repo}` via un canal dedicado. Adicionalmente, el fallback `r.name === project.repoName` (sin owner) puede causar matches ambiguos entre repos de distintas organizaciones que compartan nombre.

**Impacto:** Performance — latencia innecesaria y mayor uso de memoria en datasets grandes.

---

### M-2 · `SessionsTab` usa `getAllSessions()` en lugar de `getSessionsByRepo()`
**Archivo:** `src/pages/Projects/tabs/SessionsTab.tsx` — líneas 58–72

```tsx
const result = await ipc.getAllSessions()
// ...
const filtered = project.repoName
    ? result.data.filter((s) => s.repo_name === project.repoName)
    : []
```

El bridge ya expone `getSessionsByRepo(repoName)` que hace exactamente este filtro en el proceso principal, sin transferir todas las sesiones al renderer. El comentario dice "Feature 7 will replace this with `sessions:get-by-project`", pero eso no justifica usar `getAllSessions()` ahora — `getSessionsByRepo` produce el mismo resultado filtrado de forma más eficiente. El comentario es engañoso sobre la disponibilidad de alternativas actuales.

**Impacto:** Performance — transfiere todos los datos de sesiones por IPC cuando solo se necesita un subconjunto.

---

### M-3 · `handleArchive` falla silenciosamente
**Archivo:** `src/pages/Projects/tabs/GeneralTab.tsx` — líneas 123–136

```tsx
const handleArchive = async (): Promise<void> => {
    setArchiving(true)
    try {
        const result = await ipc.archiveProject(project.id)
        if (result.success && result.data) {
            onProjectUpdate(result.data)
            setShowArchiveConfirm(false)
        }
        // ← si result.success === false, no hay feedback al usuario
    } catch {
        // Fail silently — archive is best-effort
    } finally {
        setArchiving(false)
    }
}
```

Si el IPC devuelve `{ success: false }` o lanza, el panel de confirmación permanece abierto pero el usuario no recibe ningún mensaje de error. A diferencia de `handleSave` que tiene `setSaveError`, `handleArchive` carece de estado de error equivalente.

**Impacto:** UX — el usuario no puede distinguir si la acción de archivo falló o está pendiente.

---

### M-4 · Todos los `<label>` del formulario carecen de `htmlFor` / `id`
**Archivo:** `src/pages/Projects/tabs/GeneralTab.tsx` — bloque edit mode (~líneas 139–260)

```tsx
<label className="mb-1.5 block ...">
    {t('projects.name')} <span className="text-red-400">*</span>
</label>
<input type="text" value={name} onChange={...} autoFocus ... />
```

Ningún `<label>` tiene `htmlFor` y ningún `<input>`/`<select>` tiene `id`. Esto viola WCAG 2.1 SC 1.3.1 — los lectores de pantalla no pueden asociar programáticamente la etiqueta con su control. El patrón se repite en los 7 campos del formulario de edición y también en el modal `CreateProjectModal` de `ProjectsPage.tsx`.

**Impacto:** Accesibilidad — falla para usuarios que usan screen readers o navegan por teclado usando labels como activadores de foco.

---

### M-5 · Ruta `PROJECT_DETAIL_TAB` registrada pero el parámetro `:tab` nunca se lee
**Archivos:** `src/App.tsx` (~línea 98), `src/constants/routes.constants.ts` (línea 13)

```tsx
<Route path={ROUTES.PROJECT_DETAIL_TAB} element={<ProjectDetailPage />} />
// ROUTES.PROJECT_DETAIL_TAB = '/projects/:id/:tab'
```

`ProjectDetailPage` ignora el param `:tab` de la URL; el tab activo es puro estado React. Navegar a `/projects/abc-123/sessions` renderiza el tab `general` silenciosamente. Un usuario que comparta esa URL verá comportamiento inesperado. O se sincroniza `activeTab` con el param URL en un `useEffect`, o se elimina la ruta `PROJECT_DETAIL_TAB` para no crear expectativas falsas.

**Impacto:** Bug de comportamiento — deep-linking de tabs no funciona a pesar de que la ruta está definida.

---

## MENORES

### m-1 · Patrón ARIA de tabs incompleto
**Archivo:** `src/pages/Projects/ProjectDetailPage.tsx` — líneas ~205–235

- Los `<button role="tab">` no tienen `id`, por lo que `tabpanel` no puede usar `aria-labelledby`.
- El `tabpanel` usa `aria-label` con texto dinámico en lugar de `aria-labelledby` apuntando al tab activo.
- No hay navegación por flechas (←/→) entre tabs (patrón WAI-ARIA Authoring Practices 1.2).
- `focus:outline-none` en los botones de tab elimina el indicador de foco visible sin reemplazarlo.

---

### m-2 · Inconsistencia de componente en el CTA "Ir a General"
**Archivos:** `GitHubTab.tsx` línea ~73 vs `IssuesTab.tsx` línea ~100

`GitHubTab` usa `<Button variant="primary" size="sm">` para el CTA "Go to General". `IssuesTab` usa un `<button>` nativo con clases Tailwind manuales para la misma acción. Inconsistencia visual y de comportamiento; el componente `Button` centraliza lógica de focus/disabled.

---

### m-3 · `GitHubTab` no ofrece retry en estado de error
**Archivo:** `src/pages/Projects/tabs/GitHubTab.tsx` — líneas ~92–98

El estado de error renderiza un `EmptyState` sin ninguna acción para reintentar la carga. El usuario debe navegar fuera y volver para reintentar.

---

### m-4 · `SessionsTab` muestra "sin sesiones" cuando no hay `repoName`
**Archivo:** `src/pages/Projects/tabs/SessionsTab.tsx` — líneas ~83–92

Si el proyecto no tiene `repoName`, el array filtrado es `[]` y se muestra `t('projects.noSessions')`. Sería más útil mostrar un estado explícito de "enlaza un repositorio primero", similar al comportamiento de `GitHubTab` e `IssuesTab`.

---

### m-5 · Cobertura de tests superficial
**Archivo:** `src/pages/Projects/__tests__/ProjectDetailPage.test.ts`

Los tests solo verifican que los componentes son funciones y que tienen la aridad correcta. No hay cobertura de: fetching de datos, estados de error, transición de tabs, lógica de edición, ni acción de archivo. La limitación está documentada en el propio archivo (entorno `node`), pero la cobertura efectiva de Feature 3 es mínima.

---

### m-6 · Non-null assertion redundante en `IssuesTab`
**Archivo:** `src/pages/Projects/tabs/IssuesTab.tsx` — línea ~113

```tsx
const parts = project.repoName!.split('/')
```

Está dentro de un bloque `useEffect` que ya tiene `if (!project.repoName) return` como guard. El `!` es seguro pero redundante. Mejor usar la variable directamente sin la aserción.

---

## Veredicto

```
NEEDS_CHANGES
```

Hay 5 issues medianos a resolver antes de merge: dos ineficiencias de fetching (M-1, M-2) que escalan mal con el volumen de datos, un fallo silencioso en una acción destructiva (M-3), accesibilidad de formulario rota sistemáticamente (M-4), y una ruta que promete deep-linking pero no lo implementa (M-5). Los issues menores pueden quedar como tech debt documentado.
