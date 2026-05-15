/**
 * @file vitest.config.ts
 * @description Vitest configuration for unit and integration tests.
 */

import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            include: ['electron/db/**', 'electron/ipc/**', 'src/hooks/**', 'src/services/**'],
        },
    },
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
            '@electron': resolve(__dirname, 'electron'),
        },
    },
})
