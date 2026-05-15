/**
 * @file ColorPalette.tsx
 * @description Controlled color swatch grid for picking a project color.
 */

import React from 'react'
import { PROJECT_COLORS } from '../../constants/project.constants'

interface ColorPaletteProps {
    /** Currently selected hex color. */
    value: string
    /** Called with the new hex when the user picks a swatch. */
    onChange: (hex: string) => void
}

/**
 * Renders a 4×3 grid of circular color swatches.
 * The selected swatch is indicated by a white ring and a small checkmark.
 * Keyboard-navigable via arrow keys (role="radiogroup").
 */
export function ColorPalette({ value, onChange }: ColorPaletteProps): React.JSX.Element {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
        const total = PROJECT_COLORS.length
        let next = index

        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            next = (index + 1) % total
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            next = (index - 1 + total) % total
        } else {
            return
        }

        e.preventDefault()
        onChange(PROJECT_COLORS[next].hex)
        // Move focus to sibling button
        const parent = e.currentTarget.parentElement?.parentElement
        if (parent) {
            const buttons = parent.querySelectorAll<HTMLButtonElement>('[role="radio"]')
            buttons[next]?.focus()
        }
    }

    return (
        <div
            role="radiogroup"
            aria-label="Project color"
            className="grid grid-cols-6 gap-2"
        >
            {PROJECT_COLORS.map((color, index) => {
                const isSelected = value === color.hex
                return (
                    <button
                        key={color.hex}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={color.name}
                        title={color.name}
                        onClick={() => onChange(color.hex)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        tabIndex={isSelected ? 0 : -1}
                        className={[
                            'relative h-7 w-7 rounded-full transition-transform focus:outline-none',
                            isSelected
                                ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-900 scale-110'
                                : 'hover:scale-110',
                        ].join(' ')}
                        style={{ backgroundColor: color.hex }}
                    >
                        {isSelected && (
                            <span className="absolute inset-0 flex items-center justify-center">
                                <svg
                                    viewBox="0 0 12 12"
                                    className="h-3 w-3 text-white drop-shadow"
                                    fill="currentColor"
                                    aria-hidden="true"
                                >
                                    <path d="M1.5 6l3 3 6-6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
