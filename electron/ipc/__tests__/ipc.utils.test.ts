/**
 * ipc.utils.test.ts
 *
 * Pruebas unitarias para la utilidad compartida safeHandle<T> de ipc.utils.ts.
 * Verifica que el wrapper normaliza correctamente los valores de retorno exitosos
 * y los errores lanzados al formato IpcResponse<T>.
 */

import { describe, it, expect } from 'vitest'
import { safeHandle } from '../ipc.utils'

describe('safeHandle', () => {
    it('devuelve { success: true, data } cuando el handler resuelve correctamente', async () => {
        const result = await safeHandle(() => 42)

        expect(result).toEqual({ success: true, data: 42 })
    })

    it('devuelve { success: true, data } para handlers asíncronos', async () => {
        const result = await safeHandle(async () => ({ id: 'abc', value: 'test' }))

        expect(result).toEqual({ success: true, data: { id: 'abc', value: 'test' } })
    })

    it('devuelve { success: false, error } cuando el handler lanza un Error', async () => {
        const result = await safeHandle(() => {
            throw new Error('something went wrong')
        })

        expect(result).toEqual({ success: false, error: 'something went wrong' })
    })

    it('devuelve { success: false, error: "Unknown error" } cuando se lanza un valor no-Error', async () => {
        const result = await safeHandle(() => {
            // Se lanza un string directamente para cubrir la rama de error no-Error de safeHandle
            // eslint-disable-next-line @typescript-eslint/only-throw-error
            throw 'raw string error'
        })

        expect(result).toEqual({ success: false, error: 'Unknown error' })
    })

    it('devuelve { success: true, data: undefined } cuando el handler retorna undefined', async () => {
        const result = await safeHandle<undefined>(() => undefined)

        expect(result.success).toBe(true)
        expect(result.data).toBeUndefined()
    })

    it('propaga null como valor de data válido', async () => {
        const result = await safeHandle<null>(() => null)

        expect(result).toEqual({ success: true, data: null })
    })
})
