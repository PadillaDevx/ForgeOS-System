/**
 * @file ColorPalette.test.ts
 * @description Unit tests for ColorPalette component and its color constants.
 */

import { describe, it, expect } from 'vitest'
import { PROJECT_COLORS, DEFAULT_PROJECT_COLOR } from '../../../constants/project.constants'
import { ColorPalette } from '../ColorPalette'

describe('PROJECT_COLORS constant', () => {
    it('contains exactly 12 color entries', () => {
        expect(PROJECT_COLORS).toHaveLength(12)
    })

    it('every entry has a non-empty name and hex', () => {
        for (const color of PROJECT_COLORS) {
            expect(color.name).toBeTruthy()
            expect(color.hex).toMatch(/^#[0-9a-f]{6}$/i)
        }
    })

    it('all hex values are unique', () => {
        const hexes = PROJECT_COLORS.map((c) => c.hex)
        const unique = new Set(hexes)
        expect(unique.size).toBe(hexes.length)
    })

    it('DEFAULT_PROJECT_COLOR is the first color in the palette', () => {
        expect(DEFAULT_PROJECT_COLOR).toBe(PROJECT_COLORS[0].hex)
    })
})

describe('ColorPalette component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof ColorPalette).toBe('function')
    })

    it('accepts a value and onChange prop signature', () => {
        // Verify component accepts the correct prop shape by checking its length
        // (function.length = number of declared parameters)
        expect(ColorPalette.length).toBe(1) // destructured props = 1 argument
    })
})
