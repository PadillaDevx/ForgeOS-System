/**
 * @file IconPicker.test.ts
 * @description Unit tests for IconPicker component and its icon constants.
 */

import { describe, it, expect } from 'vitest'
import * as LucideIcons from 'lucide-react'
import { PROJECT_ICONS, DEFAULT_PROJECT_ICON } from '../../../constants/project.constants'
import { IconPicker } from '../IconPicker'

const AllIcons = LucideIcons as unknown as Record<string, unknown>

describe('PROJECT_ICONS constant', () => {
    it('contains at least 10 icon name entries', () => {
        expect(PROJECT_ICONS.length).toBeGreaterThanOrEqual(10)
    })

    it('every icon name is a non-empty string', () => {
        for (const name of PROJECT_ICONS) {
            expect(typeof name).toBe('string')
            expect(name.length).toBeGreaterThan(0)
        }
    })

    it('all icon names are unique', () => {
        const unique = new Set(PROJECT_ICONS)
        expect(unique.size).toBe(PROJECT_ICONS.length)
    })

    it('DEFAULT_PROJECT_ICON is the first entry in the list', () => {
        expect(DEFAULT_PROJECT_ICON).toBe(PROJECT_ICONS[0])
    })
})

describe('Lucide icon resolution', () => {
    it('every PROJECT_ICON name resolves to a valid React component in lucide-react', () => {
        for (const name of PROJECT_ICONS) {
            const exported = AllIcons[name]
            const isComponent =
                typeof exported === 'function' ||
                (typeof exported === 'object' && exported !== null)
            expect(
                isComponent,
                `Expected lucide-react to export "${name}" as a React component`,
            ).toBe(true)
        }
    })
})

describe('IconPicker component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof IconPicker).toBe('function')
    })
})
