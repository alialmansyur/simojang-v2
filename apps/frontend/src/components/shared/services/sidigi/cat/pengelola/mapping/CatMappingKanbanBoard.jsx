import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import {
  Plus,
  X,
  Calendar,
  Search,
  AlertTriangle,
  Pencil,
  Trash2,
  BarChart3,
  ArrowLeftRight,
} from 'lucide-react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import {
  calcTilokQuotas,
  findAssignmentConflict,
  ROLE_LIST,
  TIM_KERJA_OPTIONS,
} from './mappingMockData'

const ROLE_ACCENT = {
  Koordinator: {
    borderLeft: 'border-l-[3px] border-l-indigo-500 dark:border-l-indigo-400',
    dot: 'bg-indigo-500',
    pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
    avatar: 'bg-indigo-600',
  },
  IT: {
    borderLeft: 'border-l-[3px] border-l-[#175CD3] dark:border-l-blue-400',
    dot: 'bg-[#175CD3]',
    pill: 'bg-blue-50 text-[#175CD3] dark:bg-blue-950/50 dark:text-blue-300',
    avatar: 'bg-[#175CD3]',
  },
  Pengawas: {
    borderLeft: 'border-l-[3px] border-l-emerald-500 dark:border-l-emerald-400',
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    avatar: 'bg-emerald-600',
  },
}

function getCardInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
}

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
  return s === e ? s : `${s} – ${e}`
}

