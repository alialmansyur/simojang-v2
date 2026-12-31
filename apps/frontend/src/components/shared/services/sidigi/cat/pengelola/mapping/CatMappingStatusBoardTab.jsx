import { useMemo, useState } from 'react'
import { Calendar, Plus, MoreHorizontal, BarChart3 } from 'lucide-react'
import {
  calcTilokQuotas,
  computeAutoTilokStatus,
  STATUS_PELAKSANAAN_COLUMNS,
} from './mappingMockData'

function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function formatRange(start, end) {
  if (!start) return '-'
  const s = formatShortDate(start)
  const e = end ? formatShortDate(end) : s
  return s === e ? s : `${s} - ${e}`
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
}

const AVATAR_TONES = [
  'bg-indigo-600 text-white',
  'bg-[#175CD3] text-white',
  'bg-emerald-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
]

const COL_TOP_BORDER = {
  akan_datang: 'border-t-[3px] border-t-slate-400 dark:border-t-slate-600',
  persiapan: 'border-t-[3px] border-t-amber-500',
  berjalan: 'border-t-[3px] border-t-[#175CD3]',
  selesai: 'border-t-[3px] border-t-emerald-500',
}

export function CatMappingStatusBoardTab({
  tilokList = [],
  pegawaiList = [],
  assignments = [],
  onChangeTilokStatus,
  onOpenAddTilok,
  onOpenTilokRekap,
}) {
  const [draggedTilokId, setDraggedTilokId] = useState(null)
  const [dragOverCol, setDragOverCol] = useState(null)

  const pegawaiMap = useMemo(
    () => new Map(pegawaiList.map((p) => [p.nip, p])),
    [pegawaiList]
  )

  const handleDragStart = (e, tilokId) => {
    setDraggedTilokId(tilokId)
    e.dataTransfer.setData('text/plain', tilokId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDrop = (e, targetStatus) => {
    e.preventDefault()
    const tilokId = e.dataTransfer.getData('text/plain') || draggedTilokId
    setDragOverCol(null)
    setDraggedTilokId(null)
    if (tilokId) {
      onChangeTilokStatus?.(tilokId, targetStatus)
    }
  }

  return (
    <div data-tour="tour-status-board" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {STATUS_PELAKSANAAN_COLUMNS.map((col) => {
        const colTiloks = tilokList.filter(
          (t) => computeAutoTilokStatus(t) === col.id
        )
        const isOver = dragOverCol === col.id

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault()
              if (dragOverCol !== col.id) setDragOverCol(col.id)
            }}
            onDragLeave={() => {
              if (dragOverCol === col.id) setDragOverCol(null)
            }}
            onDrop={(e) => handleDrop(e, col.id)}
            className={`rounded-2xl p-3 transition-colors min-h-[340px] border border-slate-200/60 dark:border-slate-800/60 ${
              COL_TOP_BORDER[col.id] || 'border-t-[3px] border-t-slate-400'
            } ${
              isOver
                ? 'bg-blue-50/60 dark:bg-blue-950/25 ring-1 ring-[#175CD3]/30'
                : 'bg-slate-100/60 dark:bg-slate-900/50'
            }`}
          >
            {/* Reference-style Clean Column Header */}
            <div className="flex items-center justify-between px-1.5 pb-3">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${col.dotClass}`} />
                <h3 className="text-[13px] font-bold text-slate-900 dark:text-white">
                  {col.label}
                </h3>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  {colTiloks.length}
                </span>
              </div>

              <div className="flex items-center gap-1 text-slate-400">
                <button
                  type="button"
                  onClick={() => onOpenAddTilok?.(col.id)}
                  className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 hover:text-slate-700 cursor-pointer"
                  title="Tambah lokasi"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <span className="p-1 rounded-lg">
                  <MoreHorizontal className="w-4 h-4" />
                </span>
              </div>
            </div>

            {/* Cards Stack */}
            <div className="space-y-2.5">
              {colTiloks.map((tilok) => {
                const quotas = calcTilokQuotas(tilok.kapasitas_pc)
                const totalTarget = quotas.total()
                const tilokAssignments = assignments.filter((a) => a.tilok_id === tilok.id)
                const isFulfilled = tilokAssignments.length >= totalTarget
                const previewMembers = tilokAssignments.slice(0, 3)
                const extraCount = Math.max(0, tilokAssignments.length - 3)

                return (
                  <div
                    key={tilok.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, tilok.id)}
                    className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-[#175CD3]/40 transition-all cursor-grab active:cursor-grabbing space-y-3"
                  >
                    {/* Line 1: Clickable Title + Rekap Button */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTilokRekap?.(tilok)}
                        className="text-[13px] font-semibold text-slate-900 dark:text-white hover:text-[#175CD3] dark:hover:text-blue-400 leading-snug text-left cursor-pointer"
                        title="Lihat rekap harian tilok"
                      >
                        {tilok.nama}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTilokRekap?.(tilok)}
                        className="p-1 rounded-lg text-slate-400 hover:text-[#175CD3] hover:bg-blue-50 dark:hover:bg-blue-950/40 shrink-0 cursor-pointer"
                        title="Lihat rekap harian"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Line 2: Compact Pill Tags + SDM Readiness */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                        {tilok.kapasitas_pc} PC
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {tilok.lokasi_kategori}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                          isFulfilled
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-blue-50 text-[#175CD3] dark:bg-blue-950/40 dark:text-blue-300'
                        }`}
                      >
                        {tilokAssignments.length}/{totalTarget} Petugas
                      </span>
                    </div>

                    {/* Line 3: Footer Date Left + Avatar Stack Right */}
                    <div className="flex items-center justify-between pt-0.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatRange(tilok.tanggal_mulai, tilok.tanggal_selesai)}</span>
                      </div>

                      <div className="flex items-center -space-x-1.5">
                        {previewMembers.length === 0 ? (
                          <span className="text-xs font-medium text-slate-400">
                            Belum ada
                          </span>
                        ) : (
                          <>
                            {previewMembers.map((m, idx) => {
                              const peg = pegawaiMap.get(m.nip)
                              const tone = AVATAR_TONES[idx % AVATAR_TONES.length]
                              return (
                                <span
                                  key={m.id}
                                  title={`${peg?.nama || m.nip} (${m.role})`}
                                  className={`w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-xs font-bold ${tone}`}
                                >
                                  {getInitials(peg?.nama || m.nip)}
                                </span>
                              )
                            })}
                            {extraCount > 0 && (
                              <span className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-bold">
                                +{extraCount}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}

              <button
                type="button"
                onClick={() => onOpenAddTilok?.(col.id)}
                className="w-full py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-white/70 dark:hover:bg-slate-800/60 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
