/**
 * @file auth.ipc.ts
 * @description IPC handlers for GitHub OAuth device flow authentication.
 * Manages the device authorization grant flow and secure token storage
 * using Electron's safeStorage API. Supports multiple GitHub accounts
 * via per-user encrypted token files and a profiles.json index.
 */

import { ipcMain, safeStorage, app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'
import { clearSessionToken, setSessionToken, setCurrentLogin, clearCurrentLogin, getCurrentLogin } from './session-token'

const GITHUB_DEVICE_URL = 'https://github.com/login/device/code'
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token'

interface ProfilesData {
    currentLogin: string
    profiles: string[]
}

/**
 * Returns the path to the encrypted token file for a given GitHub login.
 */
function getTokenPath(username: string): string {
    return path.join(app.getPath('userData'), `token-${username}.enc`)
}

/**
 * Returns the path to the profiles index file.
 */
function getProfilesPath(): string {
    return path.join(app.getPath('userData'), 'profiles.json')
}

/**
 * Reads the profiles index from disk. Returns defaults if not found.
 */
function readProfiles(): ProfilesData {
    const profilesPath = getProfilesPath()
    if (!fs.existsSync(profilesPath)) {
        return { currentLogin: '', profiles: [] }
    }
    try {
        return JSON.parse(fs.readFileSync(profilesPath, 'utf-8')) as ProfilesData
    } catch {
        return { currentLogin: '', profiles: [] }
    }
}

/**
 * Persists the profiles index to disk.
 */
function writeProfiles(data: ProfilesData): void {
    fs.writeFileSync(getProfilesPath(), JSON.stringify(data, null, 2), 'utf-8')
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
                error: 'GitHub authentication is not configured. Please contact the app developer.',
            }
        }

        const response = await fetch(GITHUB_DEVICE_URL, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                client_id: clientId,
                scope: 'repo read:org user project',
            }).toString(),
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
 * Sets the token in memory so the renderer can immediately call getGitHubUser.
 * Returns the token so the renderer can call auth:save-token with the login.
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
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                client_id: clientId,
                device_code: deviceCode,
                grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
            }).toString(),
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

        // Store in memory so github.ipc can use it immediately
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
 * Encrypts and saves the OAuth token to a per-user file,
 * then updates the profiles index.
 */
function handleSaveToken(token: string, login: string): IpcResponse<void> {
    try {
        if (!login) {
            return { success: false, error: 'GitHub login is required to save token' }
        }
        if (!safeStorage.isEncryptionAvailable()) {
            return { success: false, error: 'Encryption is not available on this system' }
        }

        const encrypted = safeStorage.encryptString(token)
        fs.writeFileSync(getTokenPath(login), encrypted)

        const profiles = readProfiles()
        if (!profiles.profiles.includes(login)) {
            profiles.profiles.push(login)
        }
        profiles.currentLogin = login
        writeProfiles(profiles)

        setSessionToken(token)
        setCurrentLogin(login)

        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error saving token',
        }
    }
}

/**
 * Reads and decrypts the stored OAuth token for the current profile.
 * Returns null if no profile is active.
 */
function handleLoadToken(): IpcResponse<string | null> {
    try {
        const profiles = readProfiles()
        const login = profiles.currentLogin

        if (!login) {
            return { success: true, data: null }
        }

        const tokenPath = getTokenPath(login)
        if (!fs.existsSync(tokenPath)) {
            return { success: true, data: null }
        }

        if (!safeStorage.isEncryptionAvailable()) {
            return { success: false, error: 'Encryption is not available on this system' }
        }

        const encrypted = fs.readFileSync(tokenPath)
        let token: string
        try {
            token = safeStorage.decryptString(encrypted)
        } catch {
            // Token was encrypted in a different app context (different build, OS keychain
            // invalidated, etc.). Remove the stale file and clear the active profile so
            // the user is prompted to log in again instead of crashing on every startup.
            fs.unlinkSync(tokenPath)
            const staleProfiles = readProfiles()
            staleProfiles.currentLogin = ''
            writeProfiles(staleProfiles)
            return { success: true, data: null }
        }

        setSessionToken(token)
        setCurrentLogin(login)

        return { success: true, data: token }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error loading token',
        }
    }
}

/**
 * Clears the current session without deleting the token file,
 * so the user can switch back later.
 */
function handleLogout(): IpcResponse<void> {
    try {
        const profiles = readProfiles()
        profiles.currentLogin = ''
        writeProfiles(profiles)

        clearSessionToken()
        clearCurrentLogin()

        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error during logout',
        }
    }
}

/**
 * Returns the list of saved profiles and the currently active login.
 */
function handleListProfiles(): IpcResponse<{ currentLogin: string; profiles: string[] }> {
    try {
        const data = readProfiles()
        return { success: true, data }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error listing profiles',
        }
    }
}

/**
 * Switches the active profile to the given login and loads its token into memory.
 */
function handleSwitchProfile(login: string): IpcResponse<void> {
    try {
        const tokenPath = getTokenPath(login)
        if (!fs.existsSync(tokenPath)) {
            return { success: false, error: `No saved token for ${login}` }
        }

        if (!safeStorage.isEncryptionAvailable()) {
            return { success: false, error: 'Encryption is not available on this system' }
        }

        const encrypted = fs.readFileSync(tokenPath)
        const token = safeStorage.decryptString(encrypted)

        const profiles = readProfiles()
        profiles.currentLogin = login
        if (!profiles.profiles.includes(login)) {
            profiles.profiles.push(login)
        }
        writeProfiles(profiles)

        setSessionToken(token)
        setCurrentLogin(login)

        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error switching profile',
        }
    }
}

/**
 * Deletes the encrypted token file for the given login and removes it from the profiles index.
 */
function handleDeleteProfile(login: string): IpcResponse<void> {
    try {
        const tokenPath = getTokenPath(login)
        if (fs.existsSync(tokenPath)) {
            fs.unlinkSync(tokenPath)
        }

        const profiles = readProfiles()
        profiles.profiles = profiles.profiles.filter((p) => p !== login)
        if (profiles.currentLogin === login) {
            profiles.currentLogin = ''
            clearSessionToken()
            clearCurrentLogin()
        }
        writeProfiles(profiles)

        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error deleting profile',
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
    ipcMain.handle(IPC_CHANNELS.AUTH_SAVE_TOKEN, (_, token: string, login: string) =>
        handleSaveToken(token, login)
    )
    ipcMain.handle(IPC_CHANNELS.AUTH_LOAD_TOKEN, () => handleLoadToken())
    ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, () => handleLogout())
    ipcMain.handle(IPC_CHANNELS.AUTH_LIST_PROFILES, () => handleListProfiles())
    ipcMain.handle(IPC_CHANNELS.AUTH_SWITCH_PROFILE, (_, login: string) => handleSwitchProfile(login))
    ipcMain.handle(IPC_CHANNELS.AUTH_DELETE_PROFILE, (_, login: string) => handleDeleteProfile(login))
}

