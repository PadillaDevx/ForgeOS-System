/**
 * @file useAutoUpdater.ts
 *
 * Hook que escucha eventos del auto-updater y dispara un prompt SweetAlert
 * cuando la actualización está descargada y lista para instalar.
 *
 * Diseñado para no molestar: solo notifica eventos "available" y "downloaded";
 * todo lo demás se loguea silenciosamente.
 */

import { useEffect } from 'react'
import Swal from 'sweetalert2'

interface UpdaterEventPayload {
    status: 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error'
    version?: string
    percent?: number
    message?: string
}

interface UpdaterAPI {
    onUpdaterEvent?: (callback: (event: unknown) => void) => () => void
    updaterQuitAndInstall?: () => Promise<unknown>
}

/**
 * Conecta los eventos del updater del proceso main con la UI.
 * Llamar una sola vez al montar la app (en App.tsx).
 */
export function useAutoUpdater(): void {
    useEffect(() => {
        const api = (window as unknown as { electronAPI?: UpdaterAPI }).electronAPI
        if (!api?.onUpdaterEvent) return

        const unsubscribe = api.onUpdaterEvent(async (raw) => {
            const event = raw as UpdaterEventPayload

            if (event.status === 'available') {
                void Swal.fire({
                    toast: true,
                    position: 'bottom-end',
                    icon: 'info',
                    title: `Actualización disponible (v${event.version})`,
                    text: 'Descargando en segundo plano…',
                    showConfirmButton: false,
                    timer: 4000,
                    timerProgressBar: true,
                })
                return
            }

            if (event.status === 'downloaded') {
                const result = await Swal.fire({
                    icon: 'success',
                    title: `Forge OS v${event.version} lista`,
                    text: 'La actualización se instalará al reiniciar. ¿Reiniciar ahora?',
                    showCancelButton: true,
                    confirmButtonText: 'Reiniciar ahora',
                    cancelButtonText: 'Más tarde',
                })
                if (result.isConfirmed) {
                    void api.updaterQuitAndInstall?.()
                }
                return
            }

            if (event.status === 'error') {
                console.warn('[Updater] error:', event.message)
            }
        })

        return unsubscribe
    }, [])
}
