/**
 * MonthlyHistoryModal.tsx
 *
 * Modal de historial de actividad con dos vistas:
 *  - Año: gráfica de área (AreaChart) con los 12 meses del año seleccionado.
 *         Navega entre años. Clic en un mes → vista semanal.
 *  - Mes: gráfica de área con semanas del mes seleccionado.
 *         Navega entre meses.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { X, Calendar, ChevronLeft, ChevronRight, BarChart2 } from 'lucide-react'
import { AreaChart } from '../../../components/ui/AreaChart'
import * as projectsService from '../../../services/projects.service'
import type { MonthlyProgress, DayCount } from '../../../types/project.types'

// ─── Constantes ───────────────────────────────────────────────────────────────

const MONTH_ABBR = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toYM(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`
}

function currentYM(): string {
    const now = new Date()
    return toYM(now.getFullYear(), now.getMonth() + 1)
}

function shiftMonth(ym: string, delta: number): string {
    const [y, m] = ym.split('-').map(Number)
    const d = new Date(y, m - 1 + delta, 1)
    return toYM(d.getFullYear(), d.getMonth() + 1)
}

function monthLabel(ym: string): string {
    const [y, m] = ym.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
}

function weeksInMonth(ym: string): number {
    const [y, m] = ym.split('-').map(Number)
    return new Date(y, m, 0).getDate() <= 28 ? 4 : 5
}

function groupByWeek(days: DayCount[], nWeeks: number): number[] {
    const buckets = new Array<number>(nWeeks).fill(0)
    for (const d of days) {
        const dayNum = new Date(d.day + 'T12:00').getDate()
        const idx = Math.min(Math.floor((dayNum - 1) / 7), nWeeks - 1)
        buckets[idx] += d.count
    }
    return buckets
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface MonthlyHistoryModalProps {
    projectId: string
    projectName: string
    onClose: () => void
}

// ─── Componente ───────────────────────────────────────────────────────────────

type View = 'year' | 'month'

export function MonthlyHistoryModal({
    projectId,
    projectName,
    onClose,
}: MonthlyHistoryModalProps): React.JSX.Element {
    // ── Global monthly data ──
    const [allMonths, setAllMonths] = useState<MonthlyProgress[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // ── Navigation state ──
    const [view, setView] = useState<View>('year')
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
    const [selectedMonth, setSelectedMonth] = useState(currentYM())

    // ── Weekly data ──
    const [weekDays, setWeekDays] = useState<DayCount[]>([])
    const [weekLoading, setWeekLoading] = useState(false)

    // Load all monthly history once
    useEffect(() => {
        let cancelled = false
        projectsService.getProjectMonthlyHistory(projectId)
            .then((res) => {
                if (cancelled) return
                if (res.success && res.data) {
                    setAllMonths(res.data)
                    if (res.data.length > 0) {
                        const latest = res.data[res.data.length - 1]!
                        setSelectedYear(Number(latest.month.split('-')[0]))
                        setSelectedMonth(latest.month)
                    }
                } else {
                    setError('No se pudo cargar el historial.')
                }
            })
            .catch(() => { if (!cancelled) setError('Error inesperado.') })
            .finally(() => { if (!cancelled) setLoading(false) })
        return () => { cancelled = true }
    }, [projectId])

    // Load daily data for a month
    const loadWeekly = useCallback((ym: string) => {
        setWeekLoading(true)
        projectsService.getProjectDailyForMonth(projectId, ym)
            .then((res) => setWeekDays(res.success && res.data ? res.data : []))
            .catch(() => setWeekDays([]))
            .finally(() => setWeekLoading(false))
    }, [projectId])

    // Switch to month view
    const openMonth = (ym: string) => {
        setSelectedMonth(ym)
        setSelectedYear(Number(ym.split('-')[0]))
        setView('month')
        loadWeekly(ym)
    }

    // Navigate months in month view
    const navigateMonth = (delta: number) => {
        const next = shiftMonth(selectedMonth, delta)
        setSelectedMonth(next)
        setSelectedYear(Number(next.split('-')[0]))
        loadWeekly(next)
    }

    // Escape key
    useEffect(() => {
        const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', fn)
        return () => window.removeEventListener('keydown', fn)
    }, [onClose])

    // ── Year view data ──
    const yearValues = MONTH_ABBR.map((_, i) => {
        const key = toYM(selectedYear, i + 1)
        return allMonths.find((m) => m.month === key)?.count ?? 0
    })
    const yearTotal = yearValues.reduce((s, v) => s + v, 0)
    const yearsWithData = [...new Set(allMonths.map((m) => Number(m.month.split('-')[0])))].sort()
    const minYear = yearsWithData[0] ?? selectedYear
    const maxYear = new Date().getFullYear()

    // ── Month / weekly view data ──
    const nWeeks = weeksInMonth(selectedMonth)
    const weekLabels = Array.from({ length: nWeeks }, (_, i) => `Sem ${i + 1}`)
    const weekValues = groupByWeek(weekDays, nWeeks)
    const monthTotal = weekValues.reduce((s, v) => s + v, 0)

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
        >
            <div className="w-full max-w-xl rounded-2xl border border-white/[0.07] bg-zinc-900 shadow-2xl">
                {/* ── Header ── */}
                <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <Calendar size={15} className="text-amber-400" />
                        <div>
                            <p className="text-[13px] font-semibold text-zinc-100">Historial de actividad</p>
                            <p className="text-[11px] text-zinc-500">{projectName}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                        aria-label="Cerrar"
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* ── Body ── */}
                <div className="px-5 py-4">
                    {/* Loading */}
                    {loading && (
                        <div className="flex flex-col items-center gap-3 py-14">
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-700 border-t-amber-400" />
                            <p className="text-[11px] text-zinc-500">Cargando historial…</p>
                        </div>
                    )}

                    {/* Error */}
                    {error && !loading && (
                        <p className="py-10 text-center text-[12px] text-red-400">{error}</p>
                    )}

                    {/* Empty */}
                    {!loading && !error && allMonths.length === 0 && (
                        <div className="flex flex-col items-center gap-2 py-14">
                            <BarChart2 size={24} className="text-zinc-700" />
                            <p className="text-[12px] text-zinc-500">Sin registros de validación aún.</p>
                        </div>
                    )}

                    {/* ════ YEAR VIEW ════ */}
                    {!loading && !error && allMonths.length > 0 && view === 'year' && (
                        <div>
                            {/* Navigation bar */}
                            <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => setSelectedYear((y) => y - 1)}
                                        disabled={selectedYear <= minYear}
                                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <span className="min-w-[3rem] text-center text-[13px] font-semibold text-zinc-100">
                                        {selectedYear}
                                    </span>
                                    <button
                                        onClick={() => setSelectedYear((y) => y + 1)}
                                        disabled={selectedYear >= maxYear}
                                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-medium text-zinc-300">{yearTotal}</span>
                                    <span className="text-[10px] text-zinc-600">validaciones/año</span>
                                </div>
                            </div>

                            {/* Area chart */}
                            {yearTotal === 0 ? (
                                <div className="flex h-[130px] flex-col items-center justify-center gap-2">
                                    <BarChart2 size={20} className="text-zinc-700" />
                                    <p className="text-[12px] text-zinc-500">Sin actividad en {selectedYear}</p>
                                </div>
                            ) : (
                                <AreaChart
                                    xLabels={MONTH_ABBR}
                                    series={[{ label: 'Validaciones', color: '#adcebe', values: yearValues }]}
                                    height={130}
                                />
                            )}

                            {/* Month pill grid — click to see weekly */}
                            <div className="mt-4 grid grid-cols-6 gap-1.5">
                                {MONTH_ABBR.map((abbr, i) => {
                                    const key = toYM(selectedYear, i + 1)
                                    const count = allMonths.find((m) => m.month === key)?.count ?? 0
                                    const isActive = count > 0
                                    return (
                                        <button
                                            key={abbr}
                                            onClick={() => openMonth(key)}
                                            className={[
                                                'rounded-lg py-2 text-center transition-colors',
                                                isActive
                                                    ? 'bg-zinc-800/60 hover:bg-zinc-700/80 cursor-pointer'
                                                    : 'bg-zinc-800/20 cursor-pointer hover:bg-zinc-800/40',
                                            ].join(' ')}
                                        >
                                            <span className={`block text-[10px] font-medium ${isActive ? 'text-zinc-300' : 'text-zinc-600'}`}>
                                                {abbr}
                                            </span>
                                            {isActive && (
                                                <span className="block text-[10px] font-semibold text-amber-400">{count}</span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                            <p className="mt-3 text-[10px] text-zinc-600">Haz clic en un mes para ver el desglose semanal.</p>
                        </div>
                    )}

                    {/* ════ MONTH / WEEKLY VIEW ════ */}
                    {!loading && !error && allMonths.length > 0 && view === 'month' && (
                        <div>
                            {/* Navigation bar */}
                            <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => setView('year')}
                                        className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                                    >
                                        <ChevronLeft size={12} />
                                        Anual
                                    </button>
                                    <span className="mx-1 text-zinc-700">|</span>
                                    <button
                                        onClick={() => navigateMonth(-1)}
                                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <span className="min-w-[9rem] text-center text-[13px] font-semibold capitalize text-zinc-100">
                                        {monthLabel(selectedMonth)}
                                    </span>
                                    <button
                                        onClick={() => navigateMonth(1)}
                                        disabled={selectedMonth >= currentYM()}
                                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-medium text-zinc-300">{monthTotal}</span>
                                    <span className="text-[10px] text-zinc-600">validaciones</span>
                                </div>
                            </div>

                            {/* Area chart */}
                            {weekLoading ? (
                                <div className="flex h-[130px] items-center justify-center">
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-700 border-t-amber-400" />
                                </div>
                            ) : monthTotal === 0 ? (
                                <div className="flex h-[130px] flex-col items-center justify-center gap-2">
                                    <BarChart2 size={20} className="text-zinc-700" />
                                    <p className="text-[12px] text-zinc-500">Sin actividad en este mes</p>
                                </div>
                            ) : (
                                <AreaChart
                                    xLabels={weekLabels}
                                    series={[{ label: 'Validaciones', color: '#adcebe', values: weekValues }]}
                                    height={130}
                                />
                            )}

                            {/* Weekly breakdown */}
                            {!weekLoading && monthTotal > 0 && (
                                <div className="mt-4 grid grid-cols-5 gap-1.5">
                                    {weekLabels.map((label, i) => (
                                        <div key={label} className="rounded-lg bg-zinc-800/40 py-2 text-center">
                                            <span className="block text-[10px] text-zinc-500">{label}</span>
                                            <span className={`block text-[13px] font-bold ${weekValues[i]! > 0 ? 'text-zinc-100' : 'text-zinc-700'}`}>
                                                {weekValues[i]}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
