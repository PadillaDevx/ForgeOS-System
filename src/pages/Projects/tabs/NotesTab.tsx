/**
 * NotesTab.tsx
 *
 * Pestaña de notas del proyecto: cada nota es un ítem de workflow con título,
 * descripción libre y checklist de sub-pasos. Las notas pueden moverse entre
 * los estados: pendiente → en proceso → finalizada / cancelada.
 *
 * Pensada para anotar ideas de mejora y procesos sin perder el orden.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Check,
    FileText,
    StickyNote,
    Clock,
    PlayCircle,
    CheckCircle2,
    Ban,
    Circle,
    ListChecks,
} from 'lucide-react'
import * as projectsService from '../../../services/projects.service'
import type { ProjectNote, NoteStatus, NoteChecklistItem } from '../../../types/project.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

interface StatusMeta {
    id: NoteStatus
    label: string
    shortLabel: string
    icon: React.ElementType
    badgeClasses: string
    dotClasses: string
}

const STATUS_META: Record<NoteStatus, StatusMeta> = {
    pending: {
        id: 'pending',
        label: 'Pendiente',
        shortLabel: 'Pendiente',
        icon: Clock,
        badgeClasses: 'border-zinc-700 bg-zinc-800/70 text-zinc-300',
        dotClasses: 'bg-zinc-500',
    },
    in_progress: {
        id: 'in_progress',
        label: 'En proceso',
        shortLabel: 'En proceso',
        icon: PlayCircle,
        badgeClasses: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
        dotClasses: 'bg-amber-400',
    },
    completed: {
        id: 'completed',
        label: 'Finalizada',
        shortLabel: 'Finalizada',
        icon: CheckCircle2,
        badgeClasses: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
        dotClasses: 'bg-emerald-400',
    },
    cancelled: {
        id: 'cancelled',
        label: 'Cancelada',
        shortLabel: 'Cancelada',
        icon: Ban,
        badgeClasses: 'border-red-500/30 bg-red-500/10 text-red-300',
        dotClasses: 'bg-red-400',
    },
}

const STATUS_ORDER: NoteStatus[] = ['pending', 'in_progress', 'completed', 'cancelled']

function isNoteStatus(value: unknown): value is NoteStatus {
    return typeof value === 'string' && (STATUS_ORDER as string[]).includes(value)
}

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({
    status,
    onChange,
    size = 'sm',
}: {
    status: NoteStatus
    onChange?: (next: NoteStatus) => void
    size?: 'sm' | 'md'
}): React.JSX.Element {
    const meta = STATUS_META[status]
    const Icon = meta.icon
    const padding = size === 'md' ? 'px-2.5 py-1 text-[12px]' : 'px-2 py-0.5 text-[10px]'

    if (!onChange) {
        return (
            <span
                className={`inline-flex items-center gap-1.5 rounded-full border font-medium uppercase tracking-wide ${padding} ${meta.badgeClasses}`}
            >
                <Icon size={size === 'md' ? 13 : 11} />
                {meta.shortLabel}
            </span>
        )
    }

    return (
        <div className="group/status relative inline-flex">
            <button
                type="button"
                className={`inline-flex items-center gap-1.5 rounded-full border font-medium uppercase tracking-wide ${padding} ${meta.badgeClasses} hover:brightness-125 transition`}
                aria-label={`Estado: ${meta.label}. Cambiar estado.`}
            >
                <Icon size={size === 'md' ? 13 : 11} />
                {meta.shortLabel}
            </button>
            <select
                value={status}
                onChange={(e) => {
                    const next = e.target.value
                    if (isNoteStatus(next)) onChange(next)
                }}
                className="absolute inset-0 cursor-pointer appearance-none opacity-0"
                aria-label="Cambiar estado de la nota"
            >
                {STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                        {STATUS_META[s].label}
                    </option>
                ))}
            </select>
        </div>
    )
}

// ─── Checklist editor (used inside the form) ────────────────────────────────

interface ChecklistEditorProps {
    items: NoteChecklistItem[]
    onChange: (items: NoteChecklistItem[]) => void
    disabled?: boolean
}

function ChecklistEditor({ items, onChange, disabled }: ChecklistEditorProps): React.JSX.Element {
    const [draft, setDraft] = useState('')

    const handleAdd = (): void => {
        const text = draft.trim()
        if (!text) return
        onChange([...items, { id: crypto.randomUUID(), text, checked: 0 }])
        setDraft('')
    }

    const handleToggle = (id: string): void => {
        onChange(items.map((it) => (it.id === id ? { ...it, checked: (it.checked ? 0 : 1) as 0 | 1 } : it)))
    }

    const handleDelete = (id: string): void => {
        onChange(items.filter((it) => it.id !== id))
    }

    const handleEditText = (id: string, text: string): void => {
        onChange(items.map((it) => (it.id === id ? { ...it, text } : it)))
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                <ListChecks size={12} />
                Checklist de pasos
            </div>
            <div className="flex flex-col gap-1.5">
                {items.length === 0 && (
                    <p className="rounded-lg border border-dashed border-white/[0.07] bg-zinc-900/40 px-3 py-2 text-[11px] text-zinc-600">
                        Aún no hay pasos. Añade el primero abajo.
                    </p>
                )}
                {items.map((item) => (
                    <div key={item.id} className="group flex items-center gap-2 rounded-lg bg-zinc-900/50 px-2 py-1">
                        <button
                            type="button"
                            onClick={() => !disabled && handleToggle(item.id)}
                            disabled={disabled}
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                item.checked
                                    ? 'border-[#4f6b3e] bg-[#4f6b3e] text-white'
                                    : 'border-zinc-600 bg-transparent text-transparent hover:border-[#4f6b3e]'
                            }`}
                            aria-label={item.checked ? 'Marcar pendiente' : 'Marcar completado'}
                        >
                            <Check size={10} />
                        </button>
                        <input
                            type="text"
                            value={item.text}
                            onChange={(e) => handleEditText(item.id, e.target.value)}
                            disabled={disabled}
                            className={`flex-1 border-none bg-transparent text-[12px] outline-none ${
                                item.checked ? 'text-zinc-500 line-through' : 'text-zinc-200'
                            }`}
                        />
                        <button
                            type="button"
                            onClick={() => !disabled && handleDelete(item.id)}
                            disabled={disabled}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-zinc-600 opacity-0 transition-opacity hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100 disabled:hidden"
                            aria-label="Eliminar paso"
                        >
                            <X size={11} />
                        </button>
                    </div>
                ))}
            </div>
            <div className="flex items-center gap-2">
                <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault()
                            handleAdd()
                        }
                    }}
                    placeholder="Añadir paso y pulsar Enter…"
                    disabled={disabled}
                    className="flex-1 rounded-lg border border-white/[0.07] bg-zinc-900/70 px-2.5 py-1.5 text-[12px] text-zinc-200 placeholder:text-zinc-600 focus:border-[#4f6b3e]/60 focus:outline-none focus:ring-1 focus:ring-[#4f6b3e]/40"
                />
                <button
                    type="button"
                    onClick={handleAdd}
                    disabled={disabled || !draft.trim()}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-zinc-800/60 text-zinc-300 transition-colors hover:bg-zinc-700 disabled:opacity-40"
                    aria-label="Añadir paso"
                >
                    <Plus size={12} />
                </button>
            </div>
        </div>
    )
}

// ─── Note card ────────────────────────────────────────────────────────────────

interface NoteCardProps {
    note: ProjectNote
    onEdit: (note: ProjectNote) => void
    onDelete: (id: string) => void
    onUpdate: (note: ProjectNote) => void
}

function NoteCard({ note, onEdit, onDelete, onUpdate }: NoteCardProps): React.JSX.Element {
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [expanded, setExpanded] = useState(false)

    const total = note.checklist.length
    const done = note.checklist.filter((c) => c.checked).length
    const hasChecklist = total > 0
    const hasContent = note.content.trim().length > 0
    const allChecked = hasChecklist && done === total

    const handleStatusChange = (next: NoteStatus): void => {
        void projectsService
            .projectNotesUpdate(note.id, { status: next })
            .then((res) => {
                if (res.success && res.data) onUpdate(res.data)
            })
    }

    const handleToggleCheck = (itemId: string): void => {
        const next: NoteChecklistItem[] = note.checklist.map((it) =>
            it.id === itemId ? { ...it, checked: (it.checked ? 0 : 1) as 0 | 1 } : it
        )
        void projectsService
            .projectNotesUpdate(note.id, { checklist: next })
            .then((res) => {
                if (res.success && res.data) onUpdate(res.data)
            })
    }

    return (
        <div className="group relative flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-zinc-800/40 p-4 transition-colors hover:bg-zinc-800/70">
            {/* Header: title + actions */}
            <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="text-[13px] font-semibold leading-snug text-zinc-100">
                        {note.title || <span className="italic text-zinc-500">Sin título</span>}
                    </p>
                    <StatusBadge status={note.status} onChange={handleStatusChange} size="md" />
                </div>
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

            {/* Description preview / expanded */}
            {hasContent && (
                <p
                    className={`whitespace-pre-wrap text-[12px] leading-relaxed text-zinc-400 ${
                        expanded ? '' : 'line-clamp-3'
                    }`}
                >
                    {note.content}
                </p>
            )}
            {hasContent && note.content.length > 140 && (
                <button
                    onClick={() => setExpanded((e) => !e)}
                    className="self-start text-[10px] uppercase tracking-wide text-zinc-500 hover:text-zinc-300"
                >
                    {expanded ? 'Ver menos' : 'Ver más'}
                </button>
            )}

            {/* Checklist */}
            {hasChecklist && (
                <div className="flex flex-col gap-1.5 rounded-lg border border-white/[0.05] bg-zinc-900/40 p-2">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wide text-zinc-500">
                        <span className="flex items-center gap-1.5">
                            <ListChecks size={11} />
                            Progreso
                        </span>
                        <span className={allChecked ? 'text-emerald-400' : 'text-zinc-400'}>
                            {done} / {total}
                        </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                            className={`h-full transition-all ${allChecked ? 'bg-emerald-400' : 'bg-[#4f6b3e]'}`}
                            style={{ width: total === 0 ? '0%' : `${(done / total) * 100}%` }}
                        />
                    </div>
                    <ul className="flex flex-col gap-1 pt-1">
                        {note.checklist.map((item) => (
                            <li key={item.id} className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleToggleCheck(item.id)}
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                        item.checked
                                            ? 'border-[#4f6b3e] bg-[#4f6b3e] text-white'
                                            : 'border-zinc-600 bg-transparent text-transparent hover:border-[#4f6b3e]'
                                    }`}
                                    aria-label={item.checked ? 'Marcar pendiente' : 'Marcar completado'}
                                >
                                    <Check size={10} />
                                </button>
                                <span
                                    className={`text-[12px] ${
                                        item.checked ? 'text-zinc-500 line-through' : 'text-zinc-300'
                                    }`}
                                >
                                    {item.text}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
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
    onSave: (
        title: string,
        content: string,
        status: NoteStatus,
        checklist: NoteChecklistItem[]
    ) => Promise<void>
    onCancel: () => void
}

function NoteForm({ initial, onSave, onCancel }: NoteFormProps): React.JSX.Element {
    const [title, setTitle] = useState(initial?.title ?? '')
    const [content, setContent] = useState(initial?.content ?? '')
    const [status, setStatus] = useState<NoteStatus>(initial?.status ?? 'pending')
    const [checklist, setChecklist] = useState<NoteChecklistItem[]>(initial?.checklist ?? [])
    const [saving, setSaving] = useState(false)
    const titleRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        titleRef.current?.focus()
    }, [])

    const canSubmit =
        title.trim().length > 0 ||
        content.trim().length > 0 ||
        checklist.length > 0

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault()
        if (!canSubmit) return
        setSaving(true)
        try {
            await onSave(title, content, status, checklist)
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
                placeholder="Descripción, contexto, ideas de mejora…"
                rows={5}
                className="w-full resize-none rounded-lg border border-white/[0.07] bg-zinc-900/70 px-3 py-2 text-[12px] leading-relaxed text-zinc-300 placeholder:text-zinc-600 focus:border-[#4f6b3e]/60 focus:outline-none focus:ring-1 focus:ring-[#4f6b3e]/40 font-mono"
            />
            <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Estado inicial</span>
                <div className="flex flex-wrap gap-1.5">
                    {STATUS_ORDER.map((s) => {
                        const meta = STATUS_META[s]
                        const Icon = meta.icon
                        const active = status === s
                        return (
                            <button
                                key={s}
                                type="button"
                                onClick={() => setStatus(s)}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                    active
                                        ? meta.badgeClasses
                                        : 'border-white/[0.07] bg-zinc-900/40 text-zinc-500 hover:text-zinc-300'
                                }`}
                            >
                                <Icon size={11} />
                                {meta.shortLabel}
                            </button>
                        )
                    })}
                </div>
            </div>
            <ChecklistEditor items={checklist} onChange={setChecklist} disabled={saving} />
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
                    disabled={saving || !canSubmit}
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
    const [statusFilter, setStatusFilter] = useState<NoteStatus | 'all'>('all')

    const loadNotes = useCallback(async () => {
        const res = await projectsService.projectNotesList(projectId)
        if (res.success && res.data) setNotes(res.data)
    }, [projectId])

    useEffect(() => {
        setLoading(true)
        void loadNotes().finally(() => setLoading(false))
    }, [loadNotes])

    const counts = useMemo(() => {
        const c: Record<NoteStatus, number> = {
            pending: 0,
            in_progress: 0,
            completed: 0,
            cancelled: 0,
        }
        for (const n of notes) c[n.status]++
        return c
    }, [notes])

    const visibleNotes = useMemo(() => {
        if (statusFilter === 'all') return notes
        return notes.filter((n) => n.status === statusFilter)
    }, [notes, statusFilter])

    const handleCreate = async (
        title: string,
        content: string,
        status: NoteStatus,
        checklist: NoteChecklistItem[]
    ): Promise<void> => {
        const res = await projectsService.projectNotesCreate(projectId, {
            title,
            content,
            status,
            checklist,
        })
        if (res.success && res.data) {
            setNotes((prev) => [res.data!, ...prev])
            setCreating(false)
        }
    }

    const handleUpdate = async (
        title: string,
        content: string,
        status: NoteStatus,
        checklist: NoteChecklistItem[]
    ): Promise<void> => {
        if (!editingNote) return
        const res = await projectsService.projectNotesUpdate(editingNote.id, {
            title,
            content,
            status,
            checklist,
        })
        if (res.success && res.data) {
            setNotes((prev) => prev.map((n) => (n.id === res.data!.id ? res.data! : n)))
            setEditingNote(null)
        }
    }

    const handleDelete = async (id: string): Promise<void> => {
        await projectsService.projectNotesDelete(id)
        setNotes((prev) => prev.filter((n) => n.id !== id))
    }

    const handleInlineUpdate = (updated: ProjectNote): void => {
        setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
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

    const filterChips: { id: NoteStatus | 'all'; label: string; count: number; icon: React.ElementType }[] = [
        { id: 'all', label: 'Todas', count: notes.length, icon: Circle },
        { id: 'pending', label: STATUS_META.pending.label, count: counts.pending, icon: STATUS_META.pending.icon },
        { id: 'in_progress', label: STATUS_META.in_progress.label, count: counts.in_progress, icon: STATUS_META.in_progress.icon },
        { id: 'completed', label: STATUS_META.completed.label, count: counts.completed, icon: STATUS_META.completed.icon },
        { id: 'cancelled', label: STATUS_META.cancelled.label, count: counts.cancelled, icon: STATUS_META.cancelled.icon },
    ]

    return (
        <div className="mx-auto max-w-3xl px-6 py-6">
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <StickyNote size={14} className="text-amber-400" />
                    <h2 className="text-[13px] font-semibold text-zinc-200">Notas del proyecto</h2>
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

            {/* Status filters */}
            {notes.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                    {filterChips.map((chip) => {
                        const Icon = chip.icon
                        const active = statusFilter === chip.id
                        return (
                            <button
                                key={chip.id}
                                onClick={() => setStatusFilter(chip.id)}
                                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                    active
                                        ? 'border-[#4f6b3e]/40 bg-[#4f6b3e]/15 text-[#a3c585]'
                                        : 'border-white/[0.07] bg-zinc-900/40 text-zinc-400 hover:text-zinc-200'
                                }`}
                            >
                                <Icon size={11} />
                                {chip.label}
                                <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                        active ? 'bg-[#4f6b3e]/30 text-[#a3c585]' : 'bg-zinc-800 text-zinc-500'
                                    }`}
                                >
                                    {chip.count}
                                </span>
                            </button>
                        )
                    })}
                </div>
            )}

            {/* Create form */}
            {creating && (
                <div className="mb-4">
                    <NoteForm onSave={handleCreate} onCancel={() => setCreating(false)} />
                </div>
            )}

            {/* Empty state */}
            {notes.length === 0 && !creating && (
                <div className="flex flex-col items-center gap-3 py-16">
                    <FileText size={24} className="text-zinc-700" />
                    <p className="text-[13px] text-zinc-500">Sin notas aún</p>
                    <p className="max-w-xs text-center text-[11px] text-zinc-600">
                        Anota ideas de mejora, bugs, recordatorios o procesos para llevar control del orden del proyecto.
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

            {/* No matches for current filter */}
            {notes.length > 0 && visibleNotes.length === 0 && !creating && (
                <div className="flex flex-col items-center gap-2 py-12 text-center">
                    <p className="text-[12px] text-zinc-500">No hay notas con este estado.</p>
                    <button
                        onClick={() => setStatusFilter('all')}
                        className="text-[11px] text-[#a3c585] hover:underline"
                    >
                        Ver todas
                    </button>
                </div>
            )}

            {/* Notes grid */}
            {visibleNotes.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {visibleNotes.map((note) =>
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
                                onUpdate={handleInlineUpdate}
                            />
                        )
                    )}
                </div>
            )}
        </div>
    )
}