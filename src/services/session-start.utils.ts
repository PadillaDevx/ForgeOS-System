/**
 * session-start.utils.ts
 *
 * Reglas para iniciar una sesión desde el modal de nueva sesión. Cubren cuatro
 * alcances: proyecto vinculado, repositorio, uno o varios issues y solo notas.
 * Funciones puras, sin React ni IPC, para poder probarlas.
 */

import type { SessionIssueRef, WorkSession } from '../types/session.types'

/** Lo que el modal entrega al iniciar una sesión. */
export interface StartSessionParams {
    /** `owner/nombre` del repo, o null si la sesión no está ligada a un repo. */
    repoFullName: string | null
    /** Issues que cubre la sesión. Vacío para sesiones de repo o de solo notas. */
    issues: SessionIssueRef[]
    /** Título para sesiones sin issue. */
    title?: string
    projectId?: string
}

/** Payload que espera `sessionService.startSession`. */
export interface CreateSessionPayload {
    repo_name: string
    issue_id: number
    issue_title: string
    projectId?: string
    issues: SessionIssueRef[]
}

/**
 * Convierte los parámetros del modal al payload de creación.
 * `issue_id` queda en 0 cuando no hay issues (la columna es NOT NULL).
 * Con varios issues, el título resume el primero y cuántos hay más.
 */
export function toCreateSessionPayload(params: StartSessionParams): CreateSessionPayload {
    const [first] = params.issues
    const extra = params.issues.length - 1
    const title = params.title?.trim()

    let issueTitle: string
    if (first && extra > 0) issueTitle = `${first.title} +${extra}`
    else if (first) issueTitle = first.title
    else issueTitle = title || params.repoFullName || 'Notas'

    return {
        repo_name: params.repoFullName ?? '',
        issue_id: first?.number ?? 0,
        issue_title: issueTitle,
        projectId: params.projectId,
        issues: params.issues,
    }
}

/**
 * Reconstruye la lista de issues de una sesión.
 * Usa `issues_json` si existe; si no, el issue único de la sesión (si tiene número).
 * Las sesiones de repo o de solo notas (issue_id 0) devuelven lista vacía.
 */
export function parseSessionIssues(session: Pick<WorkSession, 'issue_id' | 'issue_title' | 'issues_json'>): SessionIssueRef[] {
    if (session.issues_json) {
        try {
            const parsed: unknown = JSON.parse(session.issues_json)
            if (Array.isArray(parsed)) {
                const valid = parsed.filter(
                    (i): i is SessionIssueRef =>
                        typeof i === 'object' && i !== null &&
                        typeof (i as SessionIssueRef).number === 'number' &&
                        typeof (i as SessionIssueRef).title === 'string',
                )
                if (valid.length > 0) return valid
            }
        } catch {
            // JSON corrupto: se cae al issue único
        }
    }
    if (session.issue_id > 0) return [{ number: session.issue_id, title: session.issue_title }]
    return []
}
