/**
 * @file GeneralTab.tsx
 * @description General info tab for a project. Shows metadata in view mode
 * and switches to an edit form on demand. Includes an inline archive action
 * without using window.confirm().
 */

import React, { useState, useEffect } from 'react'
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'
import type { Project, ProjectStatus, ProjectMetrics } from '../../../types/project.types'
import { ColorPalette } from '../../../components/ui/ColorPalette'
import { IconPicker } from '../../../components/ui/IconPicker'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { MetricCard } from '../../../components/ui/MetricCard'
import { useTranslation } from '../../../hooks/useTranslation'
import * as ipc from '../../../services/ipc.bridge'
import { resolveProjectIcon } from '../../../constants/project.constants'

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS: ProjectStatus[] = ['active', 'paused', 'completed', 'archived']

const STATUS_BADGE_VARIANT: Record<ProjectStatus, 'green' | 'yellow' | 'gray' | 'red'> = {
    active: 'green',
    paused: 'yellow',
    completed: 'gray',
    archived: 'red',
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface GeneralTabProps {
    /** Current project data. */
    project: Project
    /** Called when the project is updated or archived so the parent can refresh. */
    onProjectUpdate: (updated: Project) => void
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    })
}

/**
 * Formats a duration in milliseconds to a human-readable string.
 * Below 1 hour: "Xm". 1 hour or more: "Xh Ym".
 */
