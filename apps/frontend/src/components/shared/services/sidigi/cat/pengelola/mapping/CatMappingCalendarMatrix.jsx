import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import { ROLE_LIST, ROLE_META } from './mappingMockData'

const MONTH_OPTIONS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
]

const SHORT_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

const ROLE_AVATAR_TONE = {
  Koordinator: 'bg-amber-500 text-white',
  IT: 'bg-[#175CD3] text-white',
  Pengawas: 'bg-emerald-600 text-white',
  'Petugas registrasi': 'bg-sky-600 text-white',
  'Pemeriksa berkas': 'bg-violet-600 text-white',
  'Petugas body checking': 'bg-rose-600 text-white',
  'Petugas keamanan internal': 'bg-orange-600 text-white',
  'Petugas penitipan barang': 'bg-teal-600 text-white',
  'Petugas kebersihan': 'bg-indigo-600 text-white',
}

function getCalInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
}

function toYmd(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function buildEmployeeMonthSegments(assignmentsForNip, tilokMap, year, month, daysInMonth) {
  const monthStart = toYmd(year, month, 1)
  const monthEnd = toYmd(year, month, daysInMonth)

  const clamped = assignmentsForNip
    .map((a) => {
      const tilok = tilokMap.get(a.tilok_id)
      if (!tilok) return null
      const rawStart = String(a.tugas_mulai || tilok.tanggal_mulai || '').slice(0, 10)
      const rawEnd = String(a.tugas_selesai || tilok.tanggal_selesai || rawStart).slice(0, 10)
      if (!rawStart) return null
      if (rawEnd < monthStart || rawStart > monthEnd) return null
      const effStart = rawStart < monthStart ? monthStart : rawStart
      const effEnd = rawEnd > monthEnd ? monthEnd : rawEnd
      const startDay = Number(effStart.slice(8, 10))
      const endDay = Number(effEnd.slice(8, 10))
      if (!startDay || !endDay || endDay < startDay) return null
      return {
        ...a,
        tilokNama: tilok.nama,
        clampedStart: startDay,
        clampedEnd: endDay,
      }
    })
    .filter(Boolean)

  if (clamped.length === 0) {
    return Array.from({ length: daysInMonth }, (_, i) => ({
      startDay: i + 1,
      endDay: i + 1,
      colSpan: 1,
      items: [],
    }))
  }

  const cutSet = new Set([1, daysInMonth + 1])
  clamped.forEach((c) => {
    cutSet.add(c.clampedStart)
    cutSet.add(c.clampedEnd + 1)
  })
  const cuts = Array.from(cutSet).sort((a, b) => a - b)

  const segments = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const segStart = cuts[i]
    const segEnd = cuts[i + 1] - 1
    if (segStart > segEnd) continue

    const covering = clamped.filter((c) => c.clampedStart <= segStart && c.clampedEnd >= segEnd)
    if (covering.length === 0) {
      for (let d = segStart; d <= segEnd; d++) {
        segments.push({ startDay: d, endDay: d, colSpan: 1, items: [] })
      }
    } else {
      segments.push({
        startDay: segStart,
        endDay: segEnd,
        colSpan: segEnd - segStart + 1,
        items: covering,
      })
    }
  }
  return segments
}