export function CatMappingKanbanBoard({
  mode = 'PER_TILOK',
  tilokList = [],
  tilokTeams = [],
  udinSlots = [],
  pegawaiList = [],
  assignments = [],
  crossEventAssignments = [],
  onAssignPegawai,
  onMoveAssignment,
  onRemoveAssignment,
  onUpdateAssignmentDates,
  onEditTilok,
  onDeleteTilok,
  onOpenTilokRekap,
  onAddTeamToTilok,
  onEditTeam,
  onDeleteTeam,
  onOpenMutation,
}) {
  const allConflictAssignments = useMemo(
    () => [...assignments, ...crossEventAssignments],
    [assignments, crossEventAssignments]
  )

  const [draggedAssignId, setDraggedAssignId] = useState(null)
  const [dragOverCell, setDragOverCell] = useState(null)

  // Drag-to-pan horizontal (ikon tangan) pada matriks Kanban
  const scrollContainerRef = useRef(null)
  const panStateRef = useRef({ active: false, startX: 0, scrollLeft: 0 })
  const [isPanning, setIsPanning] = useState(false)

  const handlePanMouseDown = (e) => {
    if (e.button !== 0) return
    const target = e.target
    if (
      target instanceof Element &&
      target.closest('button, a, input, select, textarea, [draggable="true"], [role="button"]')
    ) {
      return
    }
    const el = scrollContainerRef.current
    if (!el) return
    panStateRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
    }
    setIsPanning(true)
  }

  const handlePanMouseMove = (e) => {
    if (!panStateRef.current.active) return
    const el = scrollContainerRef.current
    if (!el) return
    const dx = e.clientX - panStateRef.current.startX
    el.scrollLeft = panStateRef.current.scrollLeft - dx
  }

  const stopPanning = () => {
    if (!panStateRef.current.active) return
    panStateRef.current.active = false
    setIsPanning(false)
  }

  // Board Quick Filter & Search
  const [boardSearch, setBoardSearch] = useState('')
  const [quotaFilter, setQuotaFilter] = useState('ALL') // 'ALL' | 'OPEN' | 'FULL'

  // Add Member Modal state
  const [pickerCell, setPickerCell] = useState(null)
  const [pickerSearch, setPickerSearch] = useState('')
  const [pickerTimKerja, setPickerTimKerja] = useState('Semua Tim Kerja')
  const [pickerStartDate, setPickerStartDate] = useState('')
  const [pickerEndDate, setPickerEndDate] = useState('')

  // Edit Custom Schedule Modal state
  const [scheduleModal, setScheduleModal] = useState(null)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  // Edit & Delete Tilok Modals
  const [editingTilok, setEditingTilok] = useState(null)
  const [deletingTilok, setDeletingTilok] = useState(null)
  const [addTeamModal, setAddTeamModal] = useState(null)
  const [editingTeam, setEditingTeam] = useState(null)
  const [deletingTeam, setDeletingTeam] = useState(null)

  useEffect(() => {
    if (!pickerCell && !scheduleModal && !editingTilok && !deletingTilok && !addTeamModal && !editingTeam && !deletingTeam) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPickerCell(null)
        setScheduleModal(null)
        setEditingTilok(null)
        setDeletingTilok(null)
        setAddTeamModal(null)
        setEditingTeam(null)
        setDeletingTeam(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pickerCell, scheduleModal, editingTilok, deletingTilok, addTeamModal, editingTeam, deletingTeam])

  const pegawaiMap = useMemo(() => {
    const map = new Map()
    pegawaiList.forEach((p) => map.set(p.nip, p))
    return map
  }, [pegawaiList])

  const eligiblePool = useMemo(
    () =>
      pegawaiList.filter(
        (p) =>
          p.status_verifikasi === 'approved' &&
          p.bisa_bertugas === 'Ya' &&
          p.jabatan_final
      ),
    [pegawaiList]
  )

  const tilokMap = useMemo(() => new Map(tilokList.map((t) => [t.id, t])), [tilokList])

  const allUnits = useMemo(() => {
    if (mode === 'PER_SESI_INSTANSI') {
      return udinSlots.map((slot) => {
        const tilok = tilokMap.get(slot.tilok_id) || {
          id: slot.tilok_id,
          nama: 'Tilok',
          kapasitas_pc: slot.kapasitas_pc || 200,
          lokasi_kategori: 'Dalam Kota',
        }
        return {
          unitId: slot.id,
          tilok,
          slot,
          team: null,
          title: slot.instansi_nama,
          subtitle: tilok.nama,
          timLabel: `Sesi ${slot.sesi} (${slot.jam_mulai}–${slot.jam_selesai})`,
          sesi: slot.sesi,
          startDate: slot.tanggal,
          endDate: slot.tanggal,
          stStatus: 'draft',
          hasMultiTeams: false,
          isFirstTeamOfTilok: true,
        }
      })
    }

    const units = []
    tilokList.forEach((tilok) => {
      const teams = tilokTeams.filter((t) => t.tilok_id === tilok.id)
      const activeTeams =
        teams.length > 0
          ? teams
          : [
              {
                id: `default-${tilok.id}`,
                tilok_id: tilok.id,
                tim_label: 'Tim 1',
                tanggal_mulai: tilok.tanggal_mulai,
                tanggal_selesai: tilok.tanggal_selesai,
                st_status: 'draft',
              },
            ]

      activeTeams.forEach((team, idx) => {
        units.push({
          unitId: team.id,
          tilok,
          team,
          slot: null,
          title: tilok.nama,
          subtitle: '',
          timLabel: team.tim_label,
          sesi: null,
          startDate: team.tanggal_mulai || tilok.tanggal_mulai,
          endDate: team.tanggal_selesai || tilok.tanggal_selesai,
          stStatus: team.st_status || 'draft',
          hasMultiTeams: activeTeams.length > 1,
          isFirstTeamOfTilok: idx === 0,
        })
      })
    })
    return units
  }, [mode, tilokList, tilokTeams, udinSlots, tilokMap])

  const getUnitAssignments = useCallback(
    (unit) => {
      if (mode === 'PER_SESI_INSTANSI') {
        return assignments.filter((a) => a.slot_id === unit.unitId)
      }
      return assignments.filter(
        (a) =>
          a.tilok_id === unit.tilok.id &&
          (!a.tim_id || a.tim_id === unit.unitId || unit.unitId === `default-${unit.tilok.id}`)
      )
    },
    [mode, assignments]
  )

  const visibleUnits = useMemo(() => {
    const q = boardSearch.trim().toLowerCase()
    return allUnits.filter((unit) => {
      const quotas = calcTilokQuotas(unit.tilok.kapasitas_pc)
      const unitAssignments = getUnitAssignments(unit)
      const isFull = unitAssignments.length >= quotas.total()

      if (quotaFilter === 'OPEN' && isFull) return false
      if (quotaFilter === 'FULL' && !isFull) return false

      if (q) {
        const matchUnit = `${unit.title} ${unit.subtitle} ${unit.timLabel} ${unit.tilok.kota || ''}`
          .toLowerCase()
          .includes(q)
        const matchMember = unitAssignments.some((a) => {
          const peg = pegawaiMap.get(a.nip)
          return peg && `${peg.nama} ${peg.nip}`.toLowerCase().includes(q)
        })
        if (!matchUnit && !matchMember) return false
      }
      return true
    })
  }, [allUnits, getUnitAssignments, pegawaiMap, boardSearch, quotaFilter])

  const readinessSummary = useMemo(() => {
    let totalTarget = 0
    let totalFilled = 0
    let fullUnits = 0
    const missingByRole = { Koordinator: 0, IT: 0, Pengawas: 0 }

    allUnits.forEach((unit) => {
      const quotas = calcTilokQuotas(unit.tilok.kapasitas_pc)
      const unitAssigns = getUnitAssignments(unit)
      const unitTarget = quotas.total()
      totalTarget += unitTarget
      totalFilled += unitAssigns.length
      if (unitAssigns.length >= unitTarget && unitTarget > 0) {
        fullUnits += 1
      }
      ROLE_LIST.forEach((r) => {
        const have = unitAssigns.filter((a) => a.role === r).length
        missingByRole[r] += Math.max(0, (quotas[r] || 0) - have)
      })
    })

    const pct = totalTarget > 0 ? Math.min(100, Math.round((totalFilled / totalTarget) * 100)) : 0
    return {
      totalTarget,
      totalFilled,
      totalUnits: allUnits.length,
      fullUnits,
      pct,
      missingByRole,
    }
  }, [allUnits, getUnitAssignments])

  const handleDragStart = (e, assignId) => {
    setDraggedAssignId(assignId)
    e.dataTransfer.setData('text/plain', assignId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDropOnCell = (e, targetRole, unit) => {
    e.preventDefault()
    const assignId = e.dataTransfer.getData('text/plain') || draggedAssignId
    setDragOverCell(null)
    setDraggedAssignId(null)
    if (!assignId) return

    const item = assignments.find((a) => a.id === assignId)
    if (!item) return
    const itemUnitId = mode === 'PER_SESI_INSTANSI' ? item.slot_id : item.tim_id
    if (itemUnitId === unit.unitId && item.role === targetRole) return

    const quotas = calcTilokQuotas(unit.tilok.kapasitas_pc)
    const targetLimit = quotas[targetRole]
    const currentCount = getUnitAssignments(unit).filter((a) => a.role === targetRole).length

    if (currentCount >= targetLimit) {
      toast.warning(
        `Kuota ${targetRole} di ${unit.title} (${unit.timLabel}) sudah penuh (maks. ${targetLimit} orang).`
      )
      return
    }

    const conflict = findAssignmentConflict({
      nip: item.nip,
      tilokId: unit.tilok.id,
      timId: mode === 'PER_TILOK' ? unit.unitId : null,
      slotId: mode === 'PER_SESI_INSTANSI' ? unit.unitId : null,
      sesi: unit.sesi,
      startDate: unit.startDate,
      endDate: unit.endDate,
      assignments: allConflictAssignments,
      tilokList,
      excludeAssignmentId: item.id,
    })

    if (conflict) {
      const peg = pegawaiMap.get(item.nip)
      toast.error(
        conflict.type === 'same_tilok' || conflict.type === 'same_slot'
          ? `${peg?.nama || item.nip} sudah berada di ${conflict.conflictTilokName}.`
          : `Bentrok jadwal! ${peg?.nama || item.nip} sudah bertugas di ${conflict.conflictTilokName} (${formatRange(conflict.conflictStart, conflict.conflictEnd)}).`
      )
      return
    }

    onMoveAssignment?.(item.id, unit.tilok.id, targetRole, {
      timId: mode === 'PER_TILOK' ? unit.unitId : null,
      slotId: mode === 'PER_SESI_INSTANSI' ? unit.unitId : null,
      sesi: unit.sesi,
      startDate: unit.startDate,
      endDate: unit.endDate,
    })
  }

  const openPickerModal = (role, unit) => {
    const quotas = calcTilokQuotas(unit.tilok.kapasitas_pc)
    const targetLimit = quotas[role]
    const currentCount = getUnitAssignments(unit).filter((a) => a.role === role).length

    if (currentCount >= targetLimit) {
      toast.warning(
        `Kuota ${role} di ${unit.title} (${unit.timLabel}) sudah penuh (maks. ${targetLimit} orang).`
      )
      return
    }

    setPickerSearch('')
    setPickerTimKerja('Semua Tim Kerja')
    setPickerStartDate(unit.startDate || '')
    setPickerEndDate(unit.endDate || '')
    setPickerCell({ role, unit, tilok: unit.tilok })
  }

  const openAddTeamModal = (tilok) => {
    const existing = tilokTeams.filter((t) => t.tilok_id === tilok.id)
    const nextNum = existing.length + 1
    const lastTeam = existing[existing.length - 1]
    let defaultStart = tilok.tanggal_mulai || ''
    const defaultEnd = tilok.tanggal_selesai || ''

    if (lastTeam?.tanggal_selesai && tilok.tanggal_selesai && lastTeam.tanggal_selesai < tilok.tanggal_selesai) {
      const nextDay = new Date(lastTeam.tanggal_selesai)
      if (!isNaN(nextDay.getTime())) {
        nextDay.setDate(nextDay.getDate() + 1)
        defaultStart = nextDay.toISOString().slice(0, 10)
      }
    }

    setAddTeamModal({
      tilok,
      tim_label: `Tim ${nextNum}`,
      tanggal_mulai: defaultStart,
      tanggal_selesai: defaultEnd,
    })
  }

  const openScheduleEditor = (assignItem, peg, tilok) => {
    setScheduleModal({ assignItem, peg, tilok })
    setCustomStart(assignItem.tugas_mulai || tilok.tanggal_mulai || '')
    setCustomEnd(assignItem.tugas_selesai || tilok.tanggal_selesai || '')
  }

  const handleSaveSchedule = (e) => {
    e.preventDefault()
    if (!scheduleModal) return
    const { assignItem, peg, tilok } = scheduleModal

    if (customStart && customEnd && customEnd < customStart) {
      toast.error('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
      return
    }

    const conflict = findAssignmentConflict({
      nip: peg.nip,
      tilokId: tilok.id,
      startDate: customStart,
      endDate: customEnd,
      assignments: allConflictAssignments,
      tilokList,
      excludeAssignmentId: assignItem.id,
    })

    if (conflict) {
      toast.error(
        `Bentrok jadwal! ${peg.nama} sudah bertugas di ${conflict.conflictTilokName} pada ${formatRange(conflict.conflictStart, conflict.conflictEnd)}.`
      )
      return
    }

    const isSameAsTilok =
      customStart === (tilok.tanggal_mulai || '') &&
      customEnd === (tilok.tanggal_selesai || '')

    onUpdateAssignmentDates?.(
      assignItem.id,
      isSameAsTilok ? '' : customStart,
      isSameAsTilok ? '' : customEnd
    )
    setScheduleModal(null)
  }

  const handleResetToTilokSchedule = () => {
    if (!scheduleModal) return
    const { assignItem, peg, tilok } = scheduleModal
    const conflict = findAssignmentConflict({
      nip: peg.nip,
      tilokId: tilok.id,
      startDate: tilok.tanggal_mulai,
      endDate: tilok.tanggal_selesai,
      assignments: allConflictAssignments,
      tilokList,
      excludeAssignmentId: assignItem.id,
    })

    if (conflict) {
      toast.error(
        `Tidak bisa reset ke jadwal penuh tilok karena bentrok dengan ${conflict.conflictTilokName} (${formatRange(conflict.conflictStart, conflict.conflictEnd)}).`
      )
      return
    }

    onUpdateAssignmentDates?.(assignItem.id, '', '')
    setScheduleModal(null)
  }

  const handleSaveTilokEdit = (e) => {
    e.preventDefault()
    if (!editingTilok?.nama?.trim()) return
    onEditTilok?.({
      ...editingTilok,
      nama: editingTilok.nama.trim(),
      kapasitas_pc: Math.max(10, Number(editingTilok.kapasitas_pc || 50)),
    })
    setEditingTilok(null)
  }

  const pickerCandidates = useMemo(() => {
    if (!pickerCell) return []
    const q = pickerSearch.trim().toLowerCase()
    return eligiblePool.filter((p) => {
      if (pickerTimKerja !== 'Semua Tim Kerja' && p.tim_kerja !== pickerTimKerja) return false
      if (q) {
        const hay = `${p.nama} ${p.nip} ${p.tim_kerja} ${p.domisili_kota}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [pickerCell, eligiblePool, pickerSearch, pickerTimKerja])

  const searchLower = boardSearch.trim().toLowerCase()

  return (
    <div className="space-y-3.5">
      {/* Board Quick Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={boardSearch}
            onChange={(e) => setBoardSearch(e.target.value)}
            placeholder="Cari tilok, nama petugas, atau NIP..."
            className="w-full h-10 pl-10 pr-8 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 text-[13px] sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
          />
          {boardSearch && (
            <button
              type="button"
              onClick={() => setBoardSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 gap-1">
          {[
            { id: 'ALL', label: `Semua (${allUnits.length})` },
            { id: 'OPEN', label: 'Belum Penuh' },
            { id: 'FULL', label: 'Sudah Penuh' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQuotaFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                quotaFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Readiness Summary Strip */}
      {readinessSummary.totalUnits > 0 && (
        <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Terpetakan
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {readinessSummary.totalFilled}
                  <span className="text-slate-400 dark:text-slate-500 font-semibold">
                    {' '}
                    / {readinessSummary.totalTarget}
                  </span>
                </span>
                <div className="w-24 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      readinessSummary.pct === 100 ? 'bg-emerald-500' : 'bg-[#175CD3]'
                    }`}
                    style={{ width: `${readinessSummary.pct}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-[#175CD3] dark:text-blue-400 tabular-nums">
                  {readinessSummary.pct}%
                </span>
              </div>
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Tilok Lengkap</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
                {readinessSummary.fullUnits} / {readinessSummary.totalUnits}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Sisa Kebutuhan:</span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold tabular-nums">
              {readinessSummary.missingByRole.Koordinator} Koor
            </span>
            <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-300 font-bold tabular-nums">
              {readinessSummary.missingByRole.IT} IT
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
              {readinessSummary.missingByRole.Pengawas} Pengawas
            </span>
          </div>
        </div>
      )}

      {/* Kanban Matrix Table */}
      <div data-tour="tour-kanban-matrix" className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
        <div
          ref={scrollContainerRef}
          onMouseDown={handlePanMouseDown}
          onMouseMove={handlePanMouseMove}
          onMouseUp={stopPanning}
          onMouseLeave={stopPanning}
          className={`overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${isPanning ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/60 dark:border-slate-800/60">
                <th className="sticky left-0 z-20 min-w-[115px] w-[115px] sm:min-w-[170px] sm:w-[170px] bg-slate-50 dark:bg-slate-900 py-3.5 px-3 sm:px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200/60 dark:border-slate-800/60">
                  Jabatan Tim
                </th>
                {visibleUnits.length === 0 ? (
                  <th className="py-6 px-6 text-xs font-medium text-slate-500">
                    Tidak ada titik lokasi / jadwal yang sesuai filter.
                  </th>
                ) : (
                  visibleUnits.map((unit) => {
                    const { tilok } = unit
                    const quotas = calcTilokQuotas(tilok.kapasitas_pc)
                    const totalTarget = quotas.total()
                    const totalFilled = getUnitAssignments(unit).length
                    const isTilokFull = totalFilled >= totalTarget

                    const pctTilok =
                      totalTarget > 0 ? Math.min(100, Math.round((totalFilled / totalTarget) * 100)) : 0
                    const isLuarKota = tilok.lokasi_kategori === 'Luar Kota'

                    return (
                      <th
                        key={unit.unitId}
                        className={`group/th min-w-[276px] w-[276px] py-3.5 px-4 align-top border-r border-slate-200/60 dark:border-slate-800/60 last:border-r-0 border-t-[3px] ${
                          isTilokFull
                            ? 'border-t-emerald-500'
                            : totalFilled > 0
                              ? 'border-t-[#175CD3]'
                              : 'border-t-slate-300 dark:border-t-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 min-h-[40px]">
                          <div className="min-w-0">
                            <div
                              className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2"
                              title={unit.title}
                            >
                              {unit.title}
                            </div>
                            {unit.subtitle && (
                              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {unit.subtitle}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 opacity-0 group-hover/th:opacity-100 transition-opacity shrink-0">
                            {mode === 'PER_TILOK' && (
                              <button
                                type="button"
                                onClick={() => openAddTeamModal(tilok)}
                                className="px-1.5 py-0.5 rounded-md text-xs font-bold text-[#175CD3] dark:text-blue-400 hover:bg-blue-50/70 dark:hover:bg-blue-950/40 cursor-pointer"
                                title="Tambah Tim / Gelombang di Tilok ini"
                              >
                                + Tim
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenTilokRekap?.(tilok)}
                              className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 cursor-pointer"
                              title="Lihat rekap harian"
                            >
                              <BarChart3 className="w-3.5 h-3.5" />
                            </button>
                            {unit.isFirstTeamOfTilok && mode === 'PER_TILOK' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingTilok({ ...tilok })}
                                  className="p-1 rounded-md text-slate-400 hover:text-[#175CD3] hover:bg-blue-50/70 dark:hover:bg-blue-950/40 cursor-pointer"
                                  title="Edit tilok"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingTilok(tilok)}
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50/70 dark:hover:bg-rose-950/40 cursor-pointer"
                                  title="Hapus tilok"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {!unit.isFirstTeamOfTilok && mode === 'PER_TILOK' && unit.team && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingTeam({
                                      ...unit.team,
                                      tilokNama: tilok.nama,
                                    })
                                  }
                                  className="p-1 rounded-md text-slate-400 hover:text-[#175CD3] hover:bg-blue-50/70 dark:hover:bg-blue-950/40 cursor-pointer"
                                  title={`Edit ${unit.timLabel}`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeletingTeam({
                                      ...unit.team,
                                      tilokNama: tilok.nama,
                                    })
                                  }
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50/70 dark:hover:bg-rose-950/40 cursor-pointer"
                                  title={`Hapus ${unit.timLabel}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mt-2 text-xs font-semibold">
                          {(mode === 'PER_SESI_INSTANSI' || unit.hasMultiTeams) && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#175CD3] dark:text-blue-300 font-bold">
                              {unit.timLabel}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                              isLuarKota
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {isLuarKota ? 'Luar Kota' : 'Dalam Kota'}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {tilok.kapasitas_pc} PC • {formatRange(unit.startDate, unit.endDate)}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-700/80 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isTilokFull ? 'bg-emerald-500' : 'bg-[#175CD3]'
                              }`}
                              style={{ width: `${pctTilok}%` }}
                            />
                          </div>
                          <span
                            className={`text-xs font-bold tabular-nums ${
                              isTilokFull
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {totalFilled}/{totalTarget}
                          </span>
                        </div>
                      </th>
                    )
                  })
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
              {ROLE_LIST.map((role) => {
                const roleAccent = ROLE_ACCENT[role] || ROLE_ACCENT.Pengawas
                return (
                <tr key={role} className="align-top">
                  <td
                    className={`sticky left-0 z-10 bg-white dark:bg-slate-900 py-4 px-5 border-r border-slate-200/60 dark:border-slate-800/60 ${roleAccent.borderLeft}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${roleAccent.dot}`} />
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {role}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 pl-4">
                      {role === 'Koordinator' && 'Maks. 1 / Tilok'}
                      {role === 'IT' && 'Rasio 1 : 50 PC'}
                      {role === 'Pengawas' && 'Rasio 1 : 25 PC'}
                    </div>
                  </td>

                  {visibleUnits.map((unit) => {
                    const { tilok } = unit
                    const quotas = calcTilokQuotas(tilok.kapasitas_pc)
                    const target = quotas[role]
                    const cellAssignments = getUnitAssignments(unit).filter((a) => a.role === role)
                    const cellKey = `${role}::${unit.unitId}`
                    const isOver = dragOverCell === cellKey
                    const isFull = cellAssignments.length >= target

                    return (
                      <td
                        key={cellKey}
                        onDragOver={(e) => {
                          e.preventDefault()
                          if (dragOverCell !== cellKey) setDragOverCell(cellKey)
                        }}
                        onDragLeave={() => {
                          if (dragOverCell === cellKey) setDragOverCell(null)
                        }}
                        onDrop={(e) => handleDropOnCell(e, role, unit)}
                        className={`p-3.5 border-r border-slate-200/60 dark:border-slate-800/60 last:border-r-0 transition-colors ${
                          isOver
                            ? isFull
                              ? 'bg-rose-50/50 dark:bg-rose-950/20'
                              : 'bg-blue-50/50 dark:bg-blue-950/20'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${
                              isFull
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : cellAssignments.length > 0
                                  ? roleAccent.pill
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {cellAssignments.length} / {target}
                          </span>

                          {isFull ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                              Penuh
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openPickerModal(role, unit)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50/70 hover:bg-blue-100/80 dark:bg-blue-950/30 dark:hover:bg-blue-950/60 text-xs font-bold text-[#175CD3] dark:text-blue-400 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Tambah</span>
                            </button>
                          )}
                        </div>

                        <div className="space-y-2 min-h-[60px]">
                          {cellAssignments.length === 0 && (
                            <button
                              type="button"
                              onClick={() => openPickerModal(role, unit)}
                              className="w-full py-3.5 px-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/80 hover:border-[#175CD3]/50 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 text-xs font-medium text-slate-400 dark:text-slate-500 hover:text-[#175CD3] dark:hover:text-blue-400 transition-all text-center cursor-pointer"
                            >
                              + Pilih atau tarik {role}
                            </button>
                          )}
                          {cellAssignments.map((assignItem) => {
                            const peg = pegawaiMap.get(assignItem.nip)
                            if (!peg) return null

                            const hasCustomDate = Boolean(
                              assignItem.tugas_mulai || assignItem.tugas_selesai
                            )
                            const mismatchArea =
                              tilok.lokasi_kategori === 'Luar Kota' &&
                              peg.status_tugas === 'Hanya Dalam Kota'
                            const isHighlighted =
                              searchLower &&
                              `${peg.nama} ${peg.nip}`.toLowerCase().includes(searchLower)

                            return (
                              <div
                                key={assignItem.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, assignItem.id)}
                                className={`group rounded-xl border px-3 py-2.5 transition-all cursor-grab active:cursor-grabbing ${
                                  mismatchArea
                                    ? 'border-rose-200 bg-rose-50/50 dark:border-rose-800/70 dark:bg-rose-950/20'
                                    : isHighlighted
                                      ? 'border-[#175CD3] bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-[#175CD3]/30'
                                      : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:border-[#175CD3]/40 hover:shadow-sm shadow-2xs'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openScheduleEditor(assignItem, peg, tilok)}
                                    className="text-left min-w-0 flex-1 flex items-start gap-2.5 cursor-pointer group/name"
                                    title="Klik untuk ubah jadwal tugas"
                                  >
                                    <span
                                      className={`w-7 h-7 rounded-full ${roleAccent.avatar} text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5`}
                                    >
                                      {getCardInitials(peg.nama)}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="text-[13px] font-bold text-slate-900 dark:text-white group-hover/name:text-[#175CD3] dark:group-hover/name:text-blue-400 truncate whitespace-nowrap leading-snug">
                                        {peg.nama}
                                      </div>
                                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate whitespace-nowrap tabular-nums">
                                        {peg.domisili_kota || peg.tim_kerja || `NIP. ${peg.nip}`}
                                      </div>
                                    </div>
                                  </button>

                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => onOpenMutation?.(assignItem)}
                                      className="p-1 rounded-lg opacity-60 group-hover:opacity-100 text-slate-400 hover:text-[#175CD3] hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                                      title="Mutasi / Ganti Petugas"
                                    >
                                      <ArrowLeftRight className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveAssignment?.(assignItem.id)}
                                      className="p-1 rounded-lg opacity-60 group-hover:opacity-100 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                      title="Keluarkan petugas"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {(hasCustomDate || mismatchArea) && (
                                  <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-1.5">
                                    {hasCustomDate && (
                                      <button
                                        type="button"
                                        onClick={() => openScheduleEditor(assignItem, peg, tilok)}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#175CD3] dark:text-blue-400 cursor-pointer"
                                      >
                                        <Calendar className="w-3 h-3" />
                                        <span>
                                          {formatRange(
                                            assignItem.tugas_mulai || tilok.tanggal_mulai,
                                            assignItem.tugas_selesai || tilok.tanggal_selesai
                                          )}
                                        </span>
                                      </button>
                                    )}

                                    {mismatchArea && (
                                      <div className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 font-semibold">
                                        <AlertTriangle className="w-3 h-3 shrink-0" />
                                        <span>Hanya Dalam Kota</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </td>
                    )
                  })}
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Pick Petugas + Date Range */}
      {pickerCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Tambah {pickerCell.role} — {pickerCell.tilok.nama}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Jadwal otomatis mengikuti tilok, atau sesuaikan tanggal di bawah sebelum memilih petugas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerCell(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tanggal Mulai Tugas
                </label>
                <input
                  type="date"
                  value={pickerStartDate}
                  onChange={(e) => setPickerStartDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tanggal Selesai Tugas
                </label>
                <input
                  type="date"
                  value={pickerEndDate}
                  onChange={(e) => setPickerEndDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Cari nama atau NIP..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#175CD3]"
                />
              </div>
              <div className="w-full sm:w-56">
                <SearchableSelect
                  compact
                  isClearable={false}
                  options={TIM_KERJA_OPTIONS}
                  value={pickerTimKerja}
                  onChange={(val) => setPickerTimKerja(String(val || 'Semua Tim Kerja'))}
                  placeholder="Pilih Tim Kerja..."
                />
              </div>
            </div>

            <div className="px-5 py-2 max-h-72 overflow-y-auto clean-scrollbar divide-y divide-slate-100 dark:divide-slate-800">
              {pickerCandidates.map((peg) => {
                const conflict = findAssignmentConflict({
                  nip: peg.nip,
                  tilokId: pickerCell.tilok.id,
                  timId: mode === 'PER_TILOK' ? pickerCell.unit?.unitId : null,
                  slotId: mode === 'PER_SESI_INSTANSI' ? pickerCell.unit?.unitId : null,
                  sesi: pickerCell.unit?.sesi,
                  startDate: pickerStartDate,
                  endDate: pickerEndDate,
                  assignments: allConflictAssignments,
                  tilokList,
                })
                const otherCount = assignments.filter((a) => a.nip === peg.nip).length

                return (
                  <div
                    key={peg.nip}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                        {peg.nama}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        NIP. {peg.nip} • {peg.tim_kerja}
                      </div>
                      {conflict ? (
                        <div className="text-xs text-rose-600 font-medium mt-0.5">
                          {conflict.type === 'same_tilok' || conflict.type === 'same_slot'
                            ? 'Sudah terdaftar di tim / sesi ini'
                            : `Bentrok: ${conflict.conflictTilokName} (${formatRange(conflict.conflictStart, conflict.conflictEnd)})`}
                        </div>
                      ) : otherCount > 0 ? (
                        <div className="text-xs text-emerald-600 font-medium mt-0.5">
                          Terjadwal di {otherCount} jadwal lain (aman)
                        </div>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(conflict)}
                      onClick={() => {
                        if (pickerStartDate && pickerEndDate && pickerEndDate < pickerStartDate) {
                          toast.error('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
                          return
                        }
                        const isSameAsTilok =
                          pickerStartDate === (pickerCell.unit?.startDate || '') &&
                          pickerEndDate === (pickerCell.unit?.endDate || '')
                        onAssignPegawai?.(
                          peg.nip,
                          pickerCell.tilok.id,
                          pickerCell.role,
                          isSameAsTilok ? '' : pickerStartDate,
                          isSameAsTilok ? '' : pickerEndDate,
                          {
                            timId: mode === 'PER_TILOK' ? pickerCell.unit?.unitId : null,
                            slotId: mode === 'PER_SESI_INSTANSI' ? pickerCell.unit?.unitId : null,
                            sesi: pickerCell.unit?.sesi || null,
                          }
                        )
                        setPickerCell(null)
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                        conflict
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-[#175CD3] hover:bg-[#1249A8] text-white cursor-pointer'
                      }`}
                    >
                      {conflict ? 'Bentrok' : 'Pilih'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Custom Schedule */}
      {scheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <form
            onSubmit={handleSaveSchedule}
            className="w-full max-w-sm rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Jadwal Tugas Petugas
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {scheduleModal.peg.nama} • {scheduleModal.tilok.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                Jadwal default Tilok:{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatRange(
                    scheduleModal.tilok.tanggal_mulai,
                    scheduleModal.tilok.tanggal_selesai
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleResetToTilokSchedule}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Ikuti Jadwal Tilok
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200/80 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Tilok */}
      {editingTilok && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <form
            onSubmit={handleSaveTilokEdit}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Titik Lokasi
              </h3>
              <button
                type="button"
                onClick={() => setEditingTilok(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nama Titik Lokasi
                </label>
                <input
                  type="text"
                  required
                  value={editingTilok.nama}
                  onChange={(e) =>
                    setEditingTilok((prev) => ({ ...prev, nama: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#175CD3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Kapasitas (PC)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    required
                    value={editingTilok.kapasitas_pc}
                    onChange={(e) =>
                      setEditingTilok((prev) => ({ ...prev, kapasitas_pc: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Kategori Lokasi
                  </label>
                  <select
                    value={editingTilok.lokasi_kategori}
                    onChange={(e) =>
                      setEditingTilok((prev) => ({ ...prev, lokasi_kategori: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="Dalam Kota">Dalam Kota</option>
                    <option value="Luar Kota">Luar Kota</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={editingTilok.tanggal_mulai}
                    onChange={(e) =>
                      setEditingTilok((prev) => ({ ...prev, tanggal_mulai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={editingTilok.tanggal_selesai}
                    onChange={(e) =>
                      setEditingTilok((prev) => ({ ...prev, tanggal_selesai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTilok(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/80 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Delete Tilok Confirmation */}
      {deletingTilok && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
            <div className="p-5 space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus Titik Lokasi?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Tilok <span className="font-semibold text-slate-800 dark:text-slate-200">{deletingTilok.nama}</span> beserta seluruh plotting petugas di dalamnya akan dihapus.
              </p>
            </div>
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingTilok(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/80 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTilok?.(deletingTilok.id)
                  setDeletingTilok(null)
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Hapus Tilok
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah Tim / Gelombang */}
      {addTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (
                addTeamModal.tanggal_mulai &&
                addTeamModal.tanggal_selesai &&
                addTeamModal.tanggal_selesai < addTeamModal.tanggal_mulai
              ) {
                toast.error('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
                return
              }
              onAddTeamToTilok?.(addTeamModal.tilok, {
                tim_label: addTeamModal.tim_label.trim() || 'Tim Baru',
                tanggal_mulai: addTeamModal.tanggal_mulai,
                tanggal_selesai: addTeamModal.tanggal_selesai,
              })
              setAddTeamModal(null)
            }}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Tambah Tim — {addTeamModal.tilok.nama}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kapasitas tetap {addTeamModal.tilok.kapasitas_pc} PC. Sesuaikan tanggal jika diperlukan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddTeamModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nama / Label Tim
                </label>
                <input
                  type="text"
                  required
                  value={addTeamModal.tim_label}
                  onChange={(e) =>
                    setAddTeamModal((prev) => ({ ...prev, tim_label: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={addTeamModal.tanggal_mulai}
                    onChange={(e) =>
                      setAddTeamModal((prev) => ({ ...prev, tanggal_mulai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={addTeamModal.tanggal_selesai}
                    onChange={(e) =>
                      setAddTeamModal((prev) => ({ ...prev, tanggal_selesai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddTeamModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-bold cursor-pointer"
              >
                Simpan Tim
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Tim (Tim 2+) */}
      {editingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (
                editingTeam.tanggal_mulai &&
                editingTeam.tanggal_selesai &&
                editingTeam.tanggal_selesai < editingTeam.tanggal_mulai
              ) {
                toast.error('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
                return
              }
              onEditTeam?.({
                id: editingTeam.id,
                tim_label: editingTeam.tim_label.trim() || 'Tim',
                tanggal_mulai: editingTeam.tanggal_mulai,
                tanggal_selesai: editingTeam.tanggal_selesai,
              })
              setEditingTeam(null)
            }}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit {editingTeam.tim_label} — {editingTeam.tilokNama}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbarui label tim atau rentang tanggal pelaksanaan tim ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nama / Label Tim
                </label>
                <input
                  type="text"
                  required
                  value={editingTeam.tim_label}
                  onChange={(e) =>
                    setEditingTeam((prev) => ({ ...prev, tim_label: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={editingTeam.tanggal_mulai}
                    onChange={(e) =>
                      setEditingTeam((prev) => ({ ...prev, tanggal_mulai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={editingTeam.tanggal_selesai}
                    onChange={(e) =>
                      setEditingTeam((prev) => ({ ...prev, tanggal_selesai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-bold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Hapus Tim (Tim 2+) */}
      {deletingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
            <div className="p-5 space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus {deletingTeam.tim_label}?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Gelombang <strong>{deletingTeam.tim_label}</strong> pada{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {deletingTeam.tilokNama}
                </span>{' '}
                beserta plotting petugas di tim ini akan dihapus (Tilok tetap ada).
              </p>
            </div>
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingTeam(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/80 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTeam?.(deletingTeam.id)
                  setDeletingTeam(null)
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Hapus Tim
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
