/**
 * ProjectsComponents.test.ts
 *
 * Tests para los componentes extraídos de ProjectsPage en Feature 9.
 * El entorno de vitest es node, por lo que son tests de lógica pura — sin renderizado DOM.
 */

import { describe, it, expect } from 'vitest'
import { ProjectListItem } from '../ProjectListItem'
import { ImportGitHubModal } from '../ImportGitHubModal'
import { GitHubProjectsSection } from '../GitHubProjectsSection'
import { CreateProjectModal } from '../CreateProjectModal'
import { GitHubProjectRow } from '../GitHubProjectRow'
import { GitHubProjectCreateForm } from '../GitHubProjectCreateForm'

describe('ProjectListItem component', () => {
    it('is exported as a named function (React component)', () => {
        expect(typeof ProjectListItem).toBe('function')
    })

    it('accepts one props argument (project, onClick, onDelete)', () => {
        expect(ProjectListItem.length).toBe(1)
    })

    it('has a non-empty function name', () => {
        expect(ProjectListItem.name).toBe('ProjectListItem')
    })
})

describe('ImportGitHubModal component', () => {
    it('is exported as a named function (React component)', () => {
        expect(typeof ImportGitHubModal).toBe('function')
    })

    it('accepts one props argument (existingRepoNames, onImport, onCancel)', () => {
        expect(ImportGitHubModal.length).toBe(1)
    })

    it('has a non-empty function name', () => {
        expect(ImportGitHubModal.name).toBe('ImportGitHubModal')
    })
})

describe('GitHubProjectsSection component', () => {
    it('is exported as a named function (React component)', () => {
        expect(typeof GitHubProjectsSection).toBe('function')
    })

    it('accepts no props (self-contained section)', () => {
        expect(GitHubProjectsSection.length).toBe(0)
    })

    it('has a non-empty function name', () => {
        expect(GitHubProjectsSection.name).toBe('GitHubProjectsSection')
    })
})

describe('CreateProjectModal component', () => {
    it('is exported as a named function (React component)', () => {
        expect(typeof CreateProjectModal).toBe('function')
    })

    it('accepts one props argument (onConfirm, onCancel, creating)', () => {
        expect(CreateProjectModal.length).toBe(1)
    })

    it('has a non-empty function name', () => {
        expect(CreateProjectModal.name).toBe('CreateProjectModal')
    })
})

describe('GitHubProjectRow component', () => {
    it('is exported as a named function (React component)', () => {
        expect(typeof GitHubProjectRow).toBe('function')
    })

    it('accepts one props argument (project, actionLoading, formatDate, onNavigate, onClose, onReopen)', () => {
        expect(GitHubProjectRow.length).toBe(1)
    })

    it('has a non-empty function name', () => {
        expect(GitHubProjectRow.name).toBe('GitHubProjectRow')
    })
})

describe('GitHubProjectCreateForm component', () => {
    it('is exported as a named function (React component)', () => {
        expect(typeof GitHubProjectCreateForm).toBe('function')
    })

    it('accepts one props argument (newTitle, newDesc, creating, onTitleChange, onDescChange, onSubmit, onCancel)', () => {
        expect(GitHubProjectCreateForm.length).toBe(1)
    })

    it('has a non-empty function name', () => {
        expect(GitHubProjectCreateForm.name).toBe('GitHubProjectCreateForm')
    })
})
