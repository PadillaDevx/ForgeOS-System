/**
 * NotesTab.tsx
 *
 * Pestaña de notas del proyecto: crear, editar y eliminar notas técnicas
 * (bugs, ideas, recordatorios, etc.). Diseño rápido y ligero para capturar
 * ideas durante el desarrollo.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Plus, Pencil, Trash2, X, Check, FileText, StickyNote } from 'lucide-react'
import * as projectsService from '../../../services/projects.service'
import type { ProjectNote } from '../../../types/project.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

// ─── Note card ────────────────────────────────────────────────────────────────

interface NoteCardProps {
    note: ProjectNote
    onEdit: (note: ProjectNote) => void
    onDelete: (id: string) => void
}

function NoteCard({ note, onEdit, onDelete }: NoteCardProps): React.JSX.Element {
    const [confirmDelete, setConfirmDelete] = useState(false)

    return (
        <div className="group relative flex flex-col gap-2 rounded-xl border border-white/[0.06] bg-zinc-800/40 p-4 transition-colors hover:bg-zinc-800/70">
            {/* Title row */}
            <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold leading-snug text-zinc-100">
                    {note.title || <span className="italic text-zinc-500">Sin título</span>}
                </p>
                <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                        onClick={() => onEdit(note)}
                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200"
                        aria-label="Editar nota"
                    >
                        <Pencil size={11} />
                    </button>
                    {confirmDelete ? (
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => onDelete(note.id)}
                                className="flex h-6 w-6 items-center justify-center rounded bg-red-500/20 text-red-400 hover:bg-red-500/40"
                                aria-label="Confirmar eliminación"
                            >
                                <Check size={11} />
                            </button>
                            <button
                                onClick={() => setConfirmDelete(false)}
                                className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200"
                                aria-label="Cancelar"
                            >
                                <X size={11} />
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setConfirmDelete(true)}
                            className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-red-500/20 hover:text-red-400"
                            aria-label="Eliminar nota"
                        >
                            <Trash2 size={11} />
                        </button>
                    )}
                </div>
            </div>

            {/* Content preview */}
            {note.content && (
                <p className="line-clamp-3 whitespace-pre-wrap text-[12px] leading-relaxed text-zinc-400">
                    {note.content}
                </p>
            )}

            {/* Footer date */}
            <p className="mt-auto pt-1 text-[10px] text-zinc-600">
                {note.updated_at !== note.created_at
                    ? `Editado ${formatDate(note.updated_at)}`
                    : formatDate(note.created_at)}
            </p>
        </div>
    )
}

// ─── Note form (create / edit) ────────────────────────────────────────────────

interface NoteFormProps {
    initial?: ProjectNote
    onSave: (title: string, content: string) => Promise<void>
    onCancel: () => void
}

function NoteForm({ initial, onSave, onCancel }: NoteFormProps): React.JSX.Element {
    const [title, setTitle] = useState(initial?.title ?? '')
    const [content, setContent] = useState(initial?.content ?? '')
    const [saving, setSaving] = useState(false)
    const titleRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        titleRef.current?.focus()
    }, [])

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
            className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-zinc-800/60 p-4"
        >
            <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título de la nota…"
                maxLength={200}
                className="w-full rounded-lg border border-white/[0.07] bg-zinc-900/70 px-3 py-2 text-[13px] font-medium text-zinc-100 placeholder:text-zinc-600 focus:border-[#4f6b3e]/60 focus:outline-none focus:ring-1 focus:ring-[#4f6b3e]/40"
            />
            <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Escribe los detalles aquí…"
                rows={5}
                className="w-full resize-none rounded-lg border border-white/[0.07] bg-zinc-900/70 px-3 py-2 text-[12px] leading-relaxed text-zinc-300 placeholder:text-zinc-600 focus:border-[#4f6b3e]/60 focus:outline-none focus:ring-1 focus:ring-[#4f6b3e]/40 font-mono"
            />
            <div className="flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-lg px-3 py-1.5 text-[12px] text-zinc-400 hover:bg-zinc-700/60 hover:text-zinc-200 transition-colors"
                >
                    Cancelar
                </button>
                <button
                    type="submit"
                    disabled={saving || (!title.trim() && !content.trim())}
                    className="flex items-center gap-1.5 rounded-lg bg-[#4f6b3e]/80 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#4f6b3e] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {saving ? (
                        <div className="h-3 w-3 animate-spin rounded-full border border-white/40 border-t-white" />
                    ) : (
                        <Check size={12} />
                    )}
                    {initial ? 'Guardar cambios' : 'Crear nota'}
                </button>
            </div>
        </form>
    )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface NotesTabProps {
    projectId: string
}

