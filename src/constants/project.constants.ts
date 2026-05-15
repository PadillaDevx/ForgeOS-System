/**
 * @file project.constants.ts
 * @description Static constants for project color palettes and icon names.
 */

import * as LucideIcons from 'lucide-react'
import type { ComponentType, CSSProperties } from 'react'

/** A Lucide icon component type compatible with all icon props used in this app. */
export type ProjectIconComponent = ComponentType<{ className?: string; size?: number; style?: CSSProperties }>

const _iconRegistry = LucideIcons as unknown as Record<string, ProjectIconComponent>

/**
 * Resolves a Lucide icon component by name string.
 * Falls back to the `Code` icon when the name is not found.
 */
export function resolveProjectIcon(name: string): ProjectIconComponent {
    return _iconRegistry[name] ?? (_iconRegistry['Code'] as ProjectIconComponent)
}

/** A named color swatch for project branding. */
export interface ProjectColor {
    name: string
    hex: string
}

/** 12 dark-friendly color swatches for project branding. */
export const PROJECT_COLORS: ProjectColor[] = [
    { name: 'Indigo', hex: '#6366f1' },
    { name: 'Purple', hex: '#8b5cf6' },
    { name: 'Blue', hex: '#3b82f6' },
    { name: 'Cyan', hex: '#06b6d4' },
    { name: 'Teal', hex: '#14b8a6' },
    { name: 'Green', hex: '#22c55e' },
    { name: 'Lime', hex: '#84cc16' },
    { name: 'Yellow', hex: '#eab308' },
    { name: 'Orange', hex: '#f97316' },
    { name: 'Red', hex: '#ef4444' },
    { name: 'Pink', hex: '#ec4899' },
    { name: 'Zinc', hex: '#71717a' },
]

/** Default project color. */
export const DEFAULT_PROJECT_COLOR = PROJECT_COLORS[0].hex

/** ~20 Lucide icon names available for project icons. */
export const PROJECT_ICONS: string[] = [
    'Code',
    'Server',
    'Globe',
    'Database',
    'Cpu',
    'Package',
    'Layers',
    'Rocket',
    'Shield',
    'Zap',
    'GitBranch',
    'Monitor',
    'Terminal',
    'Cloud',
    'Lock',
    'Wrench',
    'Box',
    'Braces',
    'Workflow',
    'Puzzle',
]

/** Default project icon name. */
export const DEFAULT_PROJECT_ICON = PROJECT_ICONS[0]
