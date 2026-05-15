/**
 * @file validation-import.test.ts
 * @description Unit tests for the validation JSON import parser service.
 */

import { describe, it, expect } from 'vitest'
import { parseValidationJson, ValidationImportError } from '../validation-import.service'

describe('parseValidationJson', () => {
  // ─── Valid input ────────────────────────────────────────────────────────────

  it('parses a minimal valid JSON with one phase and one item', () => {
    const json = JSON.stringify({
      phases: [{ name: 'Auth', items: [{ text: 'Login works' }] }],
    })
    const result = parseValidationJson(json)
    expect(result.phases).toHaveLength(1)
    expect(result.phases[0].name).toBe('Auth')
    expect(result.phases[0].items).toHaveLength(1)
    expect(result.phases[0].items[0].text).toBe('Login works')
    expect(result.phases[0].items[0].criticality).toBe('normal')
  })

  it('preserves valid criticality values', () => {
    const json = JSON.stringify({
      phases: [
        {
          name: 'Core',
          items: [
            { text: 'Item A', criticality: 'critical' },
            { text: 'Item B', criticality: 'high' },
            { text: 'Item C', criticality: 'low' },
          ],
        },
      ],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].items[0].criticality).toBe('critical')
    expect(result.phases[0].items[1].criticality).toBe('high')
    expect(result.phases[0].items[2].criticality).toBe('low')
  })

  it('defaults invalid criticality to normal', () => {
    const json = JSON.stringify({
      phases: [{ name: 'P1', items: [{ text: 'X', criticality: 'EXTREME' }] }],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].items[0].criticality).toBe('normal')
  })

  it('defaults missing criticality to normal', () => {
    const json = JSON.stringify({
      phases: [{ name: 'P1', items: [{ text: 'no crit' }] }],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].items[0].criticality).toBe('normal')
  })

  it('parses project_name from top-level field', () => {
    const json = JSON.stringify({
      project_name: 'My App',
      phases: [{ name: 'Phase', items: [] }],
    })
    const result = parseValidationJson(json)
    expect(result.projectName).toBe('My App')
  })

  it('ignores unknown top-level fields', () => {
    const json = JSON.stringify({
      unknown_field: 'ignored',
      version: '1.0',
      phases: [{ name: 'P', items: [] }],
    })
    expect(() => parseValidationJson(json)).not.toThrow()
  })

  it('ignores unknown fields inside phases and items', () => {
    const json = JSON.stringify({
      phases: [
        {
          name: 'P',
          extra: 'ignored',
          items: [{ text: 'Item', extra: 'also ignored' }],
        },
      ],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].name).toBe('P')
    expect(result.phases[0].items[0].text).toBe('Item')
  })

  it('allows phases with no items (empty items array)', () => {
    const json = JSON.stringify({
      phases: [{ name: 'Empty Phase', items: [] }],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].items).toHaveLength(0)
  })

  it('allows phases without an items field', () => {
    const json = JSON.stringify({ phases: [{ name: 'No Items' }] })
    const result = parseValidationJson(json)
    expect(result.phases[0].items).toHaveLength(0)
  })

  it('trims whitespace from phase name and item text', () => {
    const json = JSON.stringify({
      phases: [{ name: '  Trimmed  ', items: [{ text: '  Item  ' }] }],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].name).toBe('Trimmed')
    expect(result.phases[0].items[0].text).toBe('Item')
  })

  it('parses multiple phases correctly', () => {
    const json = JSON.stringify({
      phases: [
        { name: 'Phase 1', items: [{ text: 'A' }, { text: 'B' }] },
        { name: 'Phase 2', items: [{ text: 'C' }] },
      ],
    })
    const result = parseValidationJson(json)
    expect(result.phases).toHaveLength(2)
    expect(result.phases[1].items[0].text).toBe('C')
  })

  it('preserves optional phase description', () => {
    const json = JSON.stringify({
      phases: [{ name: 'P', description: 'A description', items: [] }],
    })
    const result = parseValidationJson(json)
    expect(result.phases[0].description).toBe('A description')
  })

  // ─── Error cases ────────────────────────────────────────────────────────────

  it('throws ValidationImportError on malformed JSON', () => {
    expect(() => parseValidationJson('{ not json')).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when phases is missing', () => {
    const json = JSON.stringify({ name: 'no phases' })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when phases is not an array', () => {
    const json = JSON.stringify({ phases: 'not an array' })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when phases array is empty', () => {
    const json = JSON.stringify({ phases: [] })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when a phase has no name', () => {
    const json = JSON.stringify({ phases: [{ items: [] }] })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when a phase name is empty string', () => {
    const json = JSON.stringify({ phases: [{ name: '', items: [] }] })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when a phase name is whitespace only', () => {
    const json = JSON.stringify({ phases: [{ name: '   ', items: [] }] })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when an item has no text', () => {
    const json = JSON.stringify({ phases: [{ name: 'P', items: [{ criticality: 'high' }] }] })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when an item text is empty string', () => {
    const json = JSON.stringify({ phases: [{ name: 'P', items: [{ text: '' }] }] })
    expect(() => parseValidationJson(json)).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when JSON root is an array', () => {
    expect(() => parseValidationJson('[]')).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError when JSON root is a string', () => {
    expect(() => parseValidationJson('"just a string"')).toThrowError(ValidationImportError)
  })

  it('throws ValidationImportError with a descriptive message for missing phases', () => {
    try {
      parseValidationJson(JSON.stringify({}))
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationImportError)
      expect((e as ValidationImportError).message).toContain('"phases"')
    }
  })
})
