/**
 * GeneralTabComponents.test.ts
 *
 * Tests para los componentes extraídos de GeneralTab en Feature 12.
 * El entorno de vitest es node, por lo que son tests de lógica pura — sin renderizado DOM.
 */

import { describe, it, expect, vi } from 'vitest'

vi.mock('../../../services/projects.service', () => ({
    archiveProject: vi.fn(),
    updateProject: vi.fn(),
    getProjectMetrics: vi.fn(),
}))

vi.mock('../../../hooks/useTranslation', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('../../../components/ui/Button', () => ({
    Button: () => null,
}))

vi.mock('recharts', () => ({
    BarChart: () => null,
    Bar: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
    ResponsiveContainer: () => null,
}))

vi.mock('../../../components/ui/MetricCard', () => ({
    MetricCard: () => null,
}))

vi.mock('../../../utils/time.utils', () => ({
    formatDuration: vi.fn((ms: number) => `${ms}ms`),
}))

import { ArchiveConfirmation } from '../ArchiveConfirmation'
import { ProjectMetricsChart } from '../ProjectMetricsChart'

// ─── ArchiveConfirmation ──────────────────────────────────────────────────────

describe('ArchiveConfirmation component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof ArchiveConfirmation).toBe('function')
    })

    it('acepta un argumento de props', () => {
        expect(ArchiveConfirmation.length).toBe(1)
    })

    it('tiene un nombre de función correcto', () => {
        expect(ArchiveConfirmation.name).toBe('ArchiveConfirmation')
    })
})

// ─── ProjectMetricsChart ──────────────────────────────────────────────────────

describe('ProjectMetricsChart component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof ProjectMetricsChart).toBe('function')
    })

    it('acepta un argumento de props', () => {
        expect(ProjectMetricsChart.length).toBe(1)
    })

    it('tiene un nombre de función correcto', () => {
        expect(ProjectMetricsChart.name).toBe('ProjectMetricsChart')
    })
})
