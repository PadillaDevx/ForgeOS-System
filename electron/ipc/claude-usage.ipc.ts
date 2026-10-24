/**
 * claude-usage.ipc.ts
 *
 * Handlers IPC del uso de sesión de Claude (límite de 5 h de Claude Pro/Max).
 * Los datos llegan desde la status line de Claude Code por archivo local;
 * no se usan credenciales de Claude ni endpoints de Anthropic.
 */

import { BrowserWindow, ipcMain } from 'electron'
import { safeHandle } from './ipc.utils'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'
import { ClaudeUsageWatcher } from './ai-providers/claude-usage.watcher'

const watcher = new ClaudeUsageWatcher()
let unsubscribe: (() => void) | null = null

/** Registra el handler del getter, suscribe la difusión a las ventanas y arranca el watcher. */
export function registerClaudeUsageIpc(): void {
    ipcMain.handle(IPC_CHANNELS.CLAUDE_USAGE_GET, () => safeHandle(() => watcher.refresh()))

    unsubscribe = watcher.subscribe((usage) => {
        for (const win of BrowserWindow.getAllWindows()) {
            if (!win.isDestroyed()) win.webContents.send(IPC_CHANNELS.CLAUDE_USAGE_UPDATED, usage)
        }
    })

    watcher.start()
}

/** Detiene el watcher. Llamar en `will-quit`. */
export function stopClaudeUsageIpc(): void {
    unsubscribe?.()
    unsubscribe = null
    watcher.stop()
}
