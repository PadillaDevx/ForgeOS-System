/**
 * @file validation.types.ts
 * @description TypeScript types for the validation system: phases, items,
 * many-to-many relationships, summaries, and JSON import structures.
 */

/** Possible states of a validation item. */
export type ValidationStatus = 'pending' | 'ok' | 'broken' | 'partial' | 'unvalidated'

/** Priority/importance of a validation item. */
export type ValidationCriticality = 'critical' | 'high' | 'normal' | 'low'

/** A named phase/stage within a project's validation workflow. */
export interface ValidationPhase {
  id: string
  projectId: string
  name: string
  description?: string
  orderIndex: number
  createdAt: string
}

/** A validation phase enriched with item count and ok count. */
export interface ValidationPhaseWithProgress extends ValidationPhase {
  /** Total number of items in this phase. */
  total: number
  /** Number of items with status 'ok' in this phase. */
  ok: number
}

/** A single validation checkpoint/item scoped to a project. */
export interface ValidationItem {
  id: string
  projectId: string
  text: string
  status: ValidationStatus
  criticality: ValidationCriticality
  notes?: string
  validatedAt?: string
  createdAt: string
}

/** Aggregated validation progress for a project. */
export interface ValidationSummary {
  total: number
  ok: number
  broken: number
  partial: number
  unvalidated: number
  /** Number of items with criticality 'critical' and status 'pending' or 'broken'. */
  criticalPending: number
}

/** A single item in a JSON import payload. */
export interface ImportItem {
  text: string
  criticality?: ValidationCriticality
}

/** A single phase in a JSON import payload. */
export interface ImportPhase {
  name: string
  description?: string
  items: ImportItem[]
}

/** Top-level structure of a validation JSON import file. */
export interface ParsedImport {
  projectName?: string
  phases: ImportPhase[]
}

// ─── Validation Templates ────────────────────────────────────────────────────

/** A saved validation template (metadata only). */
export interface ValidationTemplate {
  id: string
  name: string
  description?: string
  createdAt: string
}

/** A phase within a validation template. */
export interface TemplatePhase {
  id: string
  templateId: string
  name: string
  description?: string
  orderIndex: number
  items: TemplateItem[]
}

/** An item within a template phase. */
export interface TemplateItem {
  id: string
  phaseId: string
  text: string
  criticality: ValidationCriticality
}

/** A template with all its phases and items. */
export interface TemplateWithPhases extends ValidationTemplate {
  phases: TemplatePhase[]
}
