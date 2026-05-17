/**
 * RepoSelector.tsx
 *
 * Combobox that fetches the authenticated user's GitHub repos and lets them
 * pick one from a searchable dropdown. Falls back to a plain text input when
 * GitHub is not connected or repos cannot be loaded.
 */

import React, { useEffect, useRef, useState } from 'react'
import { GitBranchIcon, ChevronDownIcon, XIcon, SearchIcon, LockIcon, UnlockIcon } from 'lucide-react'
import { Spinner } from './Spinner'
import * as githubService from '../../services/github.service'
import type { GitHubRepo } from '../../types/github.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface RepoSelectorProps {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    disabled?: boolean
    id?: string
}

// ─── Component ────────────────────────────────────────────────────────────────

export function RepoSelector({
    value,
    onChange,
    placeholder = 'owner/repo-name',
    disabled = false,
    id,
}: RepoSelectorProps): React.JSX.Element {
    const [repos, setRepos] = useState<GitHubRepo[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')
    const containerRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)

    // Load repos once when the dropdown opens for the first time
    const fetchRepos = async (): Promise<void> => {
        if (repos.length > 0) return // already loaded
        setLoading(true)
        setError(null)
        try {
            const result = await githubService.getRepos()
            if (result.success && result.data) {
                setRepos(result.data)
            } else {
                setError(result.error ?? 'Could not load repositories')
            }
        } catch {
            setError('Could not load repositories')
        } finally {
            setLoading(false)
        }
    }

    const handleOpen = (): void => {
        if (disabled) return
        setOpen(true)
        void fetchRepos()
    }

    // Focus search input when dropdown opens
    useEffect(() => {
        if (open) {
            setTimeout(() => searchRef.current?.focus(), 50)
        } else {
            setSearch('')
        }
    }, [open])

    // Close on outside click
    useEffect(() => {
        const handler = (e: MouseEvent): void => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        if (open) document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [open])

    const filtered = repos.filter((r) =>
        r.full_name.toLowerCase().includes(search.toLowerCase())
    )

    const handleSelect = (fullName: string): void => {
        onChange(fullName)
        setOpen(false)
    }

    const handleClear = (e: React.MouseEvent): void => {
        e.stopPropagation()
        onChange('')
    }

    const handleManualInput = (e: React.ChangeEvent<HTMLInputElement>): void => {
        onChange(e.target.value)
    }

    return (
        <div ref={containerRef} className="relative">
            {/* Trigger row */}
            <div
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={id ? `${id}-listbox` : undefined}
                className={[
                    'flex items-center gap-2 w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2',
                    'text-code-sm font-code-sm text-on-surface cursor-pointer',
                    'focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
                    disabled ? 'opacity-50 cursor-not-allowed' : '',
                ].join(' ')}
                onClick={handleOpen}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleOpen()
                }}
                tabIndex={disabled ? -1 : 0}
            >
                <GitBranchIcon size={14} className="shrink-0 text-on-surface-variant" />
                {/* Display selected value or allow typing */}
                <input
                    id={id}
                    type="text"
                    value={value}
                    onChange={handleManualInput}
                    onClick={(e) => e.stopPropagation()}
                    placeholder={placeholder}
                    disabled={disabled}
                    className="min-w-0 flex-1 bg-transparent text-code-sm font-code-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
                <div className="flex shrink-0 items-center gap-1">
                    {value && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="rounded p-0.5 text-on-surface-variant hover:text-on-surface"
                            aria-label="Clear repository"
                        >
                            <XIcon size={12} />
                        </button>
                    )}
                    <ChevronDownIcon
                        size={14}
                        className={`text-on-surface-variant transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                </div>
            </div>

            {/* Dropdown */}
            {open && (
                <div
                    id={id ? `${id}-listbox` : undefined}
                    role="listbox"
                    className="absolute z-50 mt-1 w-full rounded-lg border border-outline-variant/20 bg-surface-container shadow-lg"
                >
                    {/* Search */}
                    <div className="flex items-center gap-2 border-b border-outline-variant/10 px-3 py-2">
                        <SearchIcon size={13} className="shrink-0 text-on-surface-variant" />
                        <input
                            ref={searchRef}
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar repositorio..."
                            className="min-w-0 flex-1 bg-transparent text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                        />
                    </div>

                    {/* Content */}
                    <div className="max-h-52 overflow-y-auto py-1">
                        {loading && (
                            <div className="flex items-center justify-center py-4">
                                <Spinner size="sm" />
                            </div>
                        )}

                        {!loading && error && (
                            <p className="px-3 py-2 text-body-sm text-on-surface-variant">
                                {error}
                            </p>
                        )}

                        {!loading && !error && filtered.length === 0 && repos.length > 0 && (
                            <p className="px-3 py-2 text-body-sm text-on-surface-variant">
                                Sin resultados
                            </p>
                        )}

                        {!loading && !error && filtered.map((repo) => (
                            <button
                                key={repo.id}
                                type="button"
                                role="option"
                                aria-selected={repo.full_name === value}
                                onClick={() => handleSelect(repo.full_name)}
                                className={[
                                    'flex w-full items-center gap-2 px-3 py-2 text-left transition-colors',
                                    'hover:bg-surface-container-high',
                                    repo.full_name === value ? 'text-primary' : 'text-on-surface',
                                ].join(' ')}
                            >
                                {repo.private ? (
                                    <LockIcon size={12} className="shrink-0 text-on-surface-variant" />
                                ) : (
                                    <UnlockIcon size={12} className="shrink-0 text-on-surface-variant" />
                                )}
                                <span className="min-w-0 flex-1 truncate text-code-sm font-code-sm">
                                    {repo.full_name}
                                </span>
                                {repo.language && (
                                    <span className="shrink-0 text-body-xs text-on-surface-variant">
                                        {repo.language}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
