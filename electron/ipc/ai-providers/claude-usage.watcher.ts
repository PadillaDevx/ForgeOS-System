/**
 * claude-usage.watcher.ts
 *
 * Observa `~/.claude/forgeos-usage.json` y mantiene el último `ClaudeUsage`.
 * Vigila el DIRECTORIO (no el archivo) para sobrevivir a los reemplazos
 * atómicos (tmp + rename) que hace la status line. Si el directorio no existe,
 * reintenta con un intervalo largo; nunca lanza excepciones hacia el proceso.
 */

import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import type { ClaudeUsage } from '../../../src/services/ai/ai-types'
import { normalizeClaudeUsage } from './claude-usage.normalize'

export const CLAUDE_USAGE_FILE_NAME = 'forgeos-usage.json'

const DEBOUNCE_MS = 200
const RETRY_MS = 30_000

type UsageListener = (usage: ClaudeUsage) => void

export class ClaudeUsageWatcher {
    private readonly dir: string
    private readonly filePath: string
    private usage: ClaudeUsage = { status: 'no-data' }
    private watcher: fs.FSWatcher | null = null
    private debounceTimer: NodeJS.Timeout | null = null
    private retryTimer: NodeJS.Timeout | null = null
    private readonly listeners = new Set<UsageListener>()

    constructor(dir: string = path.join(os.homedir(), '.claude')) {
        this.dir = dir
        this.filePath = path.join(dir, CLAUDE_USAGE_FILE_NAME)
    }

    /** Lectura inicial y arranque del watcher. Idempotente. */
    start(): void {
        this.readNow()
        this.attach()
    }

    /** Cierra el watcher y los timers. No deja nada vivo. */
    stop(): void {
        if (this.debounceTimer) clearTimeout(this.debounceTimer)
        if (this.retryTimer) clearTimeout(this.retryTimer)
        this.debounceTimer = null
        this.retryTimer = null
        this.watcher?.close()
        this.watcher = null
        this.listeners.clear()
    }

    getUsage(): ClaudeUsage {
        return this.usage
    }

    /** Relee el archivo ahora (sin esperar al watcher) y devuelve el resultado. */
    refresh(): ClaudeUsage {
        this.readNow()
        return this.usage
    }

    /** Suscribe a cambios. Devuelve la función para cancelar la suscripción. */
    subscribe(listener: UsageListener): () => void {
        this.listeners.add(listener)
        return () => {
            this.listeners.delete(listener)
        }
    }

    private attach(): void {
        if (this.watcher) return
        if (!fs.existsSync(this.dir)) {
            this.scheduleRetry()
            return
        }
        try {
            this.watcher = fs.watch(this.dir, (_event, fileName) => {
                if (fileName && fileName !== CLAUDE_USAGE_FILE_NAME) return
                this.scheduleRead()
            })
            this.watcher.on('error', () => {
                this.watcher?.close()
                this.watcher = null
                this.scheduleRetry()
            })
            this.readNow()
        } catch {
            this.watcher = null
            this.scheduleRetry()
        }
    }

    private scheduleRetry(): void {
        if (this.retryTimer) return
        this.retryTimer = setTimeout(() => {
            this.retryTimer = null
            this.attach()
        }, RETRY_MS)
    }

    private scheduleRead(): void {
        if (this.debounceTimer) clearTimeout(this.debounceTimer)
        this.debounceTimer = setTimeout(() => {
            this.debounceTimer = null
            this.readNow()
        }, DEBOUNCE_MS)
    }

    private readNow(): void {
        const next = this.readFile()
        if (JSON.stringify(next) === JSON.stringify(this.usage)) return
        this.usage = next
        for (const listener of this.listeners) {
            try {
                listener(next)
            } catch {
                /* un listener roto no debe tumbar a los demás */
            }
        }
    }

    private readFile(): ClaudeUsage {
        try {
            const raw: unknown = JSON.parse(fs.readFileSync(this.filePath, 'utf8'))
            const { mtimeMs } = fs.statSync(this.filePath)
            return normalizeClaudeUsage(raw, mtimeMs)
        } catch {
            // Archivo ausente, JSON corrupto o sin permisos → sin datos
            return { status: 'no-data' }
        }
    }
}
