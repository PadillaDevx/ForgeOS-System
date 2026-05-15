/**
 * @file session-token.ts
 * @description Shared in-memory session token and current login store.
 * Avoids circular imports between auth.ipc and github.ipc.
 */

let _sessionToken: string | null = null
let _currentLogin: string | null = null

export function getSessionToken(): string | null {
    return _sessionToken
}

export function setSessionToken(token: string): void {
    _sessionToken = token
}

export function clearSessionToken(): void {
    _sessionToken = null
}

export function getCurrentLogin(): string | null {
    return _currentLogin
}

export function setCurrentLogin(login: string): void {
    _currentLogin = login
}

export function clearCurrentLogin(): void {
    _currentLogin = null
}
