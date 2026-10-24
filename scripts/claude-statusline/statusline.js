#!/usr/bin/env node
/**
 * statusline.js
 *
 * Status line de Claude Code. Claude Code envía un JSON por stdin; si trae
 * `rate_limits` (suscripciones Pro/Max) lo guarda en `~/.claude/forgeos-usage.json`
 * para que ForgeOS lo lea, e imprime una línea corta.
 *
 * Node puro, sin dependencias. Nunca lanza: ante JSON vacío o inválido imprime
 * una salida segura. No lee credenciales ni llama a ningún endpoint.
 *
 * Variable opcional FORGEOS_USAGE_FILE: ruta alternativa del archivo (pruebas).
 */

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const USAGE_FILE =
    process.env.FORGEOS_USAGE_FILE || path.join(os.homedir(), '.claude', 'forgeos-usage.json')
const SECONDS_THRESHOLD = 1e11

/** Epoch en segundos, ms o string ISO → epoch en ms. Null si no es válido. */
function toMs(value) {
    if (typeof value === 'number') {
        if (!Number.isFinite(value) || value <= 0) return null
        return value < SECONDS_THRESHOLD ? value * 1000 : value
    }
    if (typeof value === 'string' && value.trim() !== '') {
        const numeric = Number(value)
        if (Number.isFinite(numeric)) return toMs(numeric)
        const parsed = Date.parse(value)
        return Number.isNaN(parsed) ? null : parsed
    }
    return null
}

function writeUsageFile(rateLimits) {
    const fiveHour = rateLimits.five_hour
    if (!fiveHour || typeof fiveHour.used_percentage !== 'number') return null

    const payload = {
        five_hour: fiveHour,
        updated_at: Date.now(),
    }
    if (rateLimits.seven_day) payload.seven_day = rateLimits.seven_day

    fs.mkdirSync(path.dirname(USAGE_FILE), { recursive: true })
    const tmp = `${USAGE_FILE}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2))
    fs.renameSync(tmp, USAGE_FILE)
    return fiveHour
}

function formatClock(ms) {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function buildLine(input, fiveHour) {
    if (fiveHour) {
        const resetsAt = toMs(fiveHour.resets_at)
        const pct = Math.round(fiveHour.used_percentage)
        return resetsAt
            ? `Sesión ${pct}% · reinicia ${formatClock(resetsAt)}`
            : `Sesión ${pct}%`
    }
    const model = input && input.model && (input.model.display_name || input.model.id)
    return model || 'Claude'
}

function readStdin() {
    return new Promise((resolve) => {
        let data = ''
        process.stdin.setEncoding('utf8')
        process.stdin.on('data', (chunk) => {
            data += chunk
        })
        process.stdin.on('end', () => resolve(data))
        process.stdin.on('error', () => resolve(''))
    })
}

async function main() {
    let input = null
    try {
        const raw = await readStdin()
        input = raw.trim() ? JSON.parse(raw) : null
    } catch {
        input = null
    }

    let fiveHour = null
    try {
        const rateLimits = input && input.rate_limits
        if (rateLimits && typeof rateLimits === 'object') {
            fiveHour = writeUsageFile(rateLimits)
        }
    } catch {
        // Escritura fallida (permisos, disco): la status line sigue funcionando
        fiveHour = null
    }

    process.stdout.write(`${buildLine(input, fiveHour)}\n`)
}

main()
