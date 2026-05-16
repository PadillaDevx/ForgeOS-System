/**
 * validation.service.ts
 *
 * Servicio de validación para la capa de renderizado.
 * Encapsula todas las llamadas IPC relacionadas con la gestión de fases,
 * ítems de validación, importación JSON y plantillas de validación.
 *
 * Es el único módulo de la UI que debe invocar las funciones de validación
 * de ipc.bridge. Los componentes y páginas deben importar desde este servicio,
 * no desde ipc.bridge directamente.
 */

import * as ipc from './ipc.bridge'
import type { IpcResponse } from '../types/ipc.types'
import type {
    ValidationPhase,
    ValidationPhaseWithProgress,
    ValidationItem,
    ValidationStatus,
    ValidationCriticality,
    ValidationSummary,
    ParsedImport,
    ValidationTemplate,
    TemplateWithPhases,
} from '../types/validation.types'

// ─── Fases ────────────────────────────────────────────────────────────────────

/**
 * Obtiene todas las fases de un proyecto, enriquecidas con contadores de ítems.
 *
 * @param projectId - Identificador del proyecto.
 * @returns Respuesta IPC con la lista de fases con progreso.
 */
export function getPhases(projectId: string): Promise<IpcResponse<ValidationPhaseWithProgress[]>> {
    return ipc.validationGetPhases(projectId)
}

/**
 * Crea una nueva fase de validación en el proyecto indicado.
 *
 * @param projectId - Identificador del proyecto al que pertenece la fase.
 * @param name - Nombre de la nueva fase.
 * @param description - Descripción opcional de la fase.
 * @returns Respuesta IPC con la fase recién creada.
 */
export function createPhase(
    projectId: string,
    name: string,
    description?: string,
): Promise<IpcResponse<ValidationPhase>> {
    return ipc.validationCreatePhase(projectId, name, description)
}

/**
 * Actualiza el nombre y/o descripción de una fase existente.
 *
 * @param id - Identificador de la fase a actualizar.
 * @param patch - Campos a modificar (name, description).
 * @returns Respuesta IPC con la fase actualizada o null si no se encontró.
 */
export function updatePhase(
    id: string,
    patch: { name?: string; description?: string },
): Promise<IpcResponse<ValidationPhase | null>> {
    return ipc.validationUpdatePhase(id, patch)
}

/**
 * Elimina una fase de validación por su ID (CASCADE elimina las filas de unión).
 *
 * @param id - Identificador de la fase a eliminar.
 * @returns Respuesta IPC sin datos adicionales.
 */
export function deletePhase(id: string): Promise<IpcResponse<void>> {
    return ipc.validationDeletePhase(id)
}

/**
 * Reordena todas las fases de un proyecto dado un array de IDs en el nuevo orden.
 *
 * @param projectId - Identificador del proyecto.
 * @param orderedIds - Array de IDs de las fases en el orden deseado.
 * @returns Respuesta IPC sin datos adicionales.
 */
export function reorderPhases(
    projectId: string,
    orderedIds: string[],
): Promise<IpcResponse<void>> {
    return ipc.validationReorderPhases(projectId, orderedIds)
}

// ─── Ítems ────────────────────────────────────────────────────────────────────

/**
 * Obtiene todos los ítems de validación asignados a una fase específica.
 *
 * @param phaseId - Identificador de la fase.
 * @returns Respuesta IPC con la lista de ítems de la fase.
 */
export function getPhaseItems(phaseId: string): Promise<IpcResponse<ValidationItem[]>> {
    return ipc.validationGetPhaseItems(phaseId)
}

/**
 * Crea un nuevo ítem de validación y lo añade a una fase en una sola llamada.
 *
 * @param projectId - Identificador del proyecto.
 * @param text - Texto descriptivo del ítem.
 * @param criticality - Criticidad del ítem (undefined para usar el valor por defecto).
 * @param phaseId - Identificador de la fase a la que se añade el ítem.
 * @returns Respuesta IPC con el ítem recién creado.
 */
export function createItem(
    projectId: string,
    text: string,
    criticality: ValidationCriticality | undefined,
    phaseId: string,
): Promise<IpcResponse<ValidationItem>> {
    return ipc.validationCreateItem(projectId, text, criticality, phaseId)
}

/**
 * Actualiza el estado (y opcionalmente las notas) de un ítem de validación.
 *
 * @param id - Identificador del ítem.
 * @param status - Nuevo estado del ítem.
 * @param notes - Notas opcionales asociadas al cambio de estado.
 * @returns Respuesta IPC con el ítem actualizado o null si no se encontró.
 */
export function updateItemStatus(
    id: string,
    status: ValidationStatus,
    notes?: string,
): Promise<IpcResponse<ValidationItem | null>> {
    return ipc.validationUpdateItemStatus(id, status, notes)
}

/**
 * Actualiza el texto y/o la criticidad de un ítem de validación.
 *
 * @param id - Identificador del ítem.
 * @param patch - Campos a modificar (text, criticality).
 * @returns Respuesta IPC con el ítem actualizado o null si no se encontró.
 */
