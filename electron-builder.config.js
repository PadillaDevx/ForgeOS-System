/**
 * electron-builder configuration
 * Packaging and distribution settings for ForgeOS desktop app.
 *
 * Multi-platform targets:
 *   - macOS: dmg + zip (zip es requerido por electron-updater para auto-update)
 *   - Windows: nsis installer (genera latest.yml para auto-update)
 *   - Linux: AppImage + deb (AppImage soporta auto-update)
 */
module.exports = {
    appId: 'com.forgeos.app',
    productName: 'Forge OS',
    asar: true,
    npmRebuild: false,
    directories: {
        output: 'dist',
    },
    files: [
        'out/main/**',
        'out/preload/**',
        'out/renderer/**',
    ],
    // Publish a DOS repos durante la transición:
    //  - forgeos-releases: canal público nuevo (definitivo para auto-update)
    //  - ForgeOS-System:   canal histórico, necesario para que las instalaciones
    //                      previas a v2.2.1 detecten el "salto" y se actualicen.
    // Después de confirmar que todos los clientes saltaron, dejar solo forgeos-releases.
    publish: [
        {
            provider: 'github',
            owner: 'PadillaDevx',
            repo: 'forgeos-releases',
            releaseType: 'release',
        },
        {
            provider: 'github',
            owner: 'PadillaDevx',
            repo: 'ForgeOS-System',
            releaseType: 'release',
        },
    ],
    mac: {
        target: [
            { target: 'dmg', arch: ['arm64', 'x64'] },
            { target: 'zip', arch: ['arm64', 'x64'] },
        ],
        category: 'public.app-category.developer-tools',
        // icon auto-detectado desde ./build/icon.icns (default electron-builder)
        // Firma ad-hoc local (sin Apple Developer ID); funciona para uso personal/conocidos
        identity: null,
    },
    win: {
        target: [
            { target: 'nsis', arch: ['x64'] },
        ],
        // icon auto-detectado desde ./build/icon.png
    },
    nsis: {
        oneClick: false,
        allowToChangeInstallationDirectory: true,
        perMachine: false,
        deleteAppDataOnUninstall: false,
    },
    linux: {
        target: [
            { target: 'AppImage', arch: ['x64'] },
            { target: 'deb', arch: ['x64'] },
        ],
        // icon auto-detectado desde ./build/icon.png
        category: 'Development',
    },
}
