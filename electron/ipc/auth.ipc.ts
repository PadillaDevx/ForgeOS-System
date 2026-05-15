/**
 * @file auth.ipc.ts
 * @description IPC handlers for GitHub OAuth device flow authentication.
 * Manages the device authorization grant flow and secure token storage
 * using Electron's safeStorage API.
 */

import { ipcMain, safeStorage, app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import { clearSessionToken, setSessionToken } from './session-token'

const GITHUB_DEVICE_URL = 'https://github.com/login/device/code'
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token'
const TOKEN_FILE_NAME = 'token.enc'

/**
 * Returns the path to the encrypted token file in the user data directory.
 */
function getTokenPath(): string {
    return path.join(app.getPath('userData'), TOKEN_FILE_NAME)
}

interface DeviceFlowResponse {
    device_code: string
    user_code: string
    verification_uri: string
    expires_in: number
    interval: number
}

interface TokenPollResponse {
    access_token?: string
    error?: string
    error_description?: string
}

/**
 * Initiates the GitHub device authorization flow.
 * Requests device and user codes from GitHub.
 */
async function handleStartDeviceFlow(): Promise<IpcResponse<DeviceFlowResponse>> {
    try {
        const clientId = process.env['VITE_GITHUB_CLIENT_ID']

        if (!clientId || clientId === 'YOUR_GITHUB_CLIENT_ID') {
            return {
                success: false,
                error: 'GitHub Client ID is not configured. Set VITE_GITHUB_CLIENT_ID in your .env file.',
            }
        }

        const response = await fetch(GITHUB_DEVICE_URL, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                client_id: clientId,
                scope: 'repo user',
            }),
        })

        if (!response.ok) {
            return { success: false, error: `GitHub API error: ${response.status}` }
        }

        const data = (await response.json()) as DeviceFlowResponse
        return { success: true, data }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error starting device flow',
        }
    }
}

/**
 * Polls GitHub for the OAuth access token using the device code.
 * Returns the token on success or an error code on failure.
 */
async function handlePollDeviceFlow(
    deviceCode: string
): Promise<IpcResponse<{ access_token: string }>> {
    try {
        const clientId = process.env['VITE_GITHUB_CLIENT_ID']

        if (!clientId || clientId === 'YOUR_GITHUB_CLIENT_ID') {
            return { success: false, error: 'GitHub Client ID is not configured.' }
        }

        const response = await fetch(GITHUB_TOKEN_URL, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                client_id: clientId,
                device_code: deviceCode,
                grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
            }),
        })

        if (!response.ok) {
            return { success: false, error: `GitHub API error: ${response.status}` }
        }

        const data = (await response.json()) as TokenPollResponse

        if (data.error) {
            return { success: false, error: data.error }
        }

        if (!data.access_token) {
            return { success: false, error: 'authorization_pending' }
        }

        setSessionToken(data.access_token)
        return { success: true, data: { access_token: data.access_token } }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error polling device flow',
        }
    }
}

/**
 * Encrypts and saves the OAuth token to the user data directory.
 */
function handleSaveToken(token: string): IpcResponse<void> {
    try {
        if (!safeStorage.isEncryptionAvailable()) {
            return { success: false, error: 'Encryption is not available on this system' }
        }

        const encrypted = safeStorage.encryptString(token)
        fs.writeFileSync(getTokenPath(), encrypted)

        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error saving token',
        }
    }
}

/**
 * Reads and decrypts the stored OAuth token.
 * Returns null if no token is stored.
 */
function handleLoadToken(): IpcResponse<string | null> {
    try {
        const tokenPath = getTokenPath()

        if (!fs.existsSync(tokenPath)) {
            return { success: true, data: null }
        }

        if (!safeStorage.isEncryptionAvailable()) {
            return { success: false, error: 'Encryption is not available on this system' }
        }

        const encrypted = fs.readFileSync(tokenPath)
        const token = safeStorage.decryptString(encrypted)

        return { success: true, data: token }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error loading token',
        }
    }
}

/**
 * Deletes the stored token file to log out the user.
 */
function handleLogout(): IpcResponse<void> {
    try {
        const tokenPath = getTokenPath()

        if (fs.existsSync(tokenPath)) {
            fs.unlinkSync(tokenPath)
        }

        clearSessionToken()
        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error during logout',
        }
    }
}

/**
 * Registers all authentication IPC handlers with the main process.
 * Must be called after the Electron app is ready.
 */
export function registerAuthHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.AUTH_START_DEVICE_FLOW, () => handleStartDeviceFlow())
    ipcMain.handle(IPC_CHANNELS.AUTH_POLL_DEVICE_FLOW, (_, deviceCode: string) =>
        handlePollDeviceFlow(deviceCode)
    )
    ipcMain.handle(IPC_CHANNELS.AUTH_SAVE_TOKEN, (_, token: string) => handleSaveToken(token))
    ipcMain.handle(IPC_CHANNELS.AUTH_LOAD_TOKEN, () => handleLoadToken())
    ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, () => handleLogout())
}
