#!/usr/bin/env bash
#
# setup.sh — instala la status line de ForgeOS en Claude Code (macOS).
#
# Hace backup de ~/.claude/settings.json, fusiona la clave `statusLine`
# conservando el resto de claves, y escribe datos de prueba en
# ~/.claude/forgeos-usage.json para que la tarjeta de ForgeOS se llene.
#
# Uso: bash scripts/claude-statusline/setup.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATUSLINE="$SCRIPT_DIR/statusline.js"
CLAUDE_DIR="$HOME/.claude"
SETTINGS="$CLAUDE_DIR/settings.json"
USAGE_FILE="$CLAUDE_DIR/forgeos-usage.json"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"

log() { printf '%s\n' "$*"; }
warn() { printf '⚠️  %s\n' "$*"; }
fail() { printf '❌ %s\n' "$*" >&2; exit 1; }

# ─── 1. Requisitos ──────────────────────────────────────────────────────────────

[ -f "$STATUSLINE" ] || fail "No encuentro statusline.js en $STATUSLINE"

if ! command -v node >/dev/null 2>&1; then
    fail "Node.js no está instalado o no está en el PATH. Instálalo desde https://nodejs.org y vuelve a ejecutar este script."
fi

mkdir -p "$CLAUDE_DIR"

# ─── 2. Backup y merge de settings.json ─────────────────────────────────────────

ACTION_LOG=()

if [ -f "$SETTINGS" ]; then
    cp "$SETTINGS" "$SETTINGS.bak-$TIMESTAMP"
    ACTION_LOG+=("Backup de settings.json → settings.json.bak-$TIMESTAMP")
else
    ACTION_LOG+=("settings.json no existía: se creó uno nuevo")
fi

# El merge lo hace node para no depender de jq. Las rutas van por variables de
# entorno, así no hay problemas de comillas con espacios en la ruta.
MERGE_OUTPUT="$(SETTINGS="$SETTINGS" STATUSLINE="$STATUSLINE" node -e '
const fs = require("node:fs")
const file = process.env.SETTINGS
const statusline = process.env.STATUSLINE

let settings = {}
if (fs.existsSync(file)) {
    const raw = fs.readFileSync(file, "utf8")
    if (raw.trim() !== "") {
        try {
            settings = JSON.parse(raw)
        } catch {
            console.error("settings.json no es JSON válido. No lo modifico; revisa el backup.")
            process.exit(2)
        }
    }
}
if (settings === null || typeof settings !== "object" || Array.isArray(settings)) {
    console.error("settings.json no es un objeto JSON. No lo modifico.")
    process.exit(2)
}

const desired = { type: "command", command: `node "${statusline}"` }
const previous = settings.statusLine

if (previous && JSON.stringify(previous) === JSON.stringify(desired)) {
    console.log("STATUS=unchanged")
} else {
    settings.statusLine = desired
    fs.writeFileSync(file, JSON.stringify(settings, null, 2) + "\n")
    console.log(previous ? "STATUS=replaced" : "STATUS=added")
    if (previous) console.log("PREVIOUS=" + JSON.stringify(previous))
}
')" || fail "No se pudo fusionar settings.json (ver mensaje arriba). Tu archivo original sigue intacto en el backup."

STATUS_VALUE="$(printf '%s\n' "$MERGE_OUTPUT" | sed -n 's/^STATUS=//p')"
case "$STATUS_VALUE" in
    added)     ACTION_LOG+=("statusLine añadido a settings.json") ;;
    replaced)  ACTION_LOG+=("statusLine reemplazado en settings.json") ;;
    unchanged) ACTION_LOG+=("statusLine ya estaba configurado igual") ;;
esac

if [ "$STATUS_VALUE" = "replaced" ]; then
    PREVIOUS_VALUE="$(printf '%s\n' "$MERGE_OUTPUT" | sed -n 's/^PREVIOUS=//p')"
    warn "Había un statusLine distinto, ya no está activo. Anterior:"
    printf '   %s\n' "$PREVIOUS_VALUE"
fi

# ─── 3. Avisos sobre la autenticación ───────────────────────────────────────────

if [ -n "${ANTHROPIC_API_KEY:-}" ]; then
    warn "ANTHROPIC_API_KEY está definida en el entorno actual."
    NEEDS_UNSET=1
fi
for rc in "$HOME/.zshrc" "$HOME/.zprofile"; do
    if [ -f "$rc" ] && grep -q "ANTHROPIC_API_KEY" "$rc"; then
        warn "ANTHROPIC_API_KEY aparece en $rc."
        NEEDS_UNSET=1
    fi
done
if [ "${NEEDS_UNSET:-0}" = "1" ]; then
    warn "Si Claude Code usa esa clave, consume la API en lugar de tu plan Pro:"
    warn "no llegarán rate_limits y la tarjeta no tendrá datos. Quítala de tu shell"
    warn "o inicia Claude Code sin ella. Este script no modifica tus archivos de shell."
fi

# ─── 4. CLI de Claude ───────────────────────────────────────────────────────────

if ! command -v claude >/dev/null 2>&1; then
    warn "El CLI 'claude' no está instalado. Instálalo con:"
    printf '   npm install -g @anthropic-ai/claude-code\n'
    printf '   (luego ejecuta: claude, e inicia sesión con tu cuenta Pro/Max)\n'
fi

# ─── 5. Datos de prueba ─────────────────────────────────────────────────────────
# Se pasa un JSON falso por stdin a statusline.js: escribe el archivo real que
# lee ForgeOS. Reinicio en 3 h, expresado en segundos como lo envía Claude Code.

FAKE_INPUT="$(node -e '
const resetsAt = Math.floor(Date.now() / 1000) + 3 * 3600
console.log(JSON.stringify({
    model: { display_name: "Prueba" },
    rate_limits: {
        five_hour: { used_percentage: 42, resets_at: resetsAt },
    },
}))
')"

printf '%s' "$FAKE_INPUT" | node "$STATUSLINE" > /dev/null
ACTION_LOG+=("Datos de prueba escritos en $USAGE_FILE (42 %, reinicio en 3 h)")

# ─── 6. Resumen ─────────────────────────────────────────────────────────────────

echo
log "════════════════════════════════════════════════════════════"
log " Resumen"
log "════════════════════════════════════════════════════════════"
for line in "${ACTION_LOG[@]}"; do
    log " • $line"
done
log
log " Paso manual pendiente:"
log "   Reinicia Claude Code (cierra la sesión y abre una nueva) para que"
log "   cargue la status line. Los datos reales llegarán tras tu próxima respuesta."
log "════════════════════════════════════════════════════════════"