function formatTime(ms: number): string {
    if (ms <= 0) return '0m'
    const totalMinutes = Math.floor(ms / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    if (hours === 0) return `${minutes}m`
    return `${hours}h ${minutes}m`
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * GeneralTab — view/edit project metadata with inline archive confirmation.
 */
export function GeneralTab({ project, onProjectUpdate }: GeneralTabProps): React.JSX.Element {
    const { t } = useTranslation()
    const Icon = resolveProjectIcon(project.icon)

    // ── Edit form state ───────────────────────────────────────────────────────
    const [isEditing, setIsEditing] = useState(false)
    const [name, setName] = useState(project.name)
    const [description, setDescription] = useState(project.description)
    const [color, setColor] = useState(project.color)
    const [icon, setIcon] = useState(project.icon)
    const [status, setStatus] = useState<ProjectStatus>(project.status)
    const [tagsInput, setTagsInput] = useState(project.tags.join(', '))
    const [repoName, setRepoName] = useState(project.repoName ?? '')

    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)

    // ── Archive confirmation state ────────────────────────────────────────────
    const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)
    const [archiving, setArchiving] = useState(false)
    const [archiveError, setArchiveError] = useState<string | null>(null)
    // ── Metrics state ────────────────────────────────────────────────────────────
    const [metrics, setMetrics] = useState<ProjectMetrics | null>(null)
    const [metricsLoading, setMetricsLoading] = useState(false)

    useEffect(() => {
        if (isEditing) return
        let cancelled = false
        setMetricsLoading(true)
        ipc.getProjectMetrics(project.id)
            .then((res) => {
                if (!cancelled && res.success && res.data) setMetrics(res.data)
            })
            .catch(() => { /* metrics are non-critical; ignore errors */ })
            .finally(() => { if (!cancelled) setMetricsLoading(false) })
        return () => { cancelled = true }
    }, [project.id, isEditing])
    // ── Handlers ─────────────────────────────────────────────────────────────

    /** Opens edit mode and resets form to current project values. */
    const handleEdit = (): void => {
        setName(project.name)
        setDescription(project.description)
        setColor(project.color)
        setIcon(project.icon)
        setStatus(project.status)
        setTagsInput(project.tags.join(', '))
        setRepoName(project.repoName ?? '')
        setSaveError(null)
        setIsEditing(true)
    }

    const handleCancel = (): void => {
        setIsEditing(false)
        setSaveError(null)
    }

    const handleSave = async (): Promise<void> => {
        if (!name.trim()) return
        setSaving(true)
        setSaveError(null)
        const tags = tagsInput
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        try {
            const result = await ipc.updateProject(project.id, {
                name: name.trim(),
                description: description.trim(),
                color,
                icon,
                status,
                tags,
                repoName: repoName.trim() || null,
            })
            if (result.success && result.data) {
                onProjectUpdate(result.data)
                setIsEditing(false)
            } else {
                setSaveError(t('projects.errorUpdate'))
            }
        } catch {
            setSaveError(t('projects.errorUpdate'))
        } finally {
            setSaving(false)
        }
    }

    const handleArchive = async (): Promise<void> => {
        setArchiving(true)
        setArchiveError(null)
        try {
            const result = await ipc.archiveProject(project.id)
            if (result.success && result.data) {
                onProjectUpdate(result.data)
                setShowArchiveConfirm(false)
            } else {
                setArchiveError(t('projects.errorUpdate'))
            }
        } catch {
            setArchiveError(t('projects.errorUpdate'))
        } finally {
            setArchiving(false)
        }
    }

    // ── Edit mode ─────────────────────────────────────────────────────────────

    if (isEditing) {
        return (
            <div className="space-y-5 p-6">
                {/* Name */}
                <div>
                    <label htmlFor="project-edit-name" className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.name')} <span className="text-red-400">*</span>
                    </label>
                    <input
                        id="project-edit-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoFocus
                        className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    />
                </div>

                {/* Description */}
                <div>
                    <label htmlFor="project-edit-description" className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.description')}
                    </label>
                    <input
                        id="project-edit-description"
                        type="text"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={t('projects.descriptionPlaceholder')}
                        className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    />
                </div>

                {/* Status */}
                <div>
                    <label htmlFor="project-edit-status" className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.status')}
                    </label>
                    <select
                        id="project-edit-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                        className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    >
                        {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                                {t(`projects.status.${s}` as Parameters<typeof t>[0])}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Color */}
                <div>
                    <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.color')}
                    </label>
                    <ColorPalette value={color} onChange={setColor} />
                </div>

                {/* Icon */}
                <div>
                    <label className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.icon')}
                    </label>
                    <IconPicker value={icon} onChange={setIcon} />
                </div>

                {/* Tags */}
                <div>
                    <label htmlFor="project-edit-tags" className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.tags')}
                    </label>
                    <input
                        id="project-edit-tags"
                        type="text"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder={t('projects.tagsPlaceholder')}
                        className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-sans text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    />
                    <p className="mt-1 font-sans text-[10px] text-evergreen-muted">
                        {t('projects.tagsHelp')}
                    </p>
                </div>

                {/* Repo name */}
                <div>
                    <label htmlFor="project-edit-repo" className="mb-1.5 block font-sans text-xs font-medium text-evergreen-muted">
                        {t('projects.repo')}
                    </label>
                    <input
                        id="project-edit-repo"
                        type="text"
                        value={repoName}
                        onChange={(e) => setRepoName(e.target.value)}
                        placeholder="owner/repo-name"
                        className="w-full rounded-lg border border-white/[0.08] bg-zinc-800 px-3 py-2 font-mono text-sm text-evergreen-text placeholder:text-evergreen-muted focus:border-evergreen-accent-bright focus:outline-none focus:ring-1 focus:ring-evergreen-accent-bright"
                    />
                </div>

                {saveError && (
                    <p role="alert" className="font-sans text-xs text-red-400">
                        {saveError}
                    </p>
                )}

                <div className="flex gap-3 pt-1">
                    <Button variant="secondary" size="sm" onClick={handleCancel} disabled={saving}>
                        {t('projects.cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void handleSave()}
                        disabled={!name.trim() || saving}
                        loading={saving}
                    >
                        {t('projects.save')}
                    </Button>
                </div>
            </div>
        )
    }

    // ── View mode ─────────────────────────────────────────────────────────────

    return (
        <div className="space-y-6 p-6">
            {/* Header row */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${project.color}22` }}
                        aria-hidden="true"
                    >
                        <Icon size={18} style={{ color: project.color }} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="truncate font-sans text-base font-semibold text-evergreen-text">
                            {project.name}
                        </h2>
                        {project.description && (
                            <p className="mt-0.5 truncate font-sans text-xs text-evergreen-muted">
                                {project.description}
                            </p>
                        )}
                    </div>
                </div>
                <Button variant="secondary" size="sm" onClick={handleEdit} className="shrink-0">
                    {t('projects.edit')}
                </Button>
            </div>

            {/* Metadata grid */}
            <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.status')}
                    </p>
                    <Badge variant={STATUS_BADGE_VARIANT[project.status]}>
                        {t(`projects.status.${project.status}` as Parameters<typeof t>[0])}
                    </Badge>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.repo')}
                    </p>
                    <p className="truncate font-mono text-xs text-evergreen-text">
                        {project.repoName ?? '—'}
                    </p>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.createdAt')}
                    </p>
                    <p className="font-sans text-xs text-evergreen-text">{formatDate(project.createdAt)}</p>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-zinc-800/40 p-3">
                    <p className="mb-1.5 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.updatedAt')}
                    </p>
                    <p className="font-sans text-xs text-evergreen-text">{formatDate(project.updatedAt)}</p>
                </div>
            </div>

            {/* Tags */}
            {project.tags.length > 0 && (
                <div>
                    <p className="mb-2 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                        {t('projects.tags')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => (
                            <span
                                key={tag}
                                className="rounded-full bg-zinc-800 px-2.5 py-1 font-sans text-[11px] text-evergreen-muted"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Danger zone — archive */}
            <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
                <p className="mb-3 font-sans text-xs font-semibold text-red-300">
                    {t('projects.archiveSection')}
                </p>
                {archiveError && (
                    <p role="alert" className="mb-3 font-sans text-xs text-red-400">
                        {archiveError}
                    </p>
                )}
                {showArchiveConfirm ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="flex-1 font-sans text-xs text-evergreen-muted">
                            {t('projects.archiveConfirm')}
                        </p>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => { setShowArchiveConfirm(false); setArchiveError(null) }}
                            disabled={archiving}
                        >
                            {t('projects.archiveCancel')}
                        </Button>
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void handleArchive()}
                            disabled={archiving}
                            loading={archiving}
                        >
                            {t('projects.archiveDo')}
                        </Button>
                    </div>
                ) : (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowArchiveConfirm(true)}
                        className="border-red-500/30 text-red-400 hover:border-red-400/50 hover:text-red-300"
                    >
                        {t('projects.archive')}
                    </Button>
                )}
            </div>

            {/* ── Metrics ──────────────────────────────────────────────────── */}
            <div className="space-y-4">
                <h3 className="font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                    {t('metrics.title')}
                </h3>

                {metricsLoading ? (
                    /* Skeleton placeholders */
                    <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Loading metrics">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="h-20 rounded-lg bg-zinc-800" />
                            <div className="h-20 rounded-lg bg-zinc-800" />
                        </div>
                        <div className="h-40 rounded-lg bg-zinc-800" />
                        <div className="h-28 rounded-lg bg-zinc-800" />
                    </div>
                ) : metrics ? (
                    <>
                        {/* Time invested + Session count */}
                        <div className="grid grid-cols-2 gap-3">
                            <MetricCard
                                label={t('metrics.timeInvested')}
                                value={formatTime(metrics.totalMs)}
                            />
                            <MetricCard
                                label={t('metrics.sessions')}
                                value={metrics.sessionCount}
                            />
                        </div>

                        {/* Daily validation progress chart */}
                        <div>
                            <p className="mb-2 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                                {t('metrics.dailyProgress')}
                            </p>
                            {metrics.dailyProgress.length > 0 ? (
                                <ResponsiveContainer width="100%" height={160}>
                                    <BarChart
                                        data={metrics.dailyProgress}
                                        margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
                                    >
                                        <XAxis
                                            dataKey="day"
                                            tickFormatter={(d: string) => d.slice(5).replace('-', '/')}
                                            tick={{ fontSize: 10, fill: '#71717a' }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis hide />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#18181b',
                                                border: '1px solid rgba(255,255,255,0.08)',
                                                borderRadius: '6px',
                                                fontSize: '12px',
                                                color: '#e4e4e7',
                                            }}
                                            cursor={{ fill: 'rgba(99,102,241,0.1)' }}
                                        />
                                        <Bar
                                            dataKey="count"
                                            fill="#6366f1"
                                            stroke="transparent"
                                            radius={[3, 3, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="font-sans text-xs text-evergreen-muted">
                                    {t('metrics.noActivity')}
                                </p>
                            )}
                        </div>

                        {/* Unstable modules */}
                        <div>
                            <p className="mb-2 font-sans text-[10px] uppercase tracking-wider text-evergreen-muted">
                                {t('metrics.unstableModules')}
                            </p>
                            {metrics.unstableModules.length > 0 ? (
                                <ul className="space-y-1.5">
                                    {metrics.unstableModules.map((m, index) => (
                                        <li
                                            key={index}
                                            className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-zinc-800/40 px-3 py-2"
                                        >
                                            <span className="truncate font-sans text-xs text-evergreen-text">
                                                {m.phaseName}
                                            </span>
                                            <span className="ml-2 shrink-0 rounded-full bg-red-900 px-2 py-0.5 font-mono text-[10px] text-red-300">
                                                {m.unstableCount}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="font-sans text-xs text-evergreen-muted">
                                    {t('metrics.allStable')}
                                </p>
                            )}
                        </div>
                    </>
                ) : null}
            </div>
        </div>
    )
}
