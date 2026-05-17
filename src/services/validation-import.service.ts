/**
 * @file validation-import.service.ts
 * @description Renderer-side service for parsing and validating JSON import files.
 * No Electron imports — this is pure renderer logic.
 */

import type { ParsedImport, ValidationCriticality } from '../types/validation.types'

/** Error thrown when a JSON import file is invalid or malformed. */
export class ValidationImportError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationImportError'
  }
}

const VALID_CRITICALITIES = new Set<string>(['critical', 'high', 'normal', 'low'])

/**
 * Parses a JSON string into a ParsedImport structure.
 *
 * Rules:
 * - Must be valid JSON
 * - Must have a `phases` array with at least 1 entry
 * - Each phase must have a non-empty `name`
 * - Each item must have a non-empty `text`
 * - Invalid `criticality` values default to 'normal' (no throw)
 * - Unknown top-level or nested fields are ignored
 *
 * @throws {ValidationImportError} with a user-friendly message on failure
 */
export function parseValidationJson(jsonText: string): ParsedImport {
  let raw: unknown
  try {
    raw = JSON.parse(jsonText)
  } catch {
    throw new ValidationImportError('Invalid JSON: the file could not be parsed as JSON.')
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ValidationImportError('Invalid format: the JSON root must be an object.')
  }

  const obj = raw as Record<string, unknown>

  // Accept "phases" or "modules" as the top-level array key
  const rawPhases = Array.isArray(obj['phases'])
    ? (obj['phases'] as unknown[])
    : Array.isArray(obj['modules'])
      ? (obj['modules'] as unknown[])
      : null

  if (!rawPhases) {
    throw new ValidationImportError('Invalid format: missing required "phases" (or "modules") array.')
  }

  if (rawPhases.length === 0) {
    throw new ValidationImportError('Invalid format: "phases" array must contain at least one phase.')
  }

  const phases = rawPhases.map((rawPhase, phaseIdx) => {
    if (typeof rawPhase !== 'object' || rawPhase === null || Array.isArray(rawPhase)) {
      throw new ValidationImportError(`Phase ${phaseIdx + 1} must be an object.`)
    }

    const phaseObj = rawPhase as Record<string, unknown>
    // Accept both "name" and "title" as phase name
    const rawName = phaseObj['name'] ?? phaseObj['title']
    if (typeof rawName !== 'string' || rawName.trim() === '') {
      throw new ValidationImportError(
        `Phase ${phaseIdx + 1} must have a non-empty "name" (or "title") string.`
      )
    }
    const name = rawName.trim()

    // Accept "description" or "objective" as description
    const description =
      typeof phaseObj['description'] === 'string'
        ? phaseObj['description']
        : typeof phaseObj['objective'] === 'string'
          ? phaseObj['objective']
          : undefined

    const rawItems = Array.isArray(phaseObj['items']) ? (phaseObj['items'] as unknown[]) : []
    const items = rawItems.map((rawItem, itemIdx) => {
      if (typeof rawItem !== 'object' || rawItem === null || Array.isArray(rawItem)) {
        throw new ValidationImportError(
          `Item ${itemIdx + 1} in phase "${name}" must be an object.`
        )
      }

      const itemObj = rawItem as Record<string, unknown>
      // Accept "text", "title", "feature", or "description" as item text
      const rawText = itemObj['text'] ?? itemObj['title'] ?? itemObj['feature'] ?? itemObj['description']
      if (typeof rawText !== 'string' || rawText.trim() === '') {
        throw new ValidationImportError(
          `Item ${itemIdx + 1} in phase "${name}" must have a non-empty "text" (or "title") string.`
        )
      }

      // Accept "criticality" or "priority"; map "medium" → "normal"
      const rawCriticality = itemObj['criticality'] ?? itemObj['priority']
      const normalized =
        typeof rawCriticality === 'string'
          ? rawCriticality.toLowerCase() === 'medium'
            ? 'normal'
            : rawCriticality.toLowerCase()
          : ''
      const criticality: ValidationCriticality = VALID_CRITICALITIES.has(normalized)
        ? (normalized as ValidationCriticality)
        : 'normal'

      return { text: rawText.trim(), criticality }
    })

    return { name, description, items }
  })

  // Accept "project_name" or "project" as the project name
  const projectName =
    typeof obj['project_name'] === 'string'
      ? obj['project_name']
      : typeof obj['project'] === 'string'
        ? obj['project']
        : undefined

  return { projectName, phases }
}
