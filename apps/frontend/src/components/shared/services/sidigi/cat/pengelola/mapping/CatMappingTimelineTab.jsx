import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import { calcTilokQuotas, computeAutoTilokStatus } from './mappingMockData'

const STATUS_BAR_TONES = {
  akan_datang: 'bg-slate-600 dark:bg-slate-700',
  persiapan: 'bg-amber-500',
  berjalan: 'bg-[#175CD3]',
  selesai: 'bg-emerald-600',
}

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

function toYmd(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function getTilokMonthSpan(tilok, year, month, daysInMonth) {
  const monthStart = toYmd(year, month, 1)
  const monthEnd = toYmd(year, month, daysInMonth)
  const rawStart = String(tilok.tanggal_mulai || '').slice(0, 10)
  const rawEnd = String(tilok.tanggal_selesai || rawStart).slice(0, 10)

  if (!rawStart || rawEnd < monthStart || rawStart > monthEnd) {
    return null
  }

  const effStart = rawStart < monthStart ? monthStart : rawStart
  const effEnd = rawEnd > monthEnd ? monthEnd : rawEnd
  const startDay = Number(effStart.slice(8, 10))
  const endDay = Number(effEnd.slice(8, 10))
  if (!startDay || !endDay || endDay < startDay) return null

  return {
    startDay,
    endDay,
    colSpan: endDay - startDay + 1,
  }
}

export function CatMappingTimelineTab({
  mode = 'PER_TILOK',
  tilokList = [],
  tilokTeams = [],
  udinSlots = [],
  assignments = [],
  onOpenTilokRekap,
}) {
  const [selectedYear, setSelectedYear] = useState(2026)
  const [selectedMonth, setSelectedMonth] = useState(11)
  const [search, setSearch] = useState('')
  const [lokasiFilter, setLokasiFilter] = useState('ALL')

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

  const filteredTiloks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...tilokList]
      .filter((t) => {
        if (lokasiFilter !== 'ALL' && t.lokasi_kategori !== lokasiFilter) return false
        if (q && !`${t.nama} ${t.kota || ''}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => String(a.tanggal_mulai || '').localeCompare(String(b.tanggal_mulai || '')))
  }, [tilokList, lokasiFilter, search])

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
      {/* Toolbar */}
      <div data-tour="tour-timeline-filter" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama tilok..."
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

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 gap-1">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'Dalam Kota', label: 'Dalam Kota' },
              { id: 'Luar Kota', label: 'Luar Kota' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLokasiFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  lokasiFilter === item.id
                    ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center self-start lg:self-auto">
          <div className="inline-flex items-center gap-1 h-10 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 shadow-2xs">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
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
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Timeline Table */}
      <div data-tour="tour-timeline-table" className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto clean-scrollbar">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/60 dark:border-slate-800/60">
                <th className="sticky left-0 z-20 min-w-[160px] max-w-[160px] w-[160px] sm:min-w-[230px] sm:max-w-[230px] sm:w-[230px] lg:min-w-[270px] lg:max-w-[270px] lg:w-[270px] bg-slate-50 dark:bg-slate-900 py-3 px-3 sm:px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200/60 dark:border-slate-800/60">
                  Titik Lokasi
                </th>
                {dayHeaders.map((dh) => (
                  <th
                    key={dh.day}
                    className={`min-w-[44px] py-2.5 px-1.5 text-center border-r border-slate-100 dark:border-slate-800/50 last:border-r-0 relative ${
                      dh.isToday
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-300'
                        : dh.isWeekend
                          ? 'bg-rose-50/40 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-300'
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
              {filteredTiloks.length === 0 ? (
                <tr>
                  <td colSpan={daysInMonth + 1} className="py-12 text-center text-[13px] sm:text-sm text-slate-500">
                    Tidak ada titik lokasi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredTiloks.map((tilok) => {
                  if (mode === 'PER_SESI_INSTANSI') {
                    const slotsForTilok = udinSlots.filter((s) => s.tilok_id === tilok.id)
                    const slotsByDay = new Map()
                    slotsForTilok.forEach((s) => {
                      const dStr = String(s.tanggal || '')
                      if (!dStr.startsWith(`${selectedYear}-${String(selectedMonth).padStart(2, '0')}`)) return
                      const dayNum = Number(dStr.slice(8, 10))
                      if (!slotsByDay.has(dayNum)) slotsByDay.set(dayNum, [])
                      slotsByDay.get(dayNum).push(s)
                    })

                    return (
                      <tr
                        key={tilok.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                      >
                        <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 px-4 border-r border-slate-200/60 dark:border-slate-800/60">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenTilokRekap?.(tilok)}
                              className="text-[13px] font-semibold text-slate-900 dark:text-white hover:text-[#175CD3] dark:hover:text-blue-400 truncate max-w-[185px] text-left cursor-pointer"
                            >
                              {tilok.nama}
                            </button>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold shrink-0">
                              {tilok.kapasitas_pc} PC
                            </span>
                          </div>
                        </td>
                        {dayHeaders.map((dh) => {
                          const daySlots = slotsByDay.get(dh.day) || []
                          return (
                            <td
                              key={`udin-${tilok.id}-${dh.day}`}
                              className={`p-1 border-r border-slate-100 dark:border-slate-800/50 last:border-r-0 align-top ${
                                dh.isToday
                                  ? 'bg-blue-50/30 dark:bg-blue-950/20'
                                  : dh.isWeekend
                                    ? 'bg-rose-50/20 dark:bg-rose-950/10'
                                    : ''
                              }`}
                            >
                              {daySlots.length > 0 && (
                                <div className="space-y-1 min-w-[115px]">
                                  {daySlots.map((sl) => (
                                    <div
                                      key={sl.id}
                                      title={`Sesi ${sl.sesi} (${sl.jam_mulai}-${sl.jam_selesai}) • ${sl.instansi_nama}`}
                                      className="px-1.5 py-0.5 rounded bg-[#175CD3] text-white text-xs font-bold truncate"
                                    >
                                      S{sl.sesi}: {sl.instansi_nama.replace('Pemerintah ', '')}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    )
                  }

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
                          },
                        ]

                  return activeTeams.map((team, tIdx) => {
                    const quotas = calcTilokQuotas(tilok.kapasitas_pc)
                    const totalTarget = quotas.total()
                    const totalFilled = assignments.filter(
                      (a) =>
                        a.tilok_id === tilok.id &&
                        (!a.tim_id || a.tim_id === team.id)
                    ).length
                    const isFull = totalFilled >= totalTarget
                    const autoStatus = computeAutoTilokStatus(tilok)
                    const barTone = isFull ? 'bg-emerald-600' : (STATUS_BAR_TONES[autoStatus] || 'bg-[#175CD3]')
                    const isLuarKota = tilok.lokasi_kategori === 'Luar Kota'
                    const span = getTilokMonthSpan(
                      {
                        tanggal_mulai: team.tanggal_mulai || tilok.tanggal_mulai,
                        tanggal_selesai: team.tanggal_selesai || tilok.tanggal_selesai,
                      },
                      selectedYear,
                      selectedMonth,
                      daysInMonth
                    )

                    const cells = []
                    if (!span) {
                      for (let d = 1; d <= daysInMonth; d++) {
                        cells.push({ type: 'empty', day: d })
                      }
                    } else {
                      for (let d = 1; d < span.startDay; d++) {
                        cells.push({ type: 'empty', day: d })
                      }
                      cells.push({
                        type: 'bar',
                        day: span.startDay,
                        colSpan: span.colSpan,
                      })
                      for (let d = span.endDay + 1; d <= daysInMonth; d++) {
                        cells.push({ type: 'empty', day: d })
                      }
                    }

                    return (
                      <tr
                        key={team.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                      >
                        <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2 px-4 border-r border-slate-200/60 dark:border-slate-800/60">
                          {tIdx === 0 ? (
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenTilokRekap?.(tilok)}
                                  className="text-[13px] font-semibold text-slate-900 dark:text-white hover:text-[#175CD3] dark:hover:text-blue-400 truncate max-w-[170px] block text-left cursor-pointer"
                                  title="Klik untuk lihat rekap harian tilok"
                                >
                                  {tilok.nama}
                                </button>
                                <span
                                  className={`inline-block mt-0.5 text-xs font-medium ${
                                    isLuarKota
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {isLuarKota ? 'Luar Kota' : 'Dalam Kota'}
                                </span>
                              </div>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold shrink-0">
                                {tilok.kapasitas_pc} PC
                              </span>
                            </div>
                          ) : null}
                        </td>

                        {cells.map((cell) => {
                          if (cell.type === 'empty') {
                            const dh = dayHeaders[cell.day - 1]
                            return (
                              <td
                                key={`empty-${team.id}-${cell.day}`}
                                className={`border-r border-slate-100 dark:border-slate-800/50 last:border-r-0 ${
                                  dh?.isToday
                                    ? 'bg-blue-50/40 dark:bg-blue-950/25 border-l-2 border-l-[#175CD3]'
                                    : dh?.isWeekend
                                      ? 'bg-rose-50/20 dark:bg-rose-950/10'
                                      : ''
                                }`}
                              />
                            )
                          }

                          return (
                            <td
                              key={`bar-${team.id}-${cell.day}`}
                              colSpan={cell.colSpan}
                              className="p-1.5 border-r border-slate-100 dark:border-slate-800/50 last:border-r-0"
                            >
                              <button
                                type="button"
                                onClick={() => onOpenTilokRekap?.(tilok)}
                                title={`Klik untuk lihat rekap harian ${tilok.nama}`}
                                className={`w-full px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-2xs truncate flex items-center justify-between gap-2 hover:opacity-95 transition-opacity cursor-pointer ${barTone}`}
                              >
                                <span className="truncate">
                                  {activeTeams.length > 1
                                    ? `${tilok.nama} • ${team.tim_label}`
                                    : tilok.nama}
                                </span>
                                <span className="text-xs font-bold opacity-90 shrink-0 tabular-nums">
                                  {cell.colSpan}h
                                </span>
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-800/20 flex items-center justify-end gap-4 text-xs text-slate-600 dark:text-slate-300 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#175CD3]" />
            Belum Lengkap
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            Lengkap
          </span>
        </div>
      </div>
    </div>
  )
}
