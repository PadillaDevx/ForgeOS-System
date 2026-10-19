/**
 * @file ProjectDetailPage.test.ts
 * @description Tests for ProjectDetailPage and related route constants.
 * The vitest environment is `node` so these are pure logic tests — no DOM rendering.
 * Component rendering tests with mocked IPC would require a jsdom environment.
 */

import { describe, it, expect } from 'vitest'
import { ROUTES } from '../../../constants/routes.constants'
import ProjectDetailPage from '../ProjectDetailPage'
import { GeneralTab } from '../tabs/GeneralTab'
import { GitHubTab } from '../tabs/GitHubTab'
import { IssuesTab } from '../tabs/IssuesTab'
import { SessionsTab } from '../tabs/SessionsTab'
import { NotesTab } from '../tabs/NotesTab'

describe('ROUTES constants — Feature 3', () => {
    it('PROJECT_DETAIL route is defined with :id param', () => {
        expect(ROUTES.PROJECT_DETAIL).toBe('/projects/:id')
    })

    it('PROJECT_DETAIL_TAB route is defined with :id and :tab params', () => {
        expect(ROUTES.PROJECT_DETAIL_TAB).toBe('/projects/:id/:tab')
    })

    it('PROJECT_DETAIL starts with PROJECTS route prefix', () => {
        expect(ROUTES.PROJECT_DETAIL.startsWith(ROUTES.PROJECTS)).toBe(true)
    })

    it('can interpolate a project ID into PROJECT_DETAIL', () => {
        const id = 'abc-123'
        const resolved = ROUTES.PROJECT_DETAIL.replace(':id', id)
        expect(resolved).toBe('/projects/abc-123')
    })
})

describe('ProjectDetailPage component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof ProjectDetailPage).toBe('function')
    })

    it('accepts no required props (uses useParams internally)', () => {
        // Default export function has 0 declared parameters (React function component)
        expect(ProjectDetailPage.length).toBe(0)
    })
})

describe('GeneralTab component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof GeneralTab).toBe('function')
    })

    it('accepts one props argument', () => {
        expect(GeneralTab.length).toBe(1)
    })
})

describe('GitHubTab component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof GitHubTab).toBe('function')
    })

    it('accepts one props argument', () => {
        expect(GitHubTab.length).toBe(1)
    })
})

describe('IssuesTab component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof IssuesTab).toBe('function')
    })

    it('accepts one props argument', () => {
        expect(IssuesTab.length).toBe(1)
    })
})

describe('SessionsTab component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof SessionsTab).toBe('function')
    })

    it('accepts one props argument', () => {
        expect(SessionsTab.length).toBe(1)
    })
})

describe('NotesTab component', () => {
    it('is exported as a function (React component)', () => {
        expect(typeof NotesTab).toBe('function')
    })

    it('accepts one props argument', () => {
        expect(NotesTab.length).toBe(1)
    })
})
