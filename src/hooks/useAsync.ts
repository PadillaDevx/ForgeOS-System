/**
 * useAsync.ts
 *
 * Hook para encapsular el patrón loading/error/data en cargas asíncronas.
 * Ejecuta `fn` al montar y cuando cambian las dependencias; expone `reload`
 * para refetch manual y `setData` para actualizaciones optimistas locales.
 */

import { useCallback, useEffect, useState } from 'react'

export interface UseAsyncResult<T> {
    data: T | null
    isLoading: boolean
    error: string | null
    reload: () => Promise<void>
    setData: React.Dispatch<React.SetStateAction<T | null>>
}

export function useAsync<T>(
    fn: () => Promise<T>,
    deps: React.DependencyList = [],
): UseAsyncResult<T> {
    const [data, setData] = useState<T | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const reload = useCallback(async (): Promise<void> => {
        setIsLoading(true)
        setError(null)
        try {
            const result = await fn()
            setData(result)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unexpected error')
            setData(null)
        } finally {
            setIsLoading(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)

    useEffect(() => {
        void reload()
    }, [reload])

    return { data, isLoading, error, reload, setData }
}
