/**
 * @file ai-registry.ts
 * @description Registro singleton de proveedores de IA.
 * La UI debe consumir exclusivamente este registro; nunca acceder
 * a un proveedor de forma directa.
 */

import type { AIProvider } from './ai-provider.interface'

/** Mapa interno de proveedores indexados por su `id` */
const _providers = new Map<string, AIProvider>()

/**
 * Registra un proveedor en el registry global.
 * Si ya existe un proveedor con el mismo `id`, será reemplazado.
 * @param provider - Instancia del proveedor a registrar.
 */
export function registerProvider(provider: AIProvider): void {
    _providers.set(provider.id, provider)
}

/**
 * Obtiene un proveedor por su identificador único.
 * @param id - Identificador del proveedor (ej. 'openai', 'minimax').
 * @returns La instancia del proveedor, o `undefined` si no está registrado.
 */
export function getProvider(id: string): AIProvider | undefined {
    return _providers.get(id)
}

/**
 * Devuelve todos los proveedores registrados como un array.
 * El orden refleja el orden de registro.
 * @returns Array con todas las instancias de `AIProvider` registradas.
 */
export function getProviders(): AIProvider[] {
    return Array.from(_providers.values())
}
