/**
 * validation.service.test.ts
 *
 * Tests unitarios del servicio de validación.
 * Verifica que cada función delega correctamente al IPC bridge correspondiente.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock del módulo ipc.bridge antes de importar el servicio
vi.mock('../ipc.bridge', () => ({
    validationGetPhases: vi.fn(),
    validationCreatePhase: vi.fn(),
    validationUpdatePhase: vi.fn(),
    validationDeletePhase: vi.fn(),
    validationReorderPhases: vi.fn(),
    validationGetPhaseItems: vi.fn(),
    validationCreateItem: vi.fn(),
    validationUpdateItemStatus: vi.fn(),
    validationUpdateItem: vi.fn(),
    validationRemoveItemFromPhase: vi.fn(),
    validationDeleteItem: vi.fn(),
    validationGetSummary: vi.fn(),
    validationImportJson: vi.fn(),
    validationTemplatesList: vi.fn(),
    validationTemplatesGet: vi.fn(),
    validationTemplatesCreate: vi.fn(),
    validationTemplatesDelete: vi.fn(),
    validationTemplatesSaveFromProject: vi.fn(),
    validationTemplatesApply: vi.fn(),
}))

import * as ipc from '../ipc.bridge'
import * as validationService from '../validation.service'

const ok = <T>(data: T) => ({ success: true as const, data })
const fail = (error: string) => ({ success: false as const, error })

describe('validation.service', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // ─── getPhases ────────────────────────────────────────────────────────────

    it('getPhases delega a ipc.validationGetPhases con el projectId', async () => {
        const phases = [{ id: 'ph1', name: 'Fase 1', total: 5, ok: 3 }]
        vi.mocked(ipc.validationGetPhases).mockResolvedValue(ok(phases as never))

        const result = await validationService.getPhases('project-1')

        expect(ipc.validationGetPhases).toHaveBeenCalledWith('project-1')
        expect(result).toEqual(ok(phases))
    })

    it('getPhases propaga el error del IPC', async () => {
        vi.mocked(ipc.validationGetPhases).mockResolvedValue(fail('db_error'))

        const result = await validationService.getPhases('project-1')

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('db_error')
    })

    // ─── createPhase ──────────────────────────────────────────────────────────

    it('createPhase delega a ipc.validationCreatePhase con los parámetros correctos', async () => {
        const phase = { id: 'ph2', name: 'Nueva Fase', description: 'Desc' }
        vi.mocked(ipc.validationCreatePhase).mockResolvedValue(ok(phase as never))

        const result = await validationService.createPhase('project-1', 'Nueva Fase', 'Desc')

        expect(ipc.validationCreatePhase).toHaveBeenCalledWith('project-1', 'Nueva Fase', 'Desc')
        expect(result).toEqual(ok(phase))
    })

    it('createPhase funciona sin descripción opcional', async () => {
        vi.mocked(ipc.validationCreatePhase).mockResolvedValue(ok({ id: 'ph3', name: 'Sin Desc' } as never))

        await validationService.createPhase('project-1', 'Sin Desc')

        expect(ipc.validationCreatePhase).toHaveBeenCalledWith('project-1', 'Sin Desc', undefined)
    })

    // ─── updatePhase ──────────────────────────────────────────────────────────

    it('updatePhase delega a ipc.validationUpdatePhase con el patch', async () => {
        vi.mocked(ipc.validationUpdatePhase).mockResolvedValue(ok({ id: 'ph1', name: 'Nuevo Nombre' } as never))

        await validationService.updatePhase('ph1', { name: 'Nuevo Nombre' })

        expect(ipc.validationUpdatePhase).toHaveBeenCalledWith('ph1', { name: 'Nuevo Nombre' })
    })

    // ─── deletePhase ──────────────────────────────────────────────────────────

    it('deletePhase delega a ipc.validationDeletePhase con el id', async () => {
        vi.mocked(ipc.validationDeletePhase).mockResolvedValue(ok(undefined as never))

        await validationService.deletePhase('ph1')

        expect(ipc.validationDeletePhase).toHaveBeenCalledWith('ph1')
    })

    // ─── reorderPhases ────────────────────────────────────────────────────────

    it('reorderPhases delega a ipc.validationReorderPhases con projectId y array de IDs', async () => {
        vi.mocked(ipc.validationReorderPhases).mockResolvedValue(ok(undefined as never))

        await validationService.reorderPhases('project-1', ['ph3', 'ph1', 'ph2'])

        expect(ipc.validationReorderPhases).toHaveBeenCalledWith('project-1', ['ph3', 'ph1', 'ph2'])
    })

    // ─── getPhaseItems ────────────────────────────────────────────────────────

    it('getPhaseItems delega a ipc.validationGetPhaseItems con el phaseId', async () => {
        const items = [{ id: 'it1', text: 'Ítem 1', status: 'ok' }]
        vi.mocked(ipc.validationGetPhaseItems).mockResolvedValue(ok(items as never))

        const result = await validationService.getPhaseItems('ph1')

        expect(ipc.validationGetPhaseItems).toHaveBeenCalledWith('ph1')
        expect(result).toEqual(ok(items))
    })

    // ─── createItem ───────────────────────────────────────────────────────────

    it('createItem delega a ipc.validationCreateItem con todos los parámetros', async () => {
        const item = { id: 'it2', text: 'Nuevo ítem', criticality: 'normal' }
        vi.mocked(ipc.validationCreateItem).mockResolvedValue(ok(item as never))

        await validationService.createItem('project-1', 'Nuevo ítem', 'normal', 'ph1')

        expect(ipc.validationCreateItem).toHaveBeenCalledWith('project-1', 'Nuevo ítem', 'normal', 'ph1')
    })

    // ─── updateItemStatus ─────────────────────────────────────────────────────

    it('updateItemStatus delega a ipc.validationUpdateItemStatus con id y status', async () => {
        vi.mocked(ipc.validationUpdateItemStatus).mockResolvedValue(ok({ id: 'it1', status: 'ok' } as never))

        await validationService.updateItemStatus('it1', 'ok')

        expect(ipc.validationUpdateItemStatus).toHaveBeenCalledWith('it1', 'ok', undefined)
    })

    it('updateItemStatus pasa las notas opcionales', async () => {
        vi.mocked(ipc.validationUpdateItemStatus).mockResolvedValue(ok({ id: 'it1', status: 'broken' } as never))

        await validationService.updateItemStatus('it1', 'broken', 'Falla en staging')

        expect(ipc.validationUpdateItemStatus).toHaveBeenCalledWith('it1', 'broken', 'Falla en staging')
    })

    // ─── updateItem ───────────────────────────────────────────────────────────

    it('updateItem delega a ipc.validationUpdateItem con el patch de texto', async () => {
        vi.mocked(ipc.validationUpdateItem).mockResolvedValue(ok({ id: 'it1', text: 'Texto actualizado' } as never))

        await validationService.updateItem('it1', { text: 'Texto actualizado' })

        expect(ipc.validationUpdateItem).toHaveBeenCalledWith('it1', { text: 'Texto actualizado' })
    })

    it('updateItem delega a ipc.validationUpdateItem con el patch de criticidad', async () => {
        vi.mocked(ipc.validationUpdateItem).mockResolvedValue(ok({ id: 'it1', criticality: 'critical' } as never))

        await validationService.updateItem('it1', { criticality: 'critical' })

        expect(ipc.validationUpdateItem).toHaveBeenCalledWith('it1', { criticality: 'critical' })
    })

    // ─── removeItemFromPhase ──────────────────────────────────────────────────

    it('removeItemFromPhase delega a ipc.validationRemoveItemFromPhase con itemId y phaseId', async () => {
        vi.mocked(ipc.validationRemoveItemFromPhase).mockResolvedValue(ok(undefined as never))

        await validationService.removeItemFromPhase('it1', 'ph1')

        expect(ipc.validationRemoveItemFromPhase).toHaveBeenCalledWith('it1', 'ph1')
    })

    // ─── deleteItem ───────────────────────────────────────────────────────────

    it('deleteItem delega a ipc.validationDeleteItem con el id', async () => {
        vi.mocked(ipc.validationDeleteItem).mockResolvedValue(ok(undefined as never))

        await validationService.deleteItem('it1')

        expect(ipc.validationDeleteItem).toHaveBeenCalledWith('it1')
    })

    // ─── getSummary ───────────────────────────────────────────────────────────

    it('getSummary delega a ipc.validationGetSummary con el projectId', async () => {
        const summary = { total: 10, ok: 7, broken: 1, partial: 1, unvalidated: 1, criticalPending: 0 }
        vi.mocked(ipc.validationGetSummary).mockResolvedValue(ok(summary as never))

        const result = await validationService.getSummary('project-1')

        expect(ipc.validationGetSummary).toHaveBeenCalledWith('project-1')
        expect(result).toEqual(ok(summary))
    })

    it('getSummary propaga el error del IPC', async () => {
        vi.mocked(ipc.validationGetSummary).mockResolvedValue(fail('query_error'))

        const result = await validationService.getSummary('project-1')

        expect(result.success).toBe(false)
    })

    // ─── importJson ───────────────────────────────────────────────────────────

    it('importJson delega a ipc.validationImportJson con el payload completo', async () => {
        const payload = { projectId: 'project-1', phases: [] as never, mode: 'append' as const }
        vi.mocked(ipc.validationImportJson).mockResolvedValue(ok({ createdPhases: 2, createdItems: 5 } as never))

        await validationService.importJson(payload)

        expect(ipc.validationImportJson).toHaveBeenCalledWith(payload)
    })

    it('importJson funciona con modo replace', async () => {
        const payload = { projectId: 'project-1', phases: [] as never, mode: 'replace' as const }
        vi.mocked(ipc.validationImportJson).mockResolvedValue(ok({ createdPhases: 1, createdItems: 3 } as never))

        const result = await validationService.importJson(payload)

        expect(ipc.validationImportJson).toHaveBeenCalledWith(payload)
        expect(result.success).toBe(true)
    })

    // ─── templatesList ────────────────────────────────────────────────────────

    it('templatesList delega a ipc.validationTemplatesList', async () => {
        const templates = [{ id: 't1', name: 'Plantilla A' }]
        vi.mocked(ipc.validationTemplatesList).mockResolvedValue(ok(templates as never))

        const result = await validationService.templatesList()

        expect(ipc.validationTemplatesList).toHaveBeenCalledOnce()
        expect(result).toEqual(ok(templates))
    })

    it('templatesList propaga el error del IPC', async () => {
        vi.mocked(ipc.validationTemplatesList).mockResolvedValue(fail('not_found'))

        const result = await validationService.templatesList()

        expect(result.success).toBe(false)
    })

    // ─── templatesGet ─────────────────────────────────────────────────────────

    it('templatesGet delega a ipc.validationTemplatesGet con el templateId', async () => {
        const template = { id: 't1', name: 'Plantilla A', phases: [] }
        vi.mocked(ipc.validationTemplatesGet).mockResolvedValue(ok(template as never))

        const result = await validationService.templatesGet('t1')

        expect(ipc.validationTemplatesGet).toHaveBeenCalledWith('t1')
        expect(result).toEqual(ok(template))
    })

    // ─── templatesCreate ──────────────────────────────────────────────────────

    it('templatesCreate delega a ipc.validationTemplatesCreate con nombre y descripción', async () => {
        vi.mocked(ipc.validationTemplatesCreate).mockResolvedValue(ok('new-template-id' as never))

        await validationService.templatesCreate('Mi Plantilla', 'Descripción')

        expect(ipc.validationTemplatesCreate).toHaveBeenCalledWith('Mi Plantilla', 'Descripción')
    })

    it('templatesCreate funciona sin descripción opcional', async () => {
        vi.mocked(ipc.validationTemplatesCreate).mockResolvedValue(ok('new-id' as never))

        await validationService.templatesCreate('Solo Nombre')

        expect(ipc.validationTemplatesCreate).toHaveBeenCalledWith('Solo Nombre', undefined)
    })

    // ─── templatesDelete ──────────────────────────────────────────────────────

    it('templatesDelete delega a ipc.validationTemplatesDelete con el templateId', async () => {
        vi.mocked(ipc.validationTemplatesDelete).mockResolvedValue(ok(undefined as never))

        await validationService.templatesDelete('t1')

        expect(ipc.validationTemplatesDelete).toHaveBeenCalledWith('t1')
    })

    it('templatesDelete propaga el error del IPC', async () => {
        vi.mocked(ipc.validationTemplatesDelete).mockResolvedValue(fail('delete_failed'))

        const result = await validationService.templatesDelete('t-missing')

        expect(result.success).toBe(false)
    })

    // ─── templatesSaveFromProject ─────────────────────────────────────────────

    it('templatesSaveFromProject delega a ipc.validationTemplatesSaveFromProject', async () => {
        vi.mocked(ipc.validationTemplatesSaveFromProject).mockResolvedValue(ok('saved-id' as never))

        await validationService.templatesSaveFromProject('project-1', 'Plantilla Guardada', 'Desc opcional')

        expect(ipc.validationTemplatesSaveFromProject).toHaveBeenCalledWith(
            'project-1',
            'Plantilla Guardada',
            'Desc opcional',
        )
    })

    it('templatesSaveFromProject funciona sin descripción', async () => {
        vi.mocked(ipc.validationTemplatesSaveFromProject).mockResolvedValue(ok('saved-id-2' as never))

        await validationService.templatesSaveFromProject('project-1', 'Solo Nombre')

        expect(ipc.validationTemplatesSaveFromProject).toHaveBeenCalledWith('project-1', 'Solo Nombre', undefined)
    })

    // ─── templatesApply ───────────────────────────────────────────────────────

    it('templatesApply delega a ipc.validationTemplatesApply con projectId, templateId y modo', async () => {
        vi.mocked(ipc.validationTemplatesApply).mockResolvedValue(ok({ createdPhases: 3, createdItems: 9 } as never))

        const result = await validationService.templatesApply('project-1', 't1', 'append')

        expect(ipc.validationTemplatesApply).toHaveBeenCalledWith('project-1', 't1', 'append')
        expect(result).toEqual(ok({ createdPhases: 3, createdItems: 9 }))
    })

    it('templatesApply funciona con modo replace', async () => {
        vi.mocked(ipc.validationTemplatesApply).mockResolvedValue(ok({ createdPhases: 2, createdItems: 6 } as never))

        await validationService.templatesApply('project-1', 't2', 'replace')

        expect(ipc.validationTemplatesApply).toHaveBeenCalledWith('project-1', 't2', 'replace')
    })

    it('templatesApply propaga el error del IPC', async () => {
        vi.mocked(ipc.validationTemplatesApply).mockResolvedValue(fail('apply_failed'))

        const result = await validationService.templatesApply('project-1', 't-missing', 'append')

        expect(result.success).toBe(false)
        expect((result as { success: false; error: string }).error).toBe('apply_failed')
    })
})