export function updateItem(
    id: string,
    patch: { text?: string; criticality?: ValidationCriticality },
): Promise<IpcResponse<ValidationItem | null>> {
    return ipc.validationUpdateItem(id, patch)
}

/**
 * Desvincula un ítem de una fase (elimina la fila de unión; el ítem permanece en la BD).
 *
 * @param itemId - Identificador del ítem.
 * @param phaseId - Identificador de la fase de la que se desvincula.
 * @returns Respuesta IPC sin datos adicionales.
 */
export function removeItemFromPhase(
    itemId: string,
    phaseId: string,
): Promise<IpcResponse<void>> {
    return ipc.validationRemoveItemFromPhase(itemId, phaseId)
}

/**
 * Elimina permanentemente un ítem de validación (CASCADE elimina las filas de unión).
 *
 * @param id - Identificador del ítem a eliminar.
 * @returns Respuesta IPC sin datos adicionales.
 */
export function deleteItem(id: string): Promise<IpcResponse<void>> {
    return ipc.validationDeleteItem(id)
}

// ─── Resumen e importación ────────────────────────────────────────────────────

/**
 * Devuelve los contadores agregados de validación de un proyecto
 * (total, ok, broken, partial, unvalidated, criticalPending).
 *
 * @param projectId - Identificador del proyecto.
 * @returns Respuesta IPC con el resumen de validación.
 */
export function getSummary(projectId: string): Promise<IpcResponse<ValidationSummary>> {
    return ipc.validationGetSummary(projectId)
}

/**
 * Importa una estructura JSON de validación a un proyecto en modo append o replace.
 *
 * @param payload.projectId - Identificador del proyecto destino.
 * @param payload.phases - Fases e ítems parseados del archivo JSON.
 * @param payload.mode - 'append' para añadir a lo existente, 'replace' para reemplazar.
 * @returns Respuesta IPC con el número de fases e ítems creados.
 */
export function importJson(payload: {
    projectId: string
    phases: ParsedImport['phases']
    mode: 'append' | 'replace'
}): Promise<IpcResponse<{ createdPhases: number; createdItems: number }>> {
    return ipc.validationImportJson(payload)
}

// ─── Plantillas ───────────────────────────────────────────────────────────────

/**
 * Devuelve todas las plantillas de validación guardadas.
 *
 * @returns Respuesta IPC con la lista de plantillas disponibles.
 */
export function templatesList(): Promise<IpcResponse<ValidationTemplate[]>> {
    return ipc.validationTemplatesList()
}

/**
 * Devuelve una plantilla completa con todas sus fases e ítems.
 *
 * @param templateId - Identificador de la plantilla.
 * @returns Respuesta IPC con la plantilla y su estructura completa, o null si no existe.
 */
export function templatesGet(templateId: string): Promise<IpcResponse<TemplateWithPhases | null>> {
    return ipc.validationTemplatesGet(templateId)
}

/**
 * Crea una nueva plantilla vacía y devuelve su ID.
 *
 * @param name - Nombre de la nueva plantilla.
 * @param description - Descripción opcional de la plantilla.
 * @returns Respuesta IPC con el ID de la plantilla creada.
 */
export function templatesCreate(name: string, description?: string): Promise<IpcResponse<string>> {
    return ipc.validationTemplatesCreate(name, description)
}

/**
 * Elimina una plantilla y todas sus fases e ítems asociados.
 *
 * @param templateId - Identificador de la plantilla a eliminar.
 * @returns Respuesta IPC sin datos adicionales.
 */
export function templatesDelete(templateId: string): Promise<IpcResponse<void>> {
    return ipc.validationTemplatesDelete(templateId)
}

/**
 * Guarda las fases de validación actuales de un proyecto como nueva plantilla.
 * Devuelve el ID de la plantilla creada.
 *
 * @param projectId - Identificador del proyecto a exportar como plantilla.
 * @param name - Nombre de la nueva plantilla.
 * @param description - Descripción opcional de la plantilla.
 * @returns Respuesta IPC con el ID de la nueva plantilla.
 */
export function templatesSaveFromProject(
    projectId: string,
    name: string,
    description?: string,
): Promise<IpcResponse<string>> {
    return ipc.validationTemplatesSaveFromProject(projectId, name, description)
}

/**
 * Aplica una plantilla a un proyecto creando fases e ítems.
 * El modo 'replace' elimina todas las fases existentes antes de aplicar;
 * el modo 'append' añade las fases de la plantilla a las existentes.
 *
 * @param projectId - Identificador del proyecto destino.
 * @param templateId - Identificador de la plantilla a aplicar.
 * @param mode - 'append' para agregar, 'replace' para reemplazar.
 * @returns Respuesta IPC con el número de fases e ítems creados.
 */
export function templatesApply(
    projectId: string,
    templateId: string,
    mode: 'append' | 'replace',
): Promise<IpcResponse<{ createdPhases: number; createdItems: number }>> {
    return ipc.validationTemplatesApply(projectId, templateId, mode)
}
