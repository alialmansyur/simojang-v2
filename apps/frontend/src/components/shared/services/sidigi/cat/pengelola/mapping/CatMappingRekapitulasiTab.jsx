import { Fragment, useMemo, useState } from 'react'
import ReactApexChart from 'react-apexcharts'
import {
  Search,
  Download,
  X,
  RotateCcw,
  ArrowUpDown,
  Layers,
  UserCheck,
  UserX,
  CalendarClock,
  Users,
  Award,
  BarChart3,
  Plus,
  Minus,
} from 'lucide-react'
import { DataTable } from '../../../../../../ui/DataTable'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import { exportToXlsx } from '../../../../../../../utils/exportXlsxTable'

function formatDateId(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatPct(part, total) {
  if (!total) return '0%'
  return `${((part / total) * 100).toFixed(1)}%`
}

const PAGE_SIZE = 10

export function CatMappingRekapitulasiTab({ tilokList = [], sessions = [] }) {
  const [selectedTilokId, setSelectedTilokId] = useState('ALL')
  const [selectedInstansi, setSelectedInstansi] = useState('ALL')
  const [selectedDate, setSelectedDate] = useState('ALL')
  const [selectedSesi, setSelectedSesi] = useState('ALL')
  const [petugasFilter, setPetugasFilter] = useState('')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState({ key: 'period_date', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [showCharts, setShowCharts] = useState(true)
  const [expandedIds, setExpandedIds] = useState(() => new Set())

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  const tilokMap = useMemo(
    () => new Map(tilokList.map((t) => [t.id, t])),
    [tilokList]
  )

  const tilokSelectOptions = useMemo(
    () => [
      { value: 'ALL', label: `Semua Tilok (${tilokList.length})` },
      ...tilokList.map((t) => ({ value: t.id, label: t.nama })),
    ],
    [tilokList]
  )

  const instansiOptions = useMemo(() => {
    const set = new Set()
    sessions.forEach((s) => {
      if (selectedTilokId !== 'ALL' && s.tilok_id !== selectedTilokId) return
      if (s.instansi_nama) set.add(s.instansi_nama)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [sessions, selectedTilokId])

  const instansiSelectOptions = useMemo(
    () => [
      { value: 'ALL', label: `Semua Instansi (${instansiOptions.length})` },
      ...instansiOptions.map((inst) => ({ value: inst, label: inst })),
    ],
    [instansiOptions]
  )

  const dateOptions = useMemo(() => {
    const set = new Set()
    sessions.forEach((s) => {
      if (s.period_date) set.add(s.period_date)
    })
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [sessions])

  const dateSelectOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Semua Tanggal' },
      ...dateOptions.map((d) => ({ value: d, label: formatDateId(d) })),
    ],
    [dateOptions]
  )

  const sesiOptions = useMemo(() => {
    const set = new Set()
    sessions.forEach((s) => {
      if (s.sesi !== undefined && s.sesi !== null) set.add(Number(s.sesi))
    })
    return Array.from(set).sort((a, b) => a - b)
  }, [sessions])

  const sesiSelectOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Semua Sesi' },
      ...sesiOptions.map((n) => ({ value: String(n), label: `Sesi ${n}` })),
    ],
    [sesiOptions]
  )

  const hasActiveFilter =
    selectedTilokId !== 'ALL' ||
    selectedInstansi !== 'ALL' ||
    selectedDate !== 'ALL' ||
    selectedSesi !== 'ALL' ||
    petugasFilter.trim() !== '' ||
    search.trim() !== ''

  const resetAllFilters = () => {
    setSelectedTilokId('ALL')
    setSelectedInstansi('ALL')
    setSelectedDate('ALL')
    setSelectedSesi('ALL')
    setPetugasFilter('')
    setSearch('')
    setPage(1)
  }

  const toggleSort = (key) => {
    setPage(1)
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { key, dir: 'desc' }
    )
  }

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase()
    const pq = petugasFilter.trim().toLowerCase()

    return sessions
      .filter((s) => {
        if (selectedTilokId !== 'ALL' && s.tilok_id !== selectedTilokId) return false
        if (selectedInstansi !== 'ALL' && s.instansi_nama !== selectedInstansi) return false
        if (selectedDate !== 'ALL' && s.period_date !== selectedDate) return false
        if (selectedSesi !== 'ALL' && String(s.sesi) !== String(selectedSesi)) return false
        if (pq && !String(s.created_by || '').toLowerCase().includes(pq)) return false
        if (q) {
          const tilokName = tilokMap.get(s.tilok_id)?.nama || ''
          const hay = `${tilokName} ${s.instansi_nama} ${s.created_by} ${s.period_date}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        const dirMul = sortBy.dir === 'asc' ? 1 : -1
        if (sortBy.key === 'period_date') {
          const da = String(a.period_date || '')
          const db = String(b.period_date || '')
          if (da !== db) return da.localeCompare(db) * dirMul
          return (Number(a.sesi || 0) - Number(b.sesi || 0)) * dirMul
        }
        if (sortBy.key === 'hadir') {
          return (Number(a.hadir || 0) - Number(b.hadir || 0)) * dirMul
        }
        if (sortBy.key === 'tidak_hadir') {
          return (Number(a.tidak_hadir || 0) - Number(b.tidak_hadir || 0)) * dirMul
        }
        if (sortBy.key === 'reschedule') {
          return (Number(a.reschedule || 0) - Number(b.reschedule || 0)) * dirMul
        }
        if (sortBy.key === 'total') {
          const ta = Number(a.hadir || 0) + Number(a.tidak_hadir || 0) + Number(a.reschedule || 0)
          const tb = Number(b.hadir || 0) + Number(b.tidak_hadir || 0) + Number(b.reschedule || 0)
          return (ta - tb) * dirMul
        }
        if (sortBy.key === 'nilai_min') {
          return (Number(a.nilai_min || 0) - Number(b.nilai_min || 0)) * dirMul
        }
        if (sortBy.key === 'nilai_max') {
          return (Number(a.nilai_max || 0) - Number(b.nilai_max || 0)) * dirMul
        }
        return 0
      })
  }, [
    sessions,
    selectedTilokId,
    selectedInstansi,
    selectedDate,
    selectedSesi,
    petugasFilter,
    search,
    sortBy,
    tilokMap,
  ])

  const summary = useMemo(() => {
    const base = filteredSessions.reduce(
      (acc, s) => {
        acc.totalSesi += 1
        acc.hadir += Number(s.hadir || 0)
        acc.tidakHadir += Number(s.tidak_hadir || 0)
        acc.reschedule += Number(s.reschedule || 0)
        const minVal = Number(s.nilai_min || 0)
        const maxVal = Number(s.nilai_max || 0)
        if (minVal > 0 && (acc.minScore === 0 || minVal < acc.minScore)) acc.minScore = minVal
        if (maxVal > acc.maxScore) acc.maxScore = maxVal
        return acc
      },
      { totalSesi: 0, hadir: 0, tidakHadir: 0, reschedule: 0, minScore: 0, maxScore: 0 }
    )
    return {
      ...base,
      totalPeserta: base.hadir + base.tidakHadir + base.reschedule,
    }
  }, [filteredSessions])

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedSessions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredSessions.slice(start, start + PAGE_SIZE)
  }, [filteredSessions, safePage])

  const paginationMeta = useMemo(() => {
    const total = filteredSessions.length
    if (total === 0) return null
    const from = (safePage - 1) * PAGE_SIZE + 1
    const to = Math.min(safePage * PAGE_SIZE, total)
    return { page: safePage, totalPages, from, to, total }
  }, [filteredSessions.length, safePage, totalPages])

  const last7DaysStats = useMemo(() => {
    const byDate = new Map()
    filteredSessions.forEach((s) => {
      const d = String(s.period_date || '')
      if (!d) return
      const cur = byDate.get(d) || {
        date: d,
        hadir: 0,
        tidakHadir: 0,
        nilaiMin: 0,
        nilaiMax: 0,
      }
      cur.hadir += Number(s.hadir || 0)
      cur.tidakHadir += Number(s.tidak_hadir || 0)
      const minV = Number(s.nilai_min || 0)
      const maxV = Number(s.nilai_max || 0)
      if (minV > 0 && (cur.nilaiMin === 0 || minV < cur.nilaiMin)) cur.nilaiMin = minV
      if (maxV > cur.nilaiMax) cur.nilaiMax = maxV
      byDate.set(d, cur)
    })
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7)
  }, [filteredSessions])

  const attendanceChart = useMemo(() => {
    const series = [summary.hadir, summary.tidakHadir, summary.reschedule]
    const options = {
      chart: {
        type: 'donut',
        background: 'transparent',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      },
      labels: ['Hadir', 'Tidak Hadir', 'Jadwal Ulang'],
      colors: ['#10B981', '#F43F5E', '#F59E0B'],
      legend: {
        position: 'bottom',
        labels: { colors: isDark ? '#CBD5E1' : '#475569' },
        fontSize: '12px',
        fontWeight: 600,
      },
      dataLabels: {
        enabled: true,
        style: { fontSize: '11px', fontWeight: 700 },
      },
      plotOptions: {
        pie: {
          donut: {
            size: '64%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Total',
                color: isDark ? '#94A3B8' : '#64748B',
                formatter: () => summary.totalPeserta.toLocaleString('id-ID'),
              },
            },
          },
        },
      },
      stroke: { width: 0 },
      noData: {
        text: 'Belum ada data kehadiran (0)',
        align: 'center',
        verticalAlign: 'middle',
        style: {
          color: isDark ? '#64748B' : '#94A3B8',
          fontSize: '12px',
          fontWeight: 600,
          fontFamily: 'Plus Jakarta Sans, sans-serif',
        },
      },
      theme: { mode: isDark ? 'dark' : 'light' },
    }
    return { series, options }
  }, [summary, isDark])

  const scoreChart = useMemo(() => {
    const categories = last7DaysStats.map(
      (d) => formatDateId(d.date).replace(/\s20\d{2}/, '')
    )
    const series = [
      { name: 'Nilai Max', data: last7DaysStats.map((d) => d.nilaiMax) },
      { name: 'Nilai Min', data: last7DaysStats.map((d) => d.nilaiMin) },
    ]
    const options = {
      chart: {
        type: 'bar',
        toolbar: { show: false },
        background: 'transparent',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      },
      colors: ['#175CD3', '#94A3B8'],
      plotOptions: {
        bar: { borderRadius: 4, columnWidth: '52%' },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories,
        labels: {
          style: { colors: isDark ? '#94A3B8' : '#64748B', fontSize: '10px', fontWeight: 600 },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        min: 0,
        ...(last7DaysStats.length === 0 ? { max: 100, tickAmount: 4 } : {}),
        labels: {
          style: { colors: isDark ? '#94A3B8' : '#64748B', fontSize: '11px', fontWeight: 600 },
        },
      },
      noData: {
        text: 'Belum ada data nilai sesi',
        align: 'center',
        verticalAlign: 'middle',
        style: {
          color: isDark ? '#64748B' : '#94A3B8',
          fontSize: '12px',
          fontWeight: 600,
          fontFamily: 'Plus Jakarta Sans, sans-serif',
        },
      },
      grid: {
        borderColor: isDark ? 'rgba(51,65,85,0.4)' : 'rgba(226,232,240,0.8)',
        strokeDashArray: 4,
      },
      legend: {
        position: 'top',
        horizontalAlign: 'right',
        labels: { colors: isDark ? '#CBD5E1' : '#475569' },
        fontSize: '11px',
        fontWeight: 600,
      },
      theme: { mode: isDark ? 'dark' : 'light' },
    }
    return { series, options }
  }, [last7DaysStats, isDark])

  const trendChart = useMemo(() => {
    const categories = last7DaysStats.map(
      (d) => formatDateId(d.date).replace(/\s20\d{2}/, '')
    )
    const series = [
      { name: 'Hadir', data: last7DaysStats.map((d) => d.hadir) },
      { name: 'Tidak Hadir', data: last7DaysStats.map((d) => d.tidakHadir) },
    ]
    const options = {
      chart: {
        type: 'area',
        toolbar: { show: false },
        background: 'transparent',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      },
      colors: ['#10B981', '#F43F5E'],
      stroke: { curve: 'smooth', width: 2.5 },
      fill: {
        type: 'gradient',
        gradient: { opacityFrom: 0.3, opacityTo: 0.03 },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories,
        labels: {
          style: { colors: isDark ? '#94A3B8' : '#64748B', fontSize: '10px', fontWeight: 600 },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        min: 0,
        ...(last7DaysStats.length === 0 ? { max: 100, tickAmount: 4 } : {}),
        labels: {
          style: { colors: isDark ? '#94A3B8' : '#64748B', fontSize: '11px', fontWeight: 600 },
        },
      },
      noData: {
        text: 'Belum ada tren kehadiran',
        align: 'center',
        verticalAlign: 'middle',
        style: {
          color: isDark ? '#64748B' : '#94A3B8',
          fontSize: '12px',
          fontWeight: 600,
          fontFamily: 'Plus Jakarta Sans, sans-serif',
        },
      },
      grid: {
        borderColor: isDark ? 'rgba(51,65,85,0.4)' : 'rgba(226,232,240,0.8)',
        strokeDashArray: 4,
      },
      legend: {
        position: 'top',
        horizontalAlign: 'right',
        labels: { colors: isDark ? '#CBD5E1' : '#475569' },
        fontSize: '11px',
        fontWeight: 600,
      },
      theme: { mode: isDark ? 'dark' : 'light' },
    }
    return { series, options }
  }, [last7DaysStats, isDark])

  const handleExport = () => {
    const rows = filteredSessions.map((s, idx) => {
      const total =
        Number(s.hadir || 0) + Number(s.tidak_hadir || 0) + Number(s.reschedule || 0)
      return {
        No: idx + 1,
        'Titik Lokasi': tilokMap.get(s.tilok_id)?.nama || '-',
        Instansi: s.instansi_nama,
        Tanggal: s.period_date,
        Sesi: `Sesi ${s.sesi}`,
        Hadir: s.hadir,
        'Tidak Hadir': s.tidak_hadir,
        'Jadwal Ulang': s.reschedule,
        Total: total,
        'Nilai Min': s.nilai_min,
        'Nilai Max': s.nilai_max,
        Petugas: s.created_by,
      }
    })
    exportToXlsx({
      filename:
        selectedTilokId === 'ALL'
          ? 'Rekapitulasi_Semua_Tilok.xlsx'
          : `Rekapitulasi_${(tilokMap.get(selectedTilokId)?.nama || 'Tilok').replace(/\s+/g, '_')}.xlsx`,
      sheetName: 'Rekapitulasi CAT',
      data: rows,
    })
  }

  const sortBtnCls =
    'inline-flex items-center gap-1 hover:text-[#175CD3] dark:hover:text-blue-400 cursor-pointer whitespace-nowrap'

  const tableHeaders = [
    <span key="th-expand" className="sr-only">
      Detail
    </span>,
    <div key="th-tilok" className="space-y-1.5 min-w-[160px] normal-case tracking-normal font-medium">
      <div className="uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
        Titik Lokasi
      </div>
      <SearchableSelect
        compact
        isClearable={false}
        options={tilokSelectOptions}
        value={selectedTilokId}
        onChange={(val) => {
          setSelectedTilokId(String(val || 'ALL'))
          setSelectedInstansi('ALL')
          setPage(1)
        }}
        placeholder="Semua Tilok"
      />
    </div>,
    <div key="th-instansi" className="space-y-1.5 min-w-[160px] normal-case tracking-normal font-medium">
      <div className="uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
        Instansi
      </div>
      <SearchableSelect
        compact
        isClearable={false}
        options={instansiSelectOptions}
        value={selectedInstansi}
        onChange={(val) => {
          setSelectedInstansi(String(val || 'ALL'))
          setPage(1)
        }}
        placeholder="Semua Instansi"
      />
    </div>,
    <div key="th-tanggal" className="space-y-1.5 min-w-[155px] normal-case tracking-normal font-medium">
      <button
        type="button"
        onClick={() => toggleSort('period_date')}
        className={`${sortBtnCls} uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200`}
      >
        <span>Tanggal / Sesi</span>
        <ArrowUpDown className="w-3 h-3 opacity-60" />
      </button>
      <div className="flex items-center gap-1.5">
        <div className="flex-1 min-w-0">
          <SearchableSelect
            compact
            isClearable={false}
            options={dateSelectOptions}
            value={selectedDate}
            onChange={(val) => {
              setSelectedDate(String(val || 'ALL'))
              setPage(1)
            }}
            placeholder="Tanggal"
          />
        </div>
        <div className="w-20 shrink-0">
          <SearchableSelect
            compact
            isClearable={false}
            options={sesiSelectOptions}
            value={selectedSesi}
            onChange={(val) => {
              setSelectedSesi(String(val || 'ALL'))
              setPage(1)
            }}
            placeholder="Sesi"
          />
        </div>
      </div>
    </div>,
    <button key="th-hadir" type="button" onClick={() => toggleSort('hadir')} className={sortBtnCls}>
      <span>Hadir / Total</span>
      <ArrowUpDown className="w-3 h-3 opacity-60" />
    </button>,
    <button key="th-max" type="button" onClick={() => toggleSort('nilai_max')} className={sortBtnCls}>
      <span>Nilai (Min – Max)</span>
      <ArrowUpDown className="w-3 h-3 opacity-60" />
    </button>,
  ]

  return (
    <div data-tour="tour-rekap-tab" className="space-y-4">
      {/* Top Filter Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-64">
            <SearchableSelect
              isClearable={false}
              options={tilokSelectOptions}
              value={selectedTilokId}
              onChange={(val) => {
                setSelectedTilokId(String(val || 'ALL'))
                setSelectedInstansi('ALL')
                setPage(1)
              }}
              placeholder="Pilih Titik Lokasi..."
            />
          </div>

          <div className="w-full sm:w-64">
            <SearchableSelect
              isClearable={false}
              options={instansiSelectOptions}
              value={selectedInstansi}
              onChange={(val) => {
                setSelectedInstansi(String(val || 'ALL'))
                setPage(1)
              }}
              placeholder="Pilih Instansi..."
            />
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Cari cepat..."
              className="w-full h-[38px] pl-10 pr-8 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-[13px] sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setPage(1)
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 h-[38px] px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 self-start xl:self-auto">
          <button
            type="button"
            onClick={() => setShowCharts((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-[#175CD3]" />
            <span>{showCharts ? 'Sembunyikan Grafik' : 'Tampilkan Grafik'}</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={filteredSessions.length === 0}
            className="inline-flex items-center gap-2 h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] sm:text-sm font-bold disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards (Larger Typography + Accent Icons) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="px-4 py-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              Total Sesi
            </span>
            <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white mt-1.5 tabular-nums">
            {summary.totalSesi}
          </div>
        </div>

        <div className="px-4 py-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              Hadir
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatPct(summary.hadir, summary.totalPeserta)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-1.5">
            <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary.hadir.toLocaleString('id-ID')}
            </span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        <div className="px-4 py-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              Tidak Hadir
            </span>
            <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <UserX className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-rose-600 dark:text-rose-400 mt-1.5 tabular-nums">
            {summary.tidakHadir.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="px-4 py-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              Jadwal Ulang
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CalendarClock className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-amber-600 dark:text-amber-400 mt-1.5 tabular-nums">
            {summary.reschedule.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="px-4 py-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              Total Peserta
            </span>
            <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white mt-1.5 tabular-nums">
            {summary.totalPeserta.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="px-4 py-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              Nilai Min / Max
            </span>
            <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#175CD3] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Award className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#175CD3] dark:text-blue-400 mt-1.5 tabular-nums">
            {summary.minScore ? `${summary.minScore} / ${summary.maxScore}` : '-'}
          </div>
        </div>
      </div>

      {/* 3 Analytics Charts (tetap tampil walau data kosong/0, bisa di-toggle) */}
      {showCharts && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-4 bg-white dark:bg-slate-900">
            <h4 className="text-[13px] sm:text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">
              Kehadiran Peserta
            </h4>
            <ReactApexChart
              options={attendanceChart.options}
              series={attendanceChart.series}
              type="donut"
              height={220}
            />
          </div>

          <div className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-4 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="text-[13px] sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                Nilai Tertinggi &amp; Terendah
              </h4>
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                7 hari terakhir
              </span>
            </div>
            <ReactApexChart
              options={scoreChart.options}
              series={scoreChart.series}
              type="bar"
              height={220}
            />
          </div>

          <div className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-4 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="text-[13px] sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                Tren Kehadiran
              </h4>
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                7 hari terakhir
              </span>
            </div>
            <ReactApexChart
              options={trendChart.options}
              series={trendChart.series}
              type="area"
              height={220}
            />
          </div>
        </div>
      )}

      {/* DataTable */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-[13px] sm:text-sm font-bold text-slate-800 dark:text-slate-100">
            Data Rekapitulasi Sesi
          </span>
        </div>

        <DataTable
          headers={tableHeaders}
          paginationMeta={paginationMeta}
          onPageChange={setPage}
          minWidth="min-w-full"
          emptyState={
            <div className="flex flex-col items-center justify-center py-5 gap-3 max-w-sm mx-auto">
              <svg
                viewBox="0 0 96 96"
                className="w-20 h-20 overflow-visible"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0 0; 3 -3; 0 0; -2 2; 0 0"
                    dur="3.6s"
                    repeatCount="indefinite"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r="22"
                    stroke="#3B82F6"
                    strokeOpacity="0.85"
                    strokeWidth="4.5"
                    fill="#175CD3"
                    fillOpacity="0.08"
                  />
                  <path
                    d="M32 34C35 29.5 40 27.5 45 28.5"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeOpacity="0.75"
                  />
                  <line
                    x1="58"
                    y1="58"
                    x2="78"
                    y2="78"
                    stroke="#175CD3"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
              <div className="space-y-1 text-center">
                <div className="text-base font-bold text-slate-800 dark:text-slate-100">
                  Belum ada data rekapitulasi
                </div>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Tidak ada data rekap yang sesuai filter atau sesi ujian belum diinput.
                </div>
              </div>
            </div>
          }
        >
          {paginatedSessions.map((s) => {
            const tilokName = tilokMap.get(s.tilok_id)?.nama || '-'
            const hadir = Number(s.hadir || 0)
            const tidakHadir = Number(s.tidak_hadir || 0)
            const reschedule = Number(s.reschedule || 0)
            const rowTotal = hadir + tidakHadir + reschedule
            const isExpanded = expandedIds.has(s.id)

            return (
              <Fragment key={s.id}>
                <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors text-[13px]">
                  <td className="pl-4 pr-1 py-3.5 w-10">
                    <button
                      type="button"
                      onClick={() => toggleExpand(s.id)}
                      className="w-7 h-7 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-600 dark:text-slate-300 hover:text-[#175CD3] flex items-center justify-center transition-colors cursor-pointer"
                      title={isExpanded ? 'Tutup detail' : 'Lihat detail sesi'}
                    >
                      {isExpanded ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                  </td>
                  <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                    <div className="line-clamp-2 max-w-[240px]" title={tilokName}>
                      {tilokName}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                    <div className="line-clamp-2 max-w-[240px]" title={s.instansi_nama}>
                      {s.instansi_nama}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        {formatDateId(s.period_date)}
                      </span>
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
                        Sesi {s.sesi}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {hadir.toLocaleString('id-ID')}
                      </span>
                      <span className="text-slate-400">/</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {rowTotal.toLocaleString('id-ID')}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {formatPct(hadir, rowTotal)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {s.nilai_min}
                    </span>
                    <span className="mx-1 text-slate-400">–</span>
                    <span className="font-bold text-[#175CD3] dark:text-blue-400">
                      {s.nilai_max}
                    </span>
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                    <td colSpan={6} className="px-6 py-3.5">
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
                        <div>
                          <div className="text-slate-400 font-semibold">Hadir</div>
                          <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                            {hadir.toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-semibold">Tidak Hadir</div>
                          <div className="font-bold text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
                            {tidakHadir.toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-semibold">Jadwal Ulang</div>
                          <div className="font-bold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                            {reschedule.toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-semibold">Total Peserta</div>
                          <div className="font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                            {rowTotal.toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-semibold">Nilai Min / Max</div>
                          <div className="font-bold text-[#175CD3] dark:text-blue-400 mt-0.5 tabular-nums">
                            {s.nilai_min} / {s.nilai_max}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-semibold">Petugas Input</div>
                          <div className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5 truncate">
                            {s.created_by || '-'}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </DataTable>
      </div>
    </div>
  )
}
