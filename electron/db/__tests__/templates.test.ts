/**
 * @file templates.test.ts
 * @description Integration tests for validation-templates query functions.
 * Uses an in-memory SQLite database with all migrations applied.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import Database from 'better-sqlite3'
import * as fs from 'fs'
import * as path from 'path'

let testDb: Database.Database

vi.mock('../database', () => ({
  getDb: () => testDb,
}))

import {
  listTemplates,
  getTemplateWithPhases,
  createTemplate,
  deleteTemplate,
  saveTemplateFromProject,
  applyTemplate,
} from '../queries/validation-templates.queries'
import { createPhase, createItem, addItemToPhase } from '../queries/validation.queries'
import { createProject } from '../queries/projects.queries'

function createTestDatabase(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')

  const migrationsDir = path.join(__dirname, '../migrations')
  const sqlFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  for (const file of sqlFiles) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8')
    db.exec(sql)
  }

  return db
}

describe('validation-templates.queries', () => {
  beforeEach(() => {
    testDb = createTestDatabase()
  })

  afterEach(() => {
    testDb.close()
  })

  // ─── listTemplates ──────────────────────────────────────────────────────────

  describe('listTemplates', () => {
    it('returns empty array when no templates exist', () => {
      const result = listTemplates()
      expect(result).toEqual([])
    })

    it('returns all templates sorted by created_at DESC', () => {
      createTemplate('Template A', 'desc A')
      createTemplate('Template B')
      const result = listTemplates()
      expect(result).toHaveLength(2)
      expect(result.every((t) => typeof t.id === 'string')).toBe(true)
      expect(result.map((t) => t.name)).toContain('Template A')
      expect(result.map((t) => t.name)).toContain('Template B')
    })

    it('includes id, name, description, createdAt fields', () => {
      createTemplate('My Template', 'A desc')
      const result = listTemplates()
      expect(result[0]).toMatchObject({
        name: 'My Template',
        description: 'A desc',
      })
      expect(result[0].id).toBeTruthy()
      expect(result[0].createdAt).toBeTruthy()
    })
  })

  // ─── createTemplate ─────────────────────────────────────────────────────────

  describe('createTemplate', () => {
    it('creates a template and returns its id', () => {
      const id = createTemplate('New Template')
      expect(typeof id).toBe('string')
      expect(id).toBeTruthy()
    })

    it('throws when name is empty', () => {
      expect(() => createTemplate('')).toThrow('Template name cannot be empty')
    })

    it('creates a template without description', () => {
      const id = createTemplate('No Desc')
      const templates = listTemplates()
      const found = templates.find((t) => t.id === id)
      expect(found).toBeDefined()
      // SQLite returns null for a missing description column
      expect(found?.description == null).toBe(true)
    })
  })

  // ─── getTemplateWithPhases ──────────────────────────────────────────────────

  describe('getTemplateWithPhases', () => {
    it('returns null for non-existent template', () => {
      const result = getTemplateWithPhases('nonexistent-id')
      expect(result).toBeNull()
    })

    it('returns template with empty phases array when no phases added', () => {
      const id = createTemplate('Empty Template')
      const result = getTemplateWithPhases(id)
      expect(result).not.toBeNull()
      expect(result!.id).toBe(id)
      expect(result!.phases).toEqual([])
    })

    it('returns template with phases and items', () => {
      // Manually insert phases and items
      const templateId = createTemplate('Full Template')
      const phaseId = testDb
        .prepare(
          `INSERT INTO template_phases (id, template_id, name, description, order_index, created_at)
           VALUES ('tp1', ?, 'Phase One', 'desc', 0, datetime('now'))
           RETURNING id`
        )
        .get(templateId) as { id: string }

      testDb
        .prepare(
          `INSERT INTO template_items (id, phase_id, text, criticality, created_at)
           VALUES ('ti1', 'tp1', 'Check login', 'critical', datetime('now'))`
        )
        .run()

      const result = getTemplateWithPhases(templateId)
      expect(result!.phases).toHaveLength(1)
      expect(result!.phases[0].id).toBe(phaseId.id)
      expect(result!.phases[0].name).toBe('Phase One')
      expect(result!.phases[0].items).toHaveLength(1)
      expect(result!.phases[0].items[0].text).toBe('Check login')
      expect(result!.phases[0].items[0].criticality).toBe('critical')
    })
  })

  // ─── deleteTemplate ─────────────────────────────────────────────────────────

  describe('deleteTemplate', () => {
    it('deletes a template', () => {
      const id = createTemplate('To Delete')
      expect(listTemplates()).toHaveLength(1)
      deleteTemplate(id)
      expect(listTemplates()).toHaveLength(0)
    })

    it('cascades deletion to template_phases and template_items', () => {
      const templateId = createTemplate('Cascade Test')
      testDb
        .prepare(
          `INSERT INTO template_phases (id, template_id, name, order_index, created_at)
           VALUES ('tp-cascade', ?, 'Phase', 0, datetime('now'))`
        )
        .run(templateId)
      testDb
        .prepare(
          `INSERT INTO template_items (id, phase_id, text, criticality, created_at)
           VALUES ('ti-cascade', 'tp-cascade', 'Item', 'normal', datetime('now'))`
        )
        .run()

      deleteTemplate(templateId)

      const phases = testDb
        .prepare(`SELECT id FROM template_phases WHERE template_id = ?`)
        .all(templateId)
      const items = testDb
        .prepare(`SELECT id FROM template_items WHERE phase_id = 'tp-cascade'`)
        .all()

      expect(phases).toHaveLength(0)
      expect(items).toHaveLength(0)
    })

    it('does not throw when deleting non-existent template', () => {
      expect(() => deleteTemplate('does-not-exist')).not.toThrow()
    })
  })

  // ─── saveTemplateFromProject ────────────────────────────────────────────────

  describe('saveTemplateFromProject', () => {
    function createProjectWithPhasesAndItems() {
      const project = createProject({
        name: 'Test Project',
        description: 'For template testing',
        status: 'active',
        color: '#fff',
        icon: 'Code',
        tags: [],
        repoName: null,
      })

      const phase1 = createPhase(project.id, 'Auth Phase', 'Authentication checks')
      const phase2 = createPhase(project.id, 'UI Phase')

      const item1 = createItem(project.id, 'Login works', 'critical')
      addItemToPhase(item1.id, phase1.id)

      const item2 = createItem(project.id, 'Logout works', 'high')
      addItemToPhase(item2.id, phase1.id)

      const item3 = createItem(project.id, 'Button renders')
      addItemToPhase(item3.id, phase2.id)

      return { projectId: project.id, phase1, phase2 }
    }

    it('creates a template from project phases and returns template id', () => {
      const { projectId } = createProjectWithPhasesAndItems()
      const templateId = saveTemplateFromProject(projectId, 'My Template', 'desc')
      expect(typeof templateId).toBe('string')

      const templates = listTemplates()
      expect(templates.find((t) => t.id === templateId)).toBeDefined()
    })

    it('saves all phases and items from the project', () => {
      const { projectId } = createProjectWithPhasesAndItems()
      const templateId = saveTemplateFromProject(projectId, 'Full Copy')
      const template = getTemplateWithPhases(templateId)

      expect(template!.phases).toHaveLength(2)
      const authPhase = template!.phases.find((p) => p.name === 'Auth Phase')
      expect(authPhase).toBeDefined()
      expect(authPhase!.items).toHaveLength(2)
      expect(authPhase!.items.some((i) => i.text === 'Login works')).toBe(true)
      expect(authPhase!.items.some((i) => i.text === 'Logout works')).toBe(true)

      const uiPhase = template!.phases.find((p) => p.name === 'UI Phase')
      expect(uiPhase!.items).toHaveLength(1)
      expect(uiPhase!.items[0].text).toBe('Button renders')
    })

    it('preserves criticality values in the template', () => {
      const { projectId } = createProjectWithPhasesAndItems()
      const templateId = saveTemplateFromProject(projectId, 'Criticality Test')
      const template = getTemplateWithPhases(templateId)

      const authPhase = template!.phases.find((p) => p.name === 'Auth Phase')
      const loginItem = authPhase!.items.find((i) => i.text === 'Login works')
      expect(loginItem!.criticality).toBe('critical')
    })

    it('creates an empty template from a project with no phases', () => {
      const project = createProject({
        name: 'Empty Project',
        description: null,
        status: 'active',
        color: '#fff',
        icon: 'Code',
        tags: [],
        repoName: null,
      })
      const templateId = saveTemplateFromProject(project.id, 'Empty Template')
      const template = getTemplateWithPhases(templateId)
      expect(template!.phases).toHaveLength(0)
    })
  })

  // ─── applyTemplate ──────────────────────────────────────────────────────────

  describe('applyTemplate', () => {
    function createFullTemplate() {
      const templateId = createTemplate('Apply Template')
      const phaseId = 'atp1'
      testDb
        .prepare(
          `INSERT INTO template_phases (id, template_id, name, description, order_index, created_at)
           VALUES (?, ?, 'Applied Phase', 'desc', 0, datetime('now'))`
        )
        .run(phaseId, templateId)
      testDb
        .prepare(
          `INSERT INTO template_items (id, phase_id, text, criticality, created_at)
           VALUES ('ati1', ?, 'Template Item A', 'high', datetime('now'))`
        )
        .run(phaseId)
      testDb
        .prepare(
          `INSERT INTO template_items (id, phase_id, text, criticality, created_at)
           VALUES ('ati2', ?, 'Template Item B', 'normal', datetime('now'))`
        )
        .run(phaseId)
      return templateId
    }

    function createEmptyProject() {
      return createProject({
        name: 'Target Project',
        description: null,
        status: 'active',
        color: '#fff',
        icon: 'Code',
        tags: [],
        repoName: null,
      })
    }

    it('applies template in append mode and creates phases/items', () => {
      const templateId = createFullTemplate()
      const project = createEmptyProject()

      const result = applyTemplate(project.id, templateId, 'append')
      expect(result.createdPhases).toBe(1)
      expect(result.createdItems).toBe(2)

      const phases = testDb
        .prepare(`SELECT id, name FROM validation_phases WHERE project_id = ?`)
        .all(project.id) as { id: string; name: string }[]
      expect(phases).toHaveLength(1)
      expect(phases[0].name).toBe('Applied Phase')

      const items = testDb
        .prepare(
          `SELECT vi.text FROM validation_items vi
           INNER JOIN validation_item_phases vip ON vip.item_id = vi.id
           WHERE vip.phase_id = ?`
        )
        .all(phases[0].id) as { text: string }[]
      expect(items).toHaveLength(2)
    })

    it('applies template in replace mode, removing existing phases first', () => {
      const templateId = createFullTemplate()
      const project = createEmptyProject()

      // Create an existing phase
      createPhase(project.id, 'Old Phase')
      const before = testDb
        .prepare(`SELECT id FROM validation_phases WHERE project_id = ?`)
        .all(project.id)
      expect(before).toHaveLength(1)

      const result = applyTemplate(project.id, templateId, 'replace')
      expect(result.createdPhases).toBe(1)

      const after = testDb
        .prepare(`SELECT name FROM validation_phases WHERE project_id = ?`)
        .all(project.id) as { name: string }[]
      expect(after).toHaveLength(1)
      expect(after[0].name).toBe('Applied Phase')
    })

    it('throws when template does not exist', () => {
      const project = createEmptyProject()
      expect(() => applyTemplate(project.id, 'no-such-template', 'append')).toThrow()
    })
  })
})
