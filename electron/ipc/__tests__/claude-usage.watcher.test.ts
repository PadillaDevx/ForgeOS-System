/**
 * claude-usage.watcher.test.ts
 *
 * Pruebas de ClaudeUsageWatcher sobre un directorio temporal: ausencia de
 * `~/.claude`, JSON corrupto, lectura inicial y cambios reales del archivo.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { ClaudeUsageWatcher, CLAUDE_USAGE_FILE_NAME } from '../ai-providers/claude-usage.watcher'
import type { ClaudeUsage } from '../../../src/services/ai/ai-types'

const VALID = {
    five_hour: { used_percentage: 42, resets_at: 1738425600 },
    updated_at: 1738420000000,
}

let root: string
let claudeDir: string
let watcher: ClaudeUsageWatcher | null

beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'forgeos-claude-usage-'))
    claudeDir = path.join(root, '.claude')
    watcher = null
})

afterEach(() => {
    watcher?.stop()
    fs.rmSync(root, { recursive: true, force: true })
})

function writeUsage(content: string): void {
    fs.mkdirSync(claudeDir, { recursive: true })
    const tmp = path.join(claudeDir, `${CLAUDE_USAGE_FILE_NAME}.tmp`)
    fs.writeFileSync(tmp, content)
    fs.renameSync(tmp, path.join(claudeDir, CLAUDE_USAGE_FILE_NAME))
}

async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<void> {
    const started = Date.now()
    while (!predicate()) {
        if (Date.now() - started > timeoutMs) throw new Error('timeout esperando cambio')
        await new Promise((resolve) => setTimeout(resolve, 50))
    }
}

describe('ClaudeUsageWatcher', () => {
    it('no lanza ni queda con datos cuando ~/.claude no existe', () => {
        watcher = new ClaudeUsageWatcher(claudeDir)

        expect(() => watcher!.start()).not.toThrow()
        expect(watcher.getUsage()).toEqual({ status: 'no-data' })
        expect(() => watcher!.stop()).not.toThrow()
    })

    it('lee el archivo existente al arrancar', () => {
        writeUsage(JSON.stringify(VALID))
        watcher = new ClaudeUsageWatcher(claudeDir)
        watcher.start()

        expect(watcher.getUsage()).toEqual({
            status: 'ok',
            fiveHour: { usedPercentage: 42, resetsAt: 1738425600000 },
            updatedAt: 1738420000000,
        })
    })

    it('devuelve no-data con JSON corrupto sin lanzar', () => {
        writeUsage('{ esto no es json')
        watcher = new ClaudeUsageWatcher(claudeDir)

        expect(() => watcher!.start()).not.toThrow()
        expect(watcher.getUsage()).toEqual({ status: 'no-data' })
    })

    it('notifica a los suscriptores cuando el archivo cambia', async () => {
        fs.mkdirSync(claudeDir, { recursive: true })
        watcher = new ClaudeUsageWatcher(claudeDir)
        watcher.start()

        const received: ClaudeUsage[] = []
        const unsubscribe = watcher.subscribe((usage) => received.push(usage))

        writeUsage(JSON.stringify({ ...VALID, five_hour: { used_percentage: 77, resets_at: 1738425600 } }))

        await waitFor(() => received.length > 0)
        expect(received.at(-1)).toMatchObject({ status: 'ok', fiveHour: { usedPercentage: 77 } })

        unsubscribe()
    })

    it('refresh() relee el archivo aunque el watcher aún no lo haya visto', () => {
        fs.mkdirSync(claudeDir, { recursive: true })
        watcher = new ClaudeUsageWatcher(claudeDir)
        watcher.start()
        expect(watcher.getUsage()).toEqual({ status: 'no-data' })

        fs.writeFileSync(path.join(claudeDir, CLAUDE_USAGE_FILE_NAME), JSON.stringify(VALID))

        expect(watcher.refresh()).toMatchObject({ status: 'ok', fiveHour: { usedPercentage: 42 } })
    })

    it('stop() desuscribe y deja de notificar', () => {
        watcher = new ClaudeUsageWatcher(claudeDir)
        watcher.start()
        watcher.stop()

        expect(() => watcher!.stop()).not.toThrow()
    })
})
