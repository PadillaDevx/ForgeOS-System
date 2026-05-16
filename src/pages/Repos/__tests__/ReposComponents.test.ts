/**
 * ReposComponents.test.ts
 *
 * Tests para los componentes extraídos de ReposPage en Feature 11.
 * El entorno de vitest es node, por lo que son tests de lógica pura — sin renderizado DOM.
 */

import { describe, it, expect, vi } from 'vitest'
import { RepoListItem, getRepoStatus } from '../RepoListItem'
import { RepoCard } from '../RepoCard'
import type { GitHubRepo } from '../../../types/github.types'

vi.mock('../../../services/github.service', () => ({
    openExternal: vi.fn(),
}))

vi.mock('../../../utils/time.utils', () => ({
    formatRelativeDays: vi.fn(() => '2d ago'),
}))

const mockRepo: GitHubRepo = {
    id: 1,
    name: 'test-repo',
    full_name: 'user/test-repo',
    description: 'A test repository',
    stargazers_count: 10,
    updated_at: '2024-01-01T00:00:00Z',
    pushed_at: '2024-01-02T00:00:00Z',
    open_issues_count: 3,
    language: 'TypeScript',
    forks_count: 2,
    private: false,
    html_url: 'https://github.com/user/test-repo',
    owner: { login: 'user' },
}

// ─── getRepoStatus ────────────────────────────────────────────────────────────

describe('getRepoStatus', () => {
    it('retorna "Stable" cuando no hay issues abiertos', () => {
        const status = getRepoStatus({ ...mockRepo, open_issues_count: 0 })
        expect(status.label).toBe('Stable')
        expect(status.color).toBe('bg-primary')
    })

    it('retorna "Healthy" cuando hay menos de 5 issues abiertos', () => {
        const status = getRepoStatus({ ...mockRepo, open_issues_count: 4 })
        expect(status.label).toBe('Healthy')
        expect(status.color).toBe('bg-primary')
    })

    it('retorna "Active" cuando hay 5 o más issues abiertos', () => {
        const status = getRepoStatus({ ...mockRepo, open_issues_count: 5 })
        expect(status.label).toBe('Active')
        expect(status.color).toBe('bg-tertiary')
    })

    it('retorna "Active" para repositorios con muchos issues', () => {
        const status = getRepoStatus({ ...mockRepo, open_issues_count: 100 })
        expect(status.label).toBe('Active')
    })
})

// ─── RepoListItem ─────────────────────────────────────────────────────────────

describe('RepoListItem component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof RepoListItem).toBe('function')
    })

    it('acepta un argumento de props', () => {
        expect(RepoListItem.length).toBe(1)
    })

    it('tiene un nombre de función correcto', () => {
        expect(RepoListItem.name).toBe('RepoListItem')
    })
})

// ─── RepoCard ─────────────────────────────────────────────────────────────────

describe('RepoCard component', () => {
    it('es exportado como función nombrada (componente React)', () => {
        expect(typeof RepoCard).toBe('function')
    })

    it('acepta un argumento de props', () => {
        expect(RepoCard.length).toBe(1)
    })

    it('tiene un nombre de función correcto', () => {
        expect(RepoCard.name).toBe('RepoCard')
    })
})