export function NotesTab({ projectId }: NotesTabProps): React.JSX.Element {
    const [notes, setNotes] = useState<ProjectNote[]>([])
    const [loading, setLoading] = useState(true)
    const [creating, setCreating] = useState(false)
    const [editingNote, setEditingNote] = useState<ProjectNote | null>(null)

    const loadNotes = useCallback(async () => {
        const res = await projectsService.projectNotesList(projectId)
        if (res.success && res.data) setNotes(res.data)
    }, [projectId])

    useEffect(() => {
        setLoading(true)
        void loadNotes().finally(() => setLoading(false))
    }, [loadNotes])

    const handleCreate = async (title: string, content: string): Promise<void> => {
        const res = await projectsService.projectNotesCreate(projectId, { title, content })
        if (res.success && res.data) {
            setNotes((prev) => [res.data!, ...prev])
            setCreating(false)
        }
    }

    const handleUpdate = async (title: string, content: string): Promise<void> => {
        if (!editingNote) return
        const res = await projectsService.projectNotesUpdate(editingNote.id, { title, content })
        if (res.success && res.data) {
            setNotes((prev) => prev.map((n) => (n.id === res.data!.id ? res.data! : n)))
            setEditingNote(null)
        }
    }

    const handleDelete = async (id: string): Promise<void> => {
        await projectsService.projectNotesDelete(id)
        setNotes((prev) => prev.filter((n) => n.id !== id))
    }

    // ── Loading ──────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-700 border-t-amber-400" />
            </div>
        )
    }

    // ── Render ───────────────────────────────────────────────────────────────

    return (
        <div className="mx-auto max-w-3xl px-6 py-6">
            {/* Header */}
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <StickyNote size={14} className="text-amber-400" />
                    <h2 className="text-[13px] font-semibold text-zinc-200">
                        Notas del proyecto
                    </h2>
                    {notes.length > 0 && (
                        <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                            {notes.length}
                        </span>
                    )}
                </div>
                {!creating && !editingNote && (
                    <button
                        onClick={() => setCreating(true)}
                        className="flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-zinc-800/60 px-3 py-1.5 text-[12px] font-medium text-zinc-300 transition-colors hover:bg-zinc-700/60 hover:text-zinc-100"
                    >
                        <Plus size={12} />
                        Nueva nota
                    </button>
                )}
            </div>

            {/* Create form */}
            {creating && (
                <div className="mb-4">
                    <NoteForm
                        onSave={handleCreate}
                        onCancel={() => setCreating(false)}
                    />
                </div>
            )}

            {/* Empty state */}
            {notes.length === 0 && !creating && (
                <div className="flex flex-col items-center gap-3 py-16">
                    <FileText size={24} className="text-zinc-700" />
                    <p className="text-[13px] text-zinc-500">Sin notas aún</p>
                    <p className="max-w-xs text-center text-[11px] text-zinc-600">
                        Registra bugs, ideas, fixes o recordatorios para este proyecto.
                    </p>
                    <button
                        onClick={() => setCreating(true)}
                        className="mt-2 flex items-center gap-1.5 rounded-lg bg-[#4f6b3e]/70 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#4f6b3e]"
                    >
                        <Plus size={12} />
                        Crear primera nota
                    </button>
                </div>
            )}

            {/* Notes grid */}
            {notes.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {notes.map((note) =>
                        editingNote?.id === note.id ? (
                            <div key={note.id} className="sm:col-span-2">
                                <NoteForm
                                    initial={note}
                                    onSave={handleUpdate}
                                    onCancel={() => setEditingNote(null)}
                                />
                            </div>
                        ) : (
                            <NoteCard
                                key={note.id}
                                note={note}
                                onEdit={setEditingNote}
                                onDelete={(id) => void handleDelete(id)}
                            />
                        )
                    )}
                </div>
            )}
        </div>
    )
}
