# Status line de Claude → ForgeOS

Muestra en la status line de Claude Code el % de la sesión de 5 horas y su hora de reinicio,
y deja esos datos en `~/.claude/forgeos-usage.json` para que ForgeOS los muestre en el
AI Command Center.

Solo aplica a suscripciones **Claude Pro / Max**. Claude Code envía `rate_limits` únicamente en esos planes.

No lee credenciales de Claude Code ni llama a ningún endpoint: solo transforma el JSON que
Claude Code ya envía por stdin.

## Instalación rápida (macOS)

```bash
bash scripts/claude-statusline/setup.sh
```

El script hace un backup de `~/.claude/settings.json`, fusiona `statusLine` conservando el resto de
claves, escribe datos de prueba (42 %, reinicio en 3 h) para que la tarjeta se llene de inmediato,
y avisa si falta el CLI `claude` o si hay una `ANTHROPIC_API_KEY` que haría que Claude Code use la API
en lugar de tu plan. Es seguro volver a ejecutarlo.

## Instalación manual

1. Anota la ruta absoluta de `statusline.js` en tu equipo, es decir, la carpeta del repo
   seguida de `scripts/claude-statusline/statusline.js`.

2. Edita `~/.claude/settings.json` y añade (o reemplaza) la clave `statusLine`.
   Si la ruta tiene espacios, va entre comillas escapadas dentro del comando:

   ```json
   {
     "statusLine": {
       "type": "command",
       "command": "node \"<ruta-del-repo>/scripts/claude-statusline/statusline.js\""
     }
   }
   ```

3. Abre Claude Code y envía un mensaje. Tras la respuesta debe aparecer `~/.claude/forgeos-usage.json`
   y la status line mostrará `Sesión NN% · reinicia HH:MM`.

## Qué escribe

```json
{
  "five_hour": { "used_percentage": 23.5, "resets_at": 1738425600 },
  "seven_day": { "used_percentage": 41.2, "resets_at": 1738857600 },
  "updated_at": 1738420000000
}
```

- La escritura es atómica (archivo `.tmp` + `rename`), así ForgeOS nunca lee un archivo a medias.
- `seven_day` es opcional.
- Si el JSON de entrada está vacío o es inválido, el script imprime una línea segura y no escribe nada.

## Pruebas

Para probar sin tocar tu `~/.claude`, define `FORGEOS_USAGE_FILE` con otra ruta:

```bash
echo '{"rate_limits":{"five_hour":{"used_percentage":12,"resets_at":1738425600}}}' \
  | FORGEOS_USAGE_FILE=/tmp/usage-test.json node statusline.js
```
