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

  if (!Array.isArray(obj['phases'])) {
    throw new ValidationImportError('Invalid format: missing required "phases" array.')
  }

  const rawPhases = obj['phases'] as unknown[]
  if (rawPhases.length === 0) {
    throw new ValidationImportError('Invalid format: "phases" array must contain at least one phase.')
  }

  const phases = rawPhases.map((rawPhase, phaseIdx) => {
    if (typeof rawPhase !== 'object' || rawPhase === null || Array.isArray(rawPhase)) {
      throw new ValidationImportError(`Phase ${phaseIdx + 1} must be an object.`)
    }

    const phaseObj = rawPhase as Record<string, unknown>
    const name = phaseObj['name']
    if (typeof name !== 'string' || name.trim() === '') {
      throw new ValidationImportError(
        `Phase ${phaseIdx + 1} must have a non-empty "name" string.`
      )
    }

    const description =
      typeof phaseObj['description'] === 'string' ? phaseObj['description'] : undefined

    const rawItems = Array.isArray(phaseObj['items']) ? (phaseObj['items'] as unknown[]) : []
    const items = rawItems.map((rawItem, itemIdx) => {
      if (typeof rawItem !== 'object' || rawItem === null || Array.isArray(rawItem)) {
        throw new ValidationImportError(
          `Item ${itemIdx + 1} in phase "${name}" must be an object.`
        )
      }

      const itemObj = rawItem as Record<string, unknown>
      const text = itemObj['text']
      if (typeof text !== 'string' || text.trim() === '') {
        throw new ValidationImportError(
          `Item ${itemIdx + 1} in phase "${name}" must have a non-empty "text" string.`
        )
      }

      const rawCriticality = itemObj['criticality']
      const criticality: ValidationCriticality =
        typeof rawCriticality === 'string' && VALID_CRITICALITIES.has(rawCriticality)
          ? (rawCriticality as ValidationCriticality)
          : 'normal'

      return { text: text.trim(), criticality }
    })

    return { name: name.trim(), description, items }
  })

  const projectName =
    typeof obj['project_name'] === 'string' ? obj['project_name'] : undefined

  return { projectName, phases }
}
