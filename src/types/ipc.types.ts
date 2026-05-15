/**
 * @file ipc.types.ts
 * @description TypeScript types for IPC communication between
 * the Electron main process and the React renderer.
 */

export interface IpcResponse<T = unknown> {
    success: boolean
    data?: T
    error?: string
    cached?: boolean
}
