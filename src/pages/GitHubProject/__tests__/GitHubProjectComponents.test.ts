/**
 * GitHubProjectComponents.test.ts
 *
 * Tests para los componentes extraídos de GitHubProjectPage en Feature 13.
 * El entorno de vitest es node, por lo que son tests de lógica pura — sin renderizado DOM.
 */

import { describe, it, expect, vi } from 'vitest'

vi.mock('../../services/github.service', () => ({
    openExternal: vi.fn(),
}))

import { ItemCard, ItemStateIcon, resolveGhColor, GH_COLORS } from '../ProjectBoardItem'
import { KanbanColumn } from '../ProjectBoardColumn'

// ─── resolveGhColor ───────────────────────────────────────────────────────────

describe('resolveGhColor', () => {
    it('resuelve correctamente el color RED', () => {
        expect(resolveGhColor('RED')).toEqual(GH_COLORS.RED)
    })

    it('es insensible a mayúsculas/minúsculas', () => {
        expect(resolveGhColor('red')).toEqual(GH_COLORS.RED)
        expect(resolveGhColor('Green')).toEqual(GH_COLORS.GREEN)
    })

    it('devuelve GRAY para colores desconocidos', () => {
        expect(resolveGhColor('UNKNOWN_COLOR')).toEqual(GH_COLORS.GRAY)
    })

    it('devuelve GRAY para una cadena vacía', () => {
        expect(resolveGhColor('')).toEqual(GH_COLORS.GRAY)
    })
})

// ─── ItemStateIcon ────────────────────────────────────────────────────────────

describe('ItemStateIcon component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof ItemStateIcon).toBe('function')
    })

    it('acepta un argumento de props ({ item })', () => {
        expect(ItemStateIcon.length).toBe(1)
    })
})

// ─── ItemCard ─────────────────────────────────────────────────────────────────

describe('ItemCard component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof ItemCard).toBe('function')
    })

    it('acepta un argumento de props', () => {
        expect(ItemCard.length).toBe(1)
    })

    it('tiene un nombre de función correcto', () => {
        expect(ItemCard.name).toBe('ItemCard')
    })
})

// ─── KanbanColumn ─────────────────────────────────────────────────────────────

describe('KanbanColumn component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof KanbanColumn).toBe('function')
    })

    it('acepta un argumento de props', () => {
        expect(KanbanColumn.length).toBe(1)
    })

    it('tiene un nombre de función correcto', () => {
        expect(KanbanColumn.name).toBe('KanbanColumn')
    })
})
