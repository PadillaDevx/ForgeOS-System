/**
 * session-start.utils.test.ts
 *
 * Pruebas de las reglas de inicio de sesión: título y issue_id del payload para
 * cada alcance, y reconstrucción de issues desde una sesión guardada.
 */

import { describe, it, expect } from 'vitest'
import { parseSessionIssues, toCreateSessionPayload } from '../session-start.utils'

describe('toCreateSessionPayload', () => {
    it('sesión de un solo issue usa su número y título', () => {
        const payload = toCreateSessionPayload({
            repoFullName: 'acme/api',
            issues: [{ number: 12, title: 'Login roto' }],
        })

        expect(payload).toMatchObject({ repo_name: 'acme/api', issue_id: 12, issue_title: 'Login roto' })
        expect(payload.issues).toEqual([{ number: 12, title: 'Login roto' }])
    })

    it('varios issues: issue_id es el primero y el título indica cuántos hay más', () => {
        const payload = toCreateSessionPayload({
            repoFullName: 'acme/api',
            issues: [
                { number: 12, title: 'Login roto' },
                { number: 14, title: 'Timeout' },
                { number: 19, title: 'Docs' },
            ],
        })

        expect(payload.issue_id).toBe(12)
        expect(payload.issue_title).toBe('Login roto +2')
        expect(payload.issues).toHaveLength(3)
    })

    it('sesión de repo sin issues usa el nombre del repo como título', () => {
        const payload = toCreateSessionPayload({ repoFullName: 'acme/web', issues: [] })

        expect(payload).toMatchObject({ repo_name: 'acme/web', issue_id: 0, issue_title: 'acme/web' })
    })

    it('sesión de proyecto usa el título indicado por encima del nombre del repo', () => {
        const payload = toCreateSessionPayload({
            repoFullName: 'acme/web',
            issues: [],
            title: 'Rediseño',
            projectId: 'p-1',
        })

        expect(payload).toMatchObject({ issue_title: 'Rediseño', projectId: 'p-1' })
    })

    it('sesión de solo notas no tiene repo y usa el título o "Notas"', () => {
        expect(toCreateSessionPayload({ repoFullName: null, issues: [], title: '  Ideas  ' })).toMatchObject({
            repo_name: '',
            issue_id: 0,
            issue_title: 'Ideas',
        })
        expect(toCreateSessionPayload({ repoFullName: null, issues: [], title: '   ' })).toMatchObject({
            issue_title: 'Notas',
        })
    })
})

describe('parseSessionIssues', () => {
    it('lee la lista completa de issues_json', () => {
        const issues = parseSessionIssues({
            issue_id: 12,
            issue_title: 'Login roto +1',
            issues_json: JSON.stringify([
                { number: 12, title: 'Login roto' },
                { number: 14, title: 'Timeout' },
            ]),
        })

        expect(issues).toEqual([
            { number: 12, title: 'Login roto' },
            { number: 14, title: 'Timeout' },
        ])
    })

    it('usa el issue único cuando no hay issues_json (sesiones anteriores)', () => {
        expect(parseSessionIssues({ issue_id: 7, issue_title: 'Antiguo', issues_json: null })).toEqual([
            { number: 7, title: 'Antiguo' },
        ])
    })

    it('devuelve lista vacía para sesiones de repo o de notas (issue_id 0)', () => {
        expect(parseSessionIssues({ issue_id: 0, issue_title: 'Ideas', issues_json: null })).toEqual([])
    })

    it('ignora un issues_json corrupto o con entradas inválidas', () => {
        expect(parseSessionIssues({ issue_id: 3, issue_title: 'X', issues_json: '{roto' })).toEqual([
            { number: 3, title: 'X' },
        ])
        expect(
            parseSessionIssues({
                issue_id: 3,
                issue_title: 'X',
                issues_json: JSON.stringify([{ number: 'no', title: 1 }]),
            }),
        ).toEqual([{ number: 3, title: 'X' }])
    })
})
