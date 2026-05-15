/**
 * @file session-token.ts
 * @description Shared in-memory session token store.
 * Avoids circular imports between auth.ipc and github.ipc.
 */

let _sessionToken: string | null = null

export function getSessionToken(): string | null {
    return _sessionToken
}

export function setSessionToken(token: string): void {
    _sessionToken = token
}

export function clearSessionToken(): void {
    _sessionToken = null
}
