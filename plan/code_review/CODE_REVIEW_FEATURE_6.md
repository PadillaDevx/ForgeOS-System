# Code Review — Feature 6: Phase 3C — Create `validation.service.ts`

**Date:** 2026-05-16
**Reviewer:** GitHub Copilot
**Branch:** `feat/projects-db-layer` (uncommitted working tree)
**Files reviewed:**
- `src/services/validation.service.ts` _(new)_
- `src/services/__tests__/validation.service.test.ts` _(new)_
- `src/pages/Projects/tabs/ValidationTab.tsx` _(modified)_
- `src/components/validation/TemplatesModal.tsx` _(modified)_
- `src/components/validation/PhaseCard.tsx` _(modified)_

---

## Summary

Feature 6 creates `src/services/validation.service.ts` as the single legal caller for all validation-related IPC bridge functions — 19 exported functions covering phase CRUD, item CRUD, validation summary, JSON import, and template CRUD. `ValidationTab.tsx`, `TemplatesModal.tsx`, and `PhaseCard.tsx` are updated to consume the new service instead of calling `ipc.bridge` directly.

**The core objective is fully achieved:** zero direct `ipc.bridge` imports remain in any of the three UI files, and all 12 IPC call sites in the diff are correctly redirected to `validationService.*`. The new service file itself is exemplary: correct Spanish header (no `@file`/`@description` tags), complete Spanish JSDoc on all 19 functions, consistent function signature forwarding, and an import path that is accurate (`'./ipc.bridge'`). The 31 unit tests cover all functions with success paths, error propagation, and optional-parameter variants.

The primary concern is the same recurring issue from Features 3, 4, and 5: **all three modified UI files carry English file headers in the non-standard `@file`/`@description` format**. Additionally, the inline documentation inside those files (component JSDoc, section separators, JSX comments) remains entirely in English. These were pre-existing, but the project standard requires translation when a file is modified.

---

## Test Results

```
✓ src/services/__tests__/validation.service.test.ts  (31 tests)

Test Files  16 passed (16)
      Tests  297 passed (297)
   Duration  1.17s
```

All 297 tests pass. The 31 new tests are correctly isolated (ipc.bridge is fully mocked via `vi.mock`), written in Spanish, and cover all 19 service functions.

---

## Critical Issues

### C1 — `PhaseCard.tsx`: English file header with non-standard tags

**File:** [src/components/validation/PhaseCard.tsx](../../src/components/validation/PhaseCard.tsx)

The file was modified in this feature but the header was not translated. It still uses the non-standard `@file`/`@description` tag format in English — the same violation corrected in Features 3, 4, and 5.

**Current:**
```ts
/**
 * @file PhaseCard.tsx
 * @description A draggable card representing a ValidationPhaseWithProgress.
 * Supports inline name editing, expand/collapse, reordering via dnd-kit,
 * and an inline "add item" form at the bottom of the item list.
 */
```

**Required (Spanish, plain-text format per PLAN.md):**
```ts
/**
 * PhaseCard.tsx
 *
 * Tarjeta arrastrable que representa una fase de validación con progreso.
 * Soporta edición de nombre inline, colapsar/expandir, reordenamiento
 * vía dnd-kit y un formulario de añadir ítem al final de la lista.
 *
 * Llama a validationService para todas las operaciones de fases e ítems.
 */
```

---

### C2 — `TemplatesModal.tsx`: English file header with non-standard tags

**File:** [src/components/validation/TemplatesModal.tsx](../../src/components/validation/TemplatesModal.tsx)

Same violation: the file was modified and the header was not translated.

**Current:**
```ts
/**
 * @file TemplatesModal.tsx
 * @description Modal for managing validation templates: list, apply, delete,
 * and save the current project as a template.
 */
```

**Required:**
```ts
/**
 * TemplatesModal.tsx
 *
 * Modal para gestionar plantillas de validación: listar, aplicar, eliminar
 * y guardar el proyecto actual como nueva plantilla.
 *
 * Delega todas las operaciones de plantillas a validationService.
 */
```

---

### C3 — `ValidationTab.tsx`: English file header with non-standard tags

**File:** [src/pages/Projects/tabs/ValidationTab.tsx](../../src/pages/Projects/tabs/ValidationTab.tsx)

Same violation.

**Current:**
```ts
/**
 * @file ValidationTab.tsx
 * @description Validation tab for the project detail view. Renders a summary header,
 * a sortable list of phase cards, and controls to add phases or import JSON.
 */
```

