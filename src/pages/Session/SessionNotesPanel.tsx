/**
 * SessionNotesPanel.tsx
 *
 * Panel compacto de notas del proyecto disponible durante una sesión activa.
 * Muestra las notas del proyecto vinculado y permite crear nuevas al instante.
 * Si la sesión no tiene proyecto asociado, el componente no renderiza nada.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { Plus, StickyNote, X, Check, ChevronDown, ChevronUp } from 'lucide-react'
import * as projectsService from '../../services/projects.service'
import type { ProjectNote } from '../../types/project.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateShort(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

// ─── Quick note form ──────────────────────────────────────────────────────────

interface QuickNoteFormProps {
    onSave: (title: string, content: string) => Promise<void>
    onCancel: () => void
}

function QuickNoteForm({ onSave, onCancel }: QuickNoteFormProps): React.JSX.Element {
    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [saving, setSaving] = useState(false)

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault()
        if (!title.trim() && !content.trim()) return
        setSaving(true)
        try {
            await onSave(title, content)
        } finally {
            setSaving(false)
        }
    }

    return (
        <form
            onSubmit={(e) => void handleSubmit(e)}
            className="flex flex-col gap-2 rounded-lg border border-white/[0.07] bg-zinc-900/60 p-3"
        >
            <input
                autoFocus
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título…"
                maxLength={200}
                className="w-full rounded bg-transparent text-[12px] font-medium text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
            />
            <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Detalles opcionales…"
                rows={3}
                className="w-full resize-none rounded bg-transparent text-[11px] leading-relaxed text-zinc-400 placeholder:text-zinc-600 focus:outline-none font-mono"
            />
            <div className="flex justify-end gap-1.5">
                <button
                    type="button"
                    onClick={onCancel}
                    className="flex h-6 w-6 items-center justify-center rounded text-zinc-600 hover:bg-zinc-700 hover:text-zinc-300"
                >
                    <X size={11} />
                </button>
                <button
                    type="submit"
                    disabled={saving || (!title.trim() && !content.trim())}
                    className="flex h-6 w-6 items-center justify-center rounded bg-[#4f6b3e]/70 text-white transition-colors hover:bg-[#4f6b3e] disabled:opacity-40"
                >
                    {saving ? (
                        <div className="h-2.5 w-2.5 animate-spin rounded-full border border-white/40 border-t-white" />
                    ) : (
                        <Check size={11} />
                    )}
                </button>
            </div>
        </form>
    )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface SessionNotesPanelProps {
    projectId: string | null | undefined
}

export function SessionNotesPanel({ projectId }: SessionNotesPanelProps): React.JSX.Element {
    const [notes, setNotes] = useState<ProjectNote[]>([])
    const [loading, setLoading] = useState(false)
    const [adding, setAdding] = useState(false)
    const [collapsed, setCollapsed] = useState(false)
    const [expandedId, setExpandedId] = useState<string | null>(null)

    const loadNotes = useCallback(async () => {
        if (!projectId) return
        setLoading(true)
        const res = await projectsService.projectNotesList(projectId)
        if (res.success && res.data) setNotes(res.data)
        setLoading(false)
    }, [projectId])

    useEffect(() => {
        void loadNotes()
    }, [loadNotes])

    if (!projectId) {
        return (
            <div className="tonal-surface rounded-xl px-4 py-3 flex items-center gap-2">
                <StickyNote size={13} className="text-zinc-600 shrink-0" />
                <p className="text-[11px] text-zinc-600">
                    Vincula esta sesión con un proyecto para ver y crear notas aquí.
                </p>
            </div>
        )
    }

    const handleCreate = async (title: string, content: string): Promise<void> => {
        const res = await projectsService.projectNotesCreate(projectId, { title, content })
        if (res.success && res.data) {
            setNotes((prev) => [res.data!, ...prev])
            setAdding(false)
        }
    }

    const handleDelete = async (id: string): Promise<void> => {
        await projectsService.projectNotesDelete(id)
        setNotes((prev) => prev.filter((n) => n.id !== id))
        if (expandedId === id) setExpandedId(null)
    }

    return (
        <div className="tonal-surface rounded-xl overflow-hidden">
            {/* Header */}
            <div
                className="flex cursor-pointer items-center justify-between px-4 py-3"
                onClick={() => setCollapsed((c) => !c)}
            >
                <div className="flex items-center gap-2">
                    <StickyNote size={13} className="text-amber-400" />
                    <h2 className="text-label-caps font-label-caps text-on-surface-variant">
                        NOTAS DEL PROYECTO
                    </h2>
                    {notes.length > 0 && (
                        <span className="rounded-full bg-zinc-700/60 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-400">
                            {notes.length}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1">
                    {!collapsed && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                setAdding((a) => !a)
                            }}
                            className="flex h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200"
                            aria-label="Añadir nota"
                        >
                            <Plus size={11} />
                        </button>
                    )}
                    {collapsed ? <ChevronDown size={12} className="text-zinc-600" /> : <ChevronUp size={12} className="text-zinc-600" />}
                </div>
            </div>

            {/* Body */}
            {!collapsed && (
                <div className="px-4 pb-4 space-y-2">
                    {/* Quick add form */}
                    {adding && (
                        <QuickNoteForm
                            onSave={handleCreate}
                            onCancel={() => setAdding(false)}
                        />
                    )}

                    {/* Loading */}
                    {loading && (
                        <div className="flex justify-center py-4">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-amber-400" />
                        </div>
                    )}

                    {/* Empty */}
                    {!loading && notes.length === 0 && !adding && (
                        <button
                            onClick={() => setAdding(true)}
                            className="w-full rounded-lg border border-dashed border-white/[0.08] py-4 text-[11px] text-zinc-600 transition-colors hover:border-white/[0.14] hover:text-zinc-500"
                        >
                            Sin notas — haz clic para añadir
                        </button>
                    )}

                    {/* Notes list */}
                    {!loading && notes.map((note) => {
                        const isExpanded = expandedId === note.id
                        return (
                            <div
                                key={note.id}
                                className="group relative rounded-lg border border-white/[0.05] bg-zinc-800/30 px-3 py-2 transition-colors hover:bg-zinc-800/60"
                            >
                                {/* Note title row */}
                                <button
                                    className="flex w-full items-start justify-between gap-2 text-left"
                                    onClick={() => setExpandedId(isExpanded ? null : note.id)}
                                >
                                    <span className="flex-1 text-[12px] font-medium leading-snug text-zinc-200">
                                        {note.title || <span className="italic text-zinc-600">Sin título</span>}
                                    </span>
                                    <span className="shrink-0 text-[10px] text-zinc-600">
                                        {formatDateShort(note.updated_at)}
                                    </span>
                                </button>

                                {/* Expanded content */}
                                {isExpanded && note.content && (
                                    <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-400 font-mono">
                                        {note.content}
                                    </p>
                                )}

                                {/* Delete button (appears on hover) */}
                                <button
                                    onClick={() => void handleDelete(note.id)}
                                    className="absolute right-1 top-1 hidden h-5 w-5 items-center justify-center rounded text-zinc-700 hover:bg-red-500/20 hover:text-red-400 group-hover:flex"
                                    aria-label="Eliminar nota"
                                >
                                    <X size={10} />
                                </button>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
