/**
 * @file main.ts
 * @description Main Electron process entry point. Creates the BrowserWindow,
 * initializes the SQLite database, registers all IPC handlers, and manages
 * app lifecycle events including auto-pausing active sessions on quit.
 */

import { app, BrowserWindow, ipcMain, shell } from 'electron'
import * as path from 'path'
import { initDatabase, closeDatabase } from './db/database'
import { getActiveSession, updateSession } from './db/queries/sessions.queries'
import { registerAuthHandlers } from './ipc/auth.ipc'
import { registerSessionHandlers } from './ipc/sessions.ipc'
import { registerGithubHandlers } from './ipc/github.ipc'
import { registerGitHubProjectsHandlers } from './ipc/github-projects.ipc'
import { registerProjectsHandlers } from './ipc/projects.ipc'
import { registerProjectNotesHandlers } from './ipc/project-notes.ipc'
import { registerShellHandlers } from './ipc/shell.ipc'
import { registerValidationIpc } from './ipc/validation.ipc'
import { registerValidationTemplatesIpc } from './ipc/validation-templates.ipc'
import { registerAIHandlers } from './ipc/ai.ipc'
import { registerClaudeUsageIpc, stopClaudeUsageIpc } from './ipc/claude-usage.ipc'
import { registerFileHandlerIpc } from './ipc/file-handler.ipc'
import { initAutoUpdater, checkForUpdates, quitAndInstall } from './updater/updater'
import { IPC_CHANNELS } from '../src/constants/ipc.constants'

// Determine renderer URL based on environment.
// electron-vite sets ELECTRON_RENDERER_URL to the actual URL the renderer dev
// server bound to (it auto-increments the port if 5173 is taken). Reading this
// env var avoids loading the wrong app when another dev server is already on
// the default port.
const IS_DEV = process.env['NODE_ENV'] === 'development' || !app.isPackaged
const RENDERER_DEV_URL = process.env['ELECTRON_RENDERER_URL'] ?? 'http://localhost:5173'

let mainWindow: BrowserWindow | null = null

/**
 * Creates and configures the main application window.
 */
function createWindow(): void {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        title: 'ForgeOS',
        backgroundColor: '#0e0e0e',
        // Linux usa este icon en la ventana/taskbar (mac+win lo toman del paquete .app/.exe)
        icon: path.join(__dirname, '../../icon/icon.png'),
        titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
        webPreferences: {
            preload: path.join(__dirname, '../preload/index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false, // Required for contextBridge to work with electron-vite
        },
    })

    if (IS_DEV) {
        mainWindow.loadURL(RENDERER_DEV_URL)
        mainWindow.webContents.openDevTools()
    } else {
        mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
    }

    // Block any window.open / target=_blank popups from renderer; route http(s)
    // through the system browser via shell.openExternal. Defense in depth.
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        try {
            const parsed = new URL(url)
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                void shell.openExternal(url)
            }
        } catch {
            // Invalid URL: deny silently
        }
        return { action: 'deny' }
    })

    mainWindow.on('closed', () => {
        mainWindow = null
    })
}

/**
 * Auto-pauses any active work session when the app is about to quit.
 * This prevents timer data loss on unexpected close.
 */
function handleActiveSessionOnQuit(): void {
    try {
        const activeSession = getActiveSession()
        if (activeSession) {
            updateSession(activeSession.id, {
                status: 'pausada',
            })
            console.log(`[Main] Auto-paused active session: ${activeSession.id}`)
        }
    } catch (error) {
        console.error('[Main] Failed to auto-pause active session:', error)
    }
}

// ─── App Lifecycle ─────────────────────────────────────────────────────────────

app.whenReady().then(() => {
    // Load env variables for development
    if (IS_DEV) {
        try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const dotenv = require('dotenv')
            dotenv.config()
        } catch {
            // dotenv is optional — skip silently if not available
        }
    }

    initDatabase()
    registerAuthHandlers()
    registerSessionHandlers()
    registerGithubHandlers()
    registerGitHubProjectsHandlers()
    registerProjectsHandlers()
    registerProjectNotesHandlers()
    registerShellHandlers()
    registerValidationIpc(ipcMain)
    registerValidationTemplatesIpc(ipcMain)
    registerAIHandlers()
    registerClaudeUsageIpc()
    registerFileHandlerIpc()

    // Auto-updater IPC handlers (no-op si !app.isPackaged)
    ipcMain.handle(IPC_CHANNELS.UPDATER_CHECK, () => checkForUpdates())
    ipcMain.handle(IPC_CHANNELS.UPDATER_QUIT_AND_INSTALL, () => quitAndInstall())

    // App metadata
    ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => app.getVersion())

    createWindow()

    if (mainWindow) {
        initAutoUpdater(mainWindow)
    }

    app.on('activate', () => {
        // On macOS re-create window when dock icon is clicked and no windows are open
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})

app.on('will-quit', () => {
    handleActiveSessionOnQuit()
    stopClaudeUsageIpc()
    closeDatabase()
})

app.on('window-all-closed', () => {
    // On macOS keep the app running in the menu bar
    if (process.platform !== 'darwin') {
        app.quit()
    }
})