**Required:**
```ts
/**
 * ValidationTab.tsx
 *
 * Pestaña de validación en la vista de detalle del proyecto.
 * Renderiza el encabezado de resumen, la lista ordenable de tarjetas de fase
 * y los controles para añadir fases o importar desde JSON.
 *
 * Delega todas las llamadas IPC a validationService.
 */
```

---

## Major Issues

### M1 — `ValidationTab.tsx`: Component JSDoc, prop JSDoc, and section separators in English

**File:** [src/pages/Projects/tabs/ValidationTab.tsx](../../src/pages/Projects/tabs/ValidationTab.tsx)

Beyond the header, the following documentation blocks inside the file remain in English:

**Prop comment (line 49):**
```ts
interface ValidationTabProps {
    /** Current project. */
    project: Project
}
```
→ Must be: `/** Proyecto actual. */`

**Component JSDoc (lines 56–58):**
```ts
/**
 * ValidationTab — renders the full validation workflow UI for a project,
 * including a summary header, draggable phase cards, and add/import controls.
 */
```
→ Must be translated to Spanish.

**Section separators (all English):**
```ts
// ── Data fetching ──────────────────────────────────────────────────────────
// ── Refresh summary after item changes ─────────────────────────────────────
// ── Drag & drop ─────────────────────────────────────────────────────────────
// ── Move up / down (keyboard-friendly alternative) ──────────────────────────
// ── Phase CRUD ──────────────────────────────────────────────────────────────
// ── Import JSON ─────────────────────────────────────────────────────────────
// ── Templates ───────────────────────────────────────────────────────────────
// ── Add phase ───────────────────────────────────────────────────────────────
// ── Loading ─────────────────────────────────────────────────────────────────
// ── Render ──────────────────────────────────────────────────────────────────
```

**JSX block comments (all English):**
```tsx
{/* Error banner */}
{/* Summary header */}
{/* Toolbar */}
{/* Phase list with DnD */}
{/* Import preview modal */}
{/* Templates modal */}
```

**Inline logic comments (English):**
```ts
// Refresh phases to get updated ok/total counts + refresh summary
// Reset input so the same file can be re-selected
```

All of the above must be translated to Spanish.

---

### M2 — `PhaseCard.tsx`: Component JSDoc, inline comments, and JSX comments in English

**File:** [src/components/validation/PhaseCard.tsx](../../src/components/validation/PhaseCard.tsx)

**Component JSDoc (lines 38–39):**
```ts
/**
 * PhaseCard — sortable phase card with collapsible item list, inline editing,
 * and item management.
 */
```
→ Must be translated to Spanish.

**Inline comments (all English):**
```ts
// dnd-kit sortable setup
// Sync name if prop changes
// Focus name input when editing
// Focus new item input when adding
// Load items when expanded
```

**Section separators (all English):**
```ts
// ── Name edit ──────────────────────────────────────────────────────────────
// ── Item actions ───────────────────────────────────────────────────────────
// ── Add item ───────────────────────────────────────────────────────────────
// ── Delete phase ───────────────────────────────────────────────────────────
```

**JSX comments (all English):**
```tsx
{/* Error banner */}
{/* ── Header ───────────────────────────────────────────────── */}
{/* Drag handle */}
{/* Expand/collapse */}
{/* Phase name (editable) */}
{/* Progress counter */}
{/* Move up */}
{/* Move down */}
{/* Delete phase */}
{/* ── Body ──────────────────────────────────────────────────── */}
{/* Add item inline */}
```

All of the above must be translated to Spanish.

---

### M3 — `TemplatesModal.tsx`: Component JSDoc, section separators, and JSX comments in English

**File:** [src/components/validation/TemplatesModal.tsx](../../src/components/validation/TemplatesModal.tsx)

**Component JSDoc (line 25):**
```ts
/**
 * TemplatesModal — lists saved templates and provides apply / delete / save actions.
 */
```
→ Must be translated to Spanish.

**Inline comment:**
```ts
// Save-as-template form
```

**Section separators (all English):**
```ts
// ── Cleanup on unmount ──────────────────────────────────────────────────────
// ── Fetch templates ─────────────────────────────────────────────────────────
// ── Delete ──────────────────────────────────────────────────────────────────
// ── Apply ───────────────────────────────────────────────────────────────────
// ── Save as template ────────────────────────────────────────────────────────
// ── Render ──────────────────────────────────────────────────────────────────
```

**JSX comments (all English):**
```tsx
{/* Header */}
{/* Body */}
{/* Error banner */}
{/* Loading */}
{/* Template list */}
{/* Delete with inline confirm */}
{/* Apply */}
{/* Inline apply mode selector */}
{/* Save current as template */}
```

All of the above must be translated to Spanish.

---

## Minor Issues

