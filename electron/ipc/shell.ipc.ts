/**
 * @file shell.ipc.ts
 * @description IPC handler for shell utilities such as opening external URLs
 * in the user's default browser via Electron's shell module.
 */

import { ipcMain, shell } from 'electron'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import type { IpcResponse } from '../../src/types/ipc.types'

/**
 * Registers the shell utility IPC handlers with the main process.
 */
export function registerShellHandlers(): void {
    /**
     * Opens a URL in the system default browser.
     * Only allows http/https URLs to prevent potential security issues.
     */
    ipcMain.handle(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, async (_, url: unknown): Promise<IpcResponse<void>> => {
        try {
            if (typeof url !== 'string') {
                return { success: false, error: 'Invalid URL' }
            }
            // Validate URL scheme for security — only allow http/https
            const parsed = new URL(url)
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                return { success: false, error: 'Only http/https URLs are allowed' }
            }
            await shell.openExternal(url)
            return { success: true, data: undefined }
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : 'Failed to open URL' }
        }
    })
}
