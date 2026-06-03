/**
 * @file updater.ts
 *
 * Auto-update integration usando electron-updater.
 * Descarga las actualizaciones en background desde GitHub Releases
 * y notifica al renderer para que muestre el prompt de reinicio.
 *
 * Eventos enviados al renderer (canal IPC_CHANNELS.UPDATER_EVENT):
 *   - 'checking'       : buscando actualizaciones
 *   - 'available'      : nueva versión encontrada (incluye `version`)
 *   - 'not-available'  : ya está en la última versión
 *   - 'downloading'    : progreso de descarga (incluye `percent`)
 *   - 'downloaded'     : descarga completa, lista para instalar (incluye `version`)
 *   - 'error'          : algo falló (incluye `message`)
 */

import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'

/** Forma del evento que llega al renderer. */
export interface UpdaterEvent {
    status: 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error'
    version?: string
    percent?: number
    message?: string
}

let initialized = false

/** Envía un evento al renderer si la ventana sigue viva. */
function emit(window: BrowserWindow | null, event: UpdaterEvent): void {
    if (window && !window.isDestroyed()) {
        window.webContents.send(IPC_CHANNELS.UPDATER_EVENT, event)
    }
}

/**
 * Inicializa el auto-updater y registra los listeners necesarios.
 * Debe llamarse una única vez tras crear la ventana principal.
 *
 * En desarrollo no hace nada (no hay paquete instalado que actualizar).
 */
export function initAutoUpdater(window: BrowserWindow): void {
    if (initialized) return
    initialized = true

    // En dev no hay nada que actualizar — el package es la copia del repo
    if (!app.isPackaged) {
        console.log('[Updater] Skipping in dev mode')
        return
    }

    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = true

    autoUpdater.on('checking-for-update', () => {
        emit(window, { status: 'checking' })
    })

    autoUpdater.on('update-available', (info) => {
        emit(window, { status: 'available', version: info.version })
    })

    autoUpdater.on('update-not-available', () => {
        emit(window, { status: 'not-available' })
    })

    autoUpdater.on('download-progress', (progress) => {
        emit(window, { status: 'downloading', percent: Math.round(progress.percent) })
    })

    autoUpdater.on('update-downloaded', (info) => {
        emit(window, { status: 'downloaded', version: info.version })
    })

    autoUpdater.on('error', (err) => {
        emit(window, { status: 'error', message: err?.message ?? 'Unknown updater error' })
    })

    // Chequeo inicial tras 3s (deja que arranque la UI primero)
    setTimeout(() => {
        autoUpdater.checkForUpdates().catch((err) => {
            console.error('[Updater] initial check failed:', err)
        })
    }, 3000)

    // Re-chequeo periódico cada 6 horas mientras la app esté abierta
    setInterval(() => {
        autoUpdater.checkForUpdates().catch((err) => {
            console.error('[Updater] periodic check failed:', err)
        })
    }, 6 * 60 * 60 * 1000)
}

/**
 * Instala la actualización descargada y reinicia la app.
 * Llamado desde el renderer cuando el usuario acepta el prompt.
 */
export function quitAndInstall(): void {
    autoUpdater.quitAndInstall()
}

/**
 * Fuerza un chequeo manual de actualizaciones.
 */
export async function checkForUpdates(): Promise<void> {
    if (!app.isPackaged) return
    await autoUpdater.checkForUpdates()
}