### m1 — `validation.service.ts`: Naming inconsistency between phase/item and template functions

**File:** [src/services/validation.service.ts](../../src/services/validation.service.ts)

Phase and item functions use a `verb + Object` convention (`getPhases`, `createPhase`, `deleteItem`, `updateItemStatus`). Template functions use a `namespace + Verb` convention (`templatesList`, `templatesGet`, `templatesCreate`, `templatesDelete`).

This inconsistency is likely inherited from the IPC bridge naming, where template functions are prefixed to group them. However, the service layer is an opportunity to normalize naming. As this could affect future callers in Feature 6's consumers, it is worth noting. The existing callers (`ValidationTab`, `TemplatesModal`) already use the namespace-prefix form, so changing it would require updating those files too — defer to next review cycle if preferred.

**Suggestion (optional, not blocking):**
```ts
// Current: templatesList, templatesGet, templatesCreate, templatesDelete
// Option A (keep as-is): acceptable if treated as a namespace prefix
// Option B (normalize): listTemplates, getTemplate, createTemplate, deleteTemplate
```

---

### m2 — `validation.service.ts`: Non-standard `@param` format in `importJson`

**File:** [src/services/validation.service.ts](../../src/services/validation.service.ts)

The `importJson` function uses sub-field `@param` notation which is non-standard JSDoc:

```ts
/**
 * @param payload.projectId - Identificador del proyecto destino.
 * @param payload.phases - Fases e ítems parseados del archivo JSON.
 * @param payload.mode - 'append' para añadir a lo existente, 'replace' para reemplazar.
 */
export function importJson(payload: { ... })
```

Standard JSDoc documents the whole parameter object, not its sub-fields:
```ts
/**
 * @param payload - Objeto con el proyecto destino, las fases parseadas y el modo de importación.
 */
```

This does not affect runtime behavior, but tooling (TypeDoc, IDE hover) may render it inconsistently.

---

### m3 — `validation.service.test.ts`: Missing error-path tests for 7 of 19 functions

**File:** [src/services/__tests__/validation.service.test.ts](../../src/services/__tests__/validation.service.test.ts)

The following functions have success-path tests but no corresponding error-path test:
- `updatePhase`
- `deletePhase`
- `getPhaseItems`
- `createItem`
- `removeItemFromPhase`
- `deleteItem`
- `reorderPhases`
- `templatesGet`

The error-path tests already present for `getPhases`, `getSummary`, `templatesList`, `templatesDelete`, and `templatesApply` demonstrate the pattern. Adding equivalent tests for the above functions would complete coverage of the delegation contract. Not blocking, but improves confidence in error propagation.

---

## What Works Well

| Aspect | Assessment |
|---|---|
| **Architecture boundary** | ✅ Zero `ipc.bridge` imports remain in any UI file covered by this feature |
| **validation.service.ts header** | ✅ Correct: Spanish language, no `@file`/`@description` tags, compact format |
| **validation.service.test.ts header** | ✅ Correct: same Spanish plain-text format |
| **JSDoc on all 19 functions** | ✅ Spanish, `@param` and `@returns` present, descriptions are accurate |
| **Function count** | ✅ 19 exported functions covering all IPC channels in `VALIDATION_*` and `VALIDATION_TEMPLATES_*` groups |
| **Import path** | ✅ `import * as ipc from './ipc.bridge'` is correct for `src/services/` |
| **Test isolation** | ✅ `vi.mock('../ipc.bridge', ...)` is called before any imports — correct Vitest hoisting pattern |
| **Optional parameters tested** | ✅ `createPhase` without description, `updateItemStatus` without notes, `templatesCreate`/`templatesSaveFromProject` without description |
| **Error paths** | ✅ 12 of 19 functions have error-path tests; error propagation is correct |
| **Build** | ✅ Compiles without errors |
| **All 297 tests pass** | ✅ Including the 31 new tests in this feature |

---

## Required Changes Before Passing

1. **[C1]** Translate `PhaseCard.tsx` file header to Spanish, remove `@file`/`@description` tags.
2. **[C2]** Translate `TemplatesModal.tsx` file header to Spanish, remove `@file`/`@description` tags.
3. **[C3]** Translate `ValidationTab.tsx` file header to Spanish, remove `@file`/`@description` tags.
4. **[M1]** Translate all English JSDoc, section separators, and JSX comments inside `ValidationTab.tsx`.
5. **[M2]** Translate all English JSDoc, section separators, and JSX comments inside `PhaseCard.tsx`.
6. **[M3]** Translate all English JSDoc, section separators, and JSX comments inside `TemplatesModal.tsx`.
