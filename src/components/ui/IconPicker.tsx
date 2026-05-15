/**
 * @file IconPicker.tsx
 * @description Controlled icon picker grid backed by Lucide icons.
 */

import React from 'react'
import { PROJECT_ICONS, resolveProjectIcon } from '../../constants/project.constants'

interface IconPickerProps {
    /** Currently selected Lucide icon name (e.g. "Code"). */
    value: string
    /** Called with the new icon name when the user selects an icon. */
    onChange: (iconName: string) => void
}

/**
 * Renders a scrollable grid of Lucide icons loaded by name from `PROJECT_ICONS`.
 * The selected icon is highlighted with a coloured ring.
 */
export function IconPicker({ value, onChange }: IconPickerProps): React.JSX.Element {
    return (
        <div
            className="grid max-h-40 grid-cols-5 gap-1.5 overflow-y-auto pr-1"
            role="listbox"
            aria-label="Project icon"
        >
            {PROJECT_ICONS.map((iconName) => {
                const Icon = resolveProjectIcon(iconName)
                const isSelected = value === iconName

                return (
                    <button
                        key={iconName}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        aria-label={iconName}
                        title={iconName}
                        onClick={() => onChange(iconName)}
                        className={[
                            'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                            isSelected
                                ? 'ring-2 ring-evergreen-accent-bright bg-evergreen-accent/20 text-evergreen-accent-bright'
                                : 'bg-zinc-800/60 text-evergreen-muted hover:bg-zinc-700/60 hover:text-evergreen-text',
                        ].join(' ')}
                    >
                        <Icon size={16} />
                    </button>
                )
            })}
        </div>
    )
}
