/**
 * electron-builder configuration
 * Packaging and distribution settings for DevTrack desktop app.
 */
module.exports = {
    appId: 'com.devtrack.app',
    productName: 'DevTrack',
    asar: true,
    directories: {
        output: 'dist',
    },
    files: [
        'dist/main/**',
        'dist/preload/**',
        'dist/renderer/**',
    ],
    mac: {
        target: 'dmg',
        category: 'public.app-category.developer-tools',
    },
    win: {
        target: 'nsis',
    },
}
