import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import fs from 'fs'
import dotenv from 'dotenv'

// Load .env so build-time defines have access to VITE_GITHUB_CLIENT_ID
dotenv.config()

/**
 * Vite plugin to copy SQL migration files into the main process output directory.
 * Required so the packaged app can locate migrations at runtime via __dirname.
 */
function copyMigrationsPlugin() {
    return {
        name: 'copy-migrations',
        closeBundle() {
            const src = resolve(__dirname, 'electron', 'db', 'migrations')
            const dest = resolve(__dirname, 'out', 'main', 'migrations')
            if (fs.existsSync(src)) {
                fs.mkdirSync(dest, { recursive: true })
                for (const file of fs.readdirSync(src)) {
                    if (file.endsWith('.sql')) {
                        fs.copyFileSync(resolve(src, file), resolve(dest, file))
                    }
                }
            }
        },
    }
}

export default defineConfig({
    main: {
        plugins: [
            externalizeDepsPlugin({ exclude: ['@octokit/rest', '@octokit/core', '@octokit/plugin-paginate-rest', '@octokit/plugin-rest-endpoint-methods'] }),
            copyMigrationsPlugin(),
        ],
        define: {
            // Bake the GitHub OAuth App Client ID into the binary at build time.
            // End users do not need to configure anything — the value comes from .env
            // during development and is hardcoded in production builds.
            'process.env.VITE_GITHUB_CLIENT_ID': JSON.stringify(
                process.env['VITE_GITHUB_CLIENT_ID'] ?? ''
            ),
        },
        build: {
            rollupOptions: {
                input: {
                    index: resolve(__dirname, 'electron/main.ts'),
                },
            },
        },
    },
    preload: {
        plugins: [externalizeDepsPlugin()],
        build: {
            rollupOptions: {
                input: {
                    index: resolve(__dirname, 'electron/preload.ts'),
                },
            },
        },
    },
    renderer: {
        root: '.',
        build: {
            rollupOptions: {
                input: {
                    index: resolve(__dirname, 'index.html'),
                },
            },
        },
        plugins: [react()],
        resolve: {
            alias: {
                '@': resolve(__dirname, 'src'),
                '@electron': resolve(__dirname, 'electron'),
            },
        },
    },
})
