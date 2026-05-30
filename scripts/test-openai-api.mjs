#!/usr/bin/env node
/**
 * test-openai-api.mjs
 *
 * Script de diagnóstico: llama a los endpoints reales de OpenAI Usage API
 * y muestra el status code, URL, headers y body completo sin resumir.
 *
 * Uso:
 *   OPENAI_API_KEY=sk-proj-... node scripts/test-openai-api.mjs
 */

const API_KEY = process.env.OPENAI_API_KEY

if (!API_KEY) {
    console.error('❌ Falta variable de entorno OPENAI_API_KEY')
    console.error('   Uso: OPENAI_API_KEY=sk-proj-... node scripts/test-openai-api.mjs')
    process.exit(1)
}

const now = Math.floor(Date.now() / 1000)
const startOfMonth = Math.floor(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() / 1000,
)

const ENDPOINTS = [
    {
        label: '📊 Usage Completions',
        url: `https://api.openai.com/v1/organization/usage/completions?start_time=${startOfMonth}&end_time=${now}&page_size=100`,
    },
    {
        label: '💰 Organization Costs',
        url: `https://api.openai.com/v1/organization/costs?start_time=${startOfMonth}&end_time=${now}`,
    },
]

const HEADERS = {
    Authorization: `Bearer ${API_KEY}`,
    'Content-Type': 'application/json',
}

async function callEndpoint({ label, url }) {
    console.log('\n' + '═'.repeat(70))
    console.log(`${label}`)
    console.log('═'.repeat(70))
    console.log(`URL:     ${url}`)
    console.log(`Headers: Authorization: Bearer ${API_KEY.slice(0, 10)}...${API_KEY.slice(-4)}`)
    console.log(`         Content-Type: application/json`)
    console.log('─'.repeat(70))

    let res
    try {
        res = await fetch(url, { method: 'GET', headers: HEADERS })
    } catch (err) {
        console.error(`❌ Error de red: ${err.message}`)
        return
    }

    console.log(`Status:  ${res.status} ${res.statusText}`)

    // Response headers relevantes
    const relevantHeaders = ['content-type', 'x-request-id', 'openai-organization', 'openai-processing-ms', 'x-ratelimit-limit-requests', 'x-ratelimit-remaining-requests']
    console.log('\nResponse headers:')
    for (const h of relevantHeaders) {
        const v = res.headers.get(h)
        if (v) console.log(`  ${h}: ${v}`)
    }

    const rawText = await res.text()
    console.log('\nResponse body (completo):')

    let parsed
    try {
        parsed = JSON.parse(rawText)
        console.log(JSON.stringify(parsed, null, 2))
    } catch {
        console.log(rawText)
    }
}

console.log(`Timestamp actual:     ${now}  (${new Date(now * 1000).toISOString()})`)
console.log(`Inicio del mes:       ${startOfMonth}  (${new Date(startOfMonth * 1000).toISOString()})`)

for (const endpoint of ENDPOINTS) {
    await callEndpoint(endpoint)
}

console.log('\n' + '═'.repeat(70))
console.log('✅ Diagnóstico completo')
