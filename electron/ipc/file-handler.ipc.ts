/**
 * @file file-handler.ipc.ts
 *
 * IPC handlers para lectura de archivos del sistema de archivos.
 */

import { ipcMain } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { IPC_CHANNELS } from '../../src/constants/ipc.constants'

/** Extensiones de texto permitidas para cargar en contexto de IA. */
const TEXT_EXTENSIONS = [
    '.md', '.markdown',
    '.json', '.js', '.mjs', '.cjs',
    '.ts', '.tsx', '.jsx',
    '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift',
    '.html', '.css', '.scss', '.less',
    '.yaml', '.yml', '.toml', '.ini', '.conf', '.cfg',
    '.sh', '.bash', '.zsh',
    '.txt', '.log', '.env', '.gitignore', '.dockerignore',
    '.sql', '.graphql', '.gql',
    '.xml', '.svg', '.vue', '.svelte',
]

/**
 * Registra los IPC handlers de file-handler.
 */
export function registerFileHandlerIpc(): void {
    ipcMain.handle(IPC_CHANNELS.FILE_READ_TEXT, async (_event, filePath: string): Promise<{ success: boolean; content?: string; name?: string; size?: number; error?: string }> => {
        try {
            const ext = path.extname(filePath).toLowerCase()
            if (!TEXT_EXTENSIONS.includes(ext)) {
                return { success: false, error: `Extensión no permitida: ${ext}` }
            }

            if (!fs.existsSync(filePath)) {
                return { success: false, error: 'El archivo no existe' }
            }

            const stat = fs.statSync(filePath)
            if (stat.size > 2 * 1024 * 1024) {
                return { success: false, error: 'El archivo excede 2MB' }
            }

            const content = fs.readFileSync(filePath, 'utf-8')
            return {
                success: true,
                content,
                name: path.basename(filePath),
                size: stat.size,
            }
        } catch (err) {
            return { success: false, error: String(err) }
        }
    })

    ipcMain.handle(IPC_CHANNELS.FILE_OPEN_DIALOG, async (): Promise<{ canceled: boolean; filePaths: string[] }> => {
        const { dialog } = await import('electron')
        const result = await dialog.showOpenDialog({
            properties: ['openFile', 'multiSelections'],
            filters: [
                {
                    name: 'Archivos de texto',
                    extensions: TEXT_EXTENSIONS.map((e) => e.replace('.', '')),
                },
                { name: 'Todos los archivos', extensions: ['*'] },
            ],
        })
        return { canceled: result.canceled, filePaths: result.filePaths }
    })
}
