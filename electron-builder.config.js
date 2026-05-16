/**
 * electron-builder configuration
 * Packaging and distribution settings for ForgeOS desktop app.
 */
module.exports = {
    appId: 'com.forgeos.app',
    productName: 'ForgeOS',
    asar: true,
    icon: 'icon/icon.png',
    npmRebuild: false,
    directories: {
        output: 'dist',
    },
    files: [
        'out/main/**',
        'out/preload/**',
        'out/renderer/**',
    ],
    publish: {
        provider: 'github',
        owner: 'PadillaDevx',
        repo: 'ForgeOS-System',
    },
    mac: {
        target: [{ target: 'dmg', arch: ['arm64'] }],
        category: 'public.app-category.developer-tools',
        icon: 'icon/icon.png',
    },
    win: {
        target: [{ target: 'nsis', arch: ['x64'] }],
        icon: 'icon/icon.png',
    },
    linux: {
        target: [{ target: 'AppImage', arch: ['x64'] }],
        icon: 'icon/icon.png',
        category: 'Development',
    },
}