export function CatMappingCalendarMatrix({
  mode = 'PER_TILOK',
  tilokList = [],
  tilokTeams = [],
  udinSlots = [],
  pegawaiList = [],
  assignments = [],
}) {
  const [selectedYear, setSelectedYear] = useState(2026)
  const [selectedMonth, setSelectedMonth] = useState(11)
  const [search, setSearch] = useState('')
  const [filterTimKerja, setFilterTimKerja] = useState('Semua Tim Kerja')
  const [filterJabatan, setFilterJabatan] = useState('ALL')

  const daysInMonth = useMemo(
    () => new Date(selectedYear, selectedMonth, 0).getDate(),
    [selectedYear, selectedMonth]
  )

  const today = new Date()
  const todayYear = today.getFullYear()
  const todayMonth = today.getMonth() + 1
  const todayDay = today.getDate()

  const dayHeaders = useMemo(() => {
    const arr = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(selectedYear, selectedMonth - 1, d).getDay()
      arr.push({
        day: d,
        dayName: SHORT_DAYS[dow],
        isWeekend: dow === 0 || dow === 6,
        isToday: selectedYear === todayYear && selectedMonth === todayMonth && d === todayDay,
      })
    }
    return arr
  }, [selectedYear, selectedMonth, daysInMonth, todayYear, todayMonth, todayDay])

  const teamMap = useMemo(() => {
    const map = new Map()
    tilokTeams.forEach((t) => map.set(t.id, t))
    return map
  }, [tilokTeams])

  const slotMap = useMemo(() => {
    const map = new Map()
    udinSlots.forEach((s) => map.set(s.id, s))
    return map
  }, [udinSlots])

  const multiTeamTilokIds = useMemo(() => {
    const counts = new Map()
    tilokTeams.forEach((t) => counts.set(t.tilok_id, (counts.get(t.tilok_id) || 0) + 1))
    return new Set(Array.from(counts.entries()).filter(([, c]) => c > 1).map(([id]) => id))
  }, [tilokTeams])

  const tilokMap = useMemo(() => {
    const map = new Map()
    tilokList.forEach((t) => map.set(t.id, t))
    return map
  }, [tilokList])

  const timKerjaOptions = useMemo(() => {
    const set = new Set()
    pegawaiList.forEach((p) => {
      if (p.tim_kerja) set.add(p.tim_kerja)
    })
    return ['Semua Tim Kerja', ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [pegawaiList])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return pegawaiList
      .filter((p) => p.status_verifikasi === 'approved')
      .filter((p) => {
        if (filterTimKerja !== 'Semua Tim Kerja' && p.tim_kerja !== filterTimKerja) return false
        if (filterJabatan !== 'ALL') {
          const jf = p.jabatan_final || ''
          if (filterJabatan === 'NONE') {
            if (jf !== '') return false
          } else if (jf !== filterJabatan) {
            return false
          }
        }
        if (q) {
          const hay = `${p.nama} ${p.nip} ${p.tim_kerja} ${p.jabatan_final || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
  }, [pegawaiList, filterTimKerja, filterJabatan, search])

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12)
      setSelectedYear((y) => y - 1)
    } else {
      setSelectedMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1)
      setSelectedYear((y) => y + 1)
    } else {
      setSelectedMonth((m) => m + 1)
    }
  }

  return (
    <div className="space-y-3.5">
      {/* Unified Toolbar (Matching Kanban Board Toolbar) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIP..."
              className="w-full h-10 pl-10 pr-8 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 text-[13px] sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-56">
            <SearchableSelect
              isClearable={false}
              options={timKerjaOptions}
              value={filterTimKerja}
              onChange={(val) => setFilterTimKerja(String(val || 'Semua Tim Kerja'))}
              placeholder="Pilih Tim Kerja..."
            />
          </div>

          <div className="w-full sm:w-44">
            <SearchableSelect
              isClearable={false}
              options={[
                { value: 'ALL', label: 'Semua Jabatan' },
                ...ROLE_LIST.map((r) => ({ value: r, label: r })),
                { value: 'NONE', label: 'Belum Diatur' },
              ]}
              value={filterJabatan}
              onChange={(val) => setFilterJabatan(String(val || 'ALL'))}
              placeholder="Pilih Jabatan..."
            />
          </div>
        </div>

        {/* Month / Year Switcher */}
        <div className="flex items-center self-start lg:self-auto">
          <div className="inline-flex items-center gap-1 h-10 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 shadow-2xs">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-36">
              <SearchableSelect
                compact
                isClearable={false}
                options={MONTH_OPTIONS.map((m) => ({ value: String(m.value), label: m.label }))}
                value={String(selectedMonth)}
                onChange={(val) => setSelectedMonth(Number(val || selectedMonth))}
                placeholder="Pilih bulan"
              />
            </div>
            <span className="text-[13px] sm:text-sm font-bold text-slate-500 pr-1.5 tabular-nums">
              {selectedYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Role & Today Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300 font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Koordinator</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#175CD3]" />
            <span>IT</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <span>Pengawas</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#175CD3]" />
            <span>Hari Ini</span>
          </span>
        </div>
        <span className="text-slate-500 dark:text-slate-400 font-medium">
          Menampilkan {filteredRows.length} petugas
        </span>
      </div>

      {/* Calendar Matrix Table (Fixed Sticky Header + Vertical & Horizontal Scroll) */}
      <div data-tour="tour-schedule-calendar" className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
        <div className="max-h-[calc(100dvh-290px)] min-h-[380px] overflow-auto clean-scrollbar">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-20">
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/60 dark:border-slate-800/60">
                <th className="sticky top-0 left-0 z-30 min-w-[160px] max-w-[160px] w-[160px] sm:min-w-[230px] sm:max-w-[230px] sm:w-[230px] lg:min-w-[270px] lg:max-w-[270px] lg:w-[270px] bg-slate-50 dark:bg-slate-900 py-3 px-3 sm:px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200/60 dark:border-slate-800/60">
                  Pegawai
                </th>
                {dayHeaders.map((dh) => (
                  <th
                    key={dh.day}
                    className={`min-w-[44px] py-2.5 px-1.5 text-center border-r border-slate-100 dark:border-slate-800/50 last:border-r-0 relative ${
                      dh.isToday
                        ? 'bg-blue-50 dark:bg-slate-800 text-[#175CD3] dark:text-blue-300'
                        : dh.isWeekend
                          ? 'bg-rose-50 dark:bg-slate-800 text-rose-600 dark:text-rose-400'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                    title={dh.isToday ? 'Hari Ini' : undefined}
                  >
                    {dh.isToday && (
                      <span className="absolute top-0 left-0 right-0 h-0.5 bg-[#175CD3]" />
                    )}
                    <div className="text-xs font-bold opacity-85">{dh.dayName}</div>
                    <div className="text-xs font-extrabold mt-0.5">{dh.day}</div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={daysInMonth + 1} className="py-12 text-center text-[13px] sm:text-sm text-slate-500">
                    Belum ada data pegawai terverifikasi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((peg) => {
                  const pegAssignments = assignments
                    .filter((a) => a.nip === peg.nip)
                    .map((a) => {
                      const baseTilok = tilokMap.get(a.tilok_id)
                      if (mode === 'PER_SESI_INSTANSI' && a.slot_id) {
                        const slot = slotMap.get(a.slot_id)
                        return {
                          ...a,
                          displayLabel: slot
                            ? `S${slot.sesi} • ${slot.instansi_nama.replace('Pemerintah ', '')}`
                            : baseTilok?.nama || a.tilok_id,
                        }
                      }
                      const team = a.tim_id ? teamMap.get(a.tim_id) : null
                      const hasMulti = multiTeamTilokIds.has(a.tilok_id)
                      return {
                        ...a,
                        displayLabel:
                          hasMulti && team
                            ? `${baseTilok?.nama || a.tilok_id} • ${team.tim_label}`
                            : baseTilok?.nama || a.tilok_id,
                      }
                    })
                  const segments = buildEmployeeMonthSegments(
                    pegAssignments,
                    tilokMap,
                    selectedYear,
                    selectedMonth,
                    daysInMonth
                  )
                  const role = ROLE_META[peg.jabatan_final] || ROLE_META.Pengawas
                  const avatarTone = ROLE_AVATAR_TONE[peg.jabatan_final] || ROLE_AVATAR_TONE.Pengawas

                  return (
                    <tr
                      key={peg.nip}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                    >
                      <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2 px-4 border-r border-slate-200/60 dark:border-slate-800/60">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarTone}`}
                            >
                              {getCalInitials(peg.nama)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold text-slate-900 dark:text-white truncate max-w-[160px] leading-tight">
                                {peg.nama}
                              </div>
                              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-tight mt-0.5 tabular-nums">
                                NIP. {peg.nip}
                              </div>
                            </div>
                          </div>
                          {peg.jabatan_final && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-bold border shrink-0 ${role.badgeClass}`}
                            >
                              {role.short}
                            </span>
                          )}
                        </div>
                      </td>

                      {segments.map((seg) => {
                        if (!seg.items || seg.items.length === 0) {
                          const dh = dayHeaders[seg.startDay - 1]
                          return (
                            <td
                              key={`empty-${peg.nip}-${seg.startDay}`}
                              className={`border-r border-slate-100 dark:border-slate-800/50 last:border-r-0 ${
                                dh?.isToday
                                  ? 'bg-blue-50/30 dark:bg-blue-950/20'
                                  : dh?.isWeekend
                                    ? 'bg-rose-50/20 dark:bg-rose-950/10'
                                    : ''
                              }`}
                            />
                          )
                        }

                        return (
                          <td
                            key={`task-${peg.nip}-${seg.startDay}`}
                            colSpan={seg.colSpan}
                            className="p-1 border-r border-slate-100 dark:border-slate-800/50 last:border-r-0 space-y-0.5"
                          >
                            {seg.items.map((item) => {
                              const itemRole = ROLE_META[item.role] || ROLE_META.Pengawas
                              const orig = pegAssignments.find((pa) => pa.id === item.id)
                              const label = orig?.displayLabel || item.tilokNama
                              return (
                                <div
                                  key={item.id}
                                  title={`${label} (${item.role})`}
                                  className={`px-2 py-0.5 rounded-md text-xs leading-snug font-bold border shadow-2xs truncate ${itemRole.blockClass}`}
                                >
                                  {label}
                                </div>
                              )
                            })}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Legend */}
        <div className="px-4 py-3 border-t border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-800/20 flex items-center justify-end gap-4 text-xs text-slate-600 dark:text-slate-300 font-medium">
          {Object.values(ROLE_META).map((r) => (
            <span key={r.label} className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${r.dotClass}`} />
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
