import { useEffect, useMemo, useState } from 'react'
import ReactApexChart from 'react-apexcharts'
import { X, Search, Download, BarChart3 } from 'lucide-react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import { exportToXlsx } from '../../../../../../../utils/exportXlsxTable'

function formatDateId(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function CatMappingTilokRekapModal({ tilok, sessions = [], onClose }) {
  const [search, setSearch] = useState('')
  const [selectedInstansi, setSelectedInstansi] = useState('ALL')

  useEffect(() => {
    if (!tilok) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tilok, onClose])

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  const rawTilokSessions = useMemo(() => {
    if (!tilok) return []
    return sessions.filter((s) => s.tilok_id === tilok.id)
  }, [tilok, sessions])

  const instansiOptions = useMemo(() => {
    const set = new Set()
    rawTilokSessions.forEach((s) => {
      if (s.instansi_nama) set.add(s.instansi_nama)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [rawTilokSessions])

  const tilokSessions = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rawTilokSessions
      .filter((s) => {
        if (selectedInstansi !== 'ALL' && s.instansi_nama !== selectedInstansi) return false
        if (q && !`${s.instansi_nama} ${s.created_by} ${s.period_date}`.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        const da = String(a.period_date || '')
        const db = String(b.period_date || '')
        if (da !== db) return db.localeCompare(da)
        return Number(b.sesi || 0) - Number(a.sesi || 0)
      })
  }, [rawTilokSessions, selectedInstansi, search])

  const summary = useMemo(() => {
    return tilokSessions.reduce(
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
  }, [tilokSessions])

  // Chart 1: Kehadiran vs Tidak Hadir & Jadwal Ulang (Donut)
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
                label: 'Total Peserta',
                color: isDark ? '#94A3B8' : '#64748B',
                formatter: () =>
                  (summary.hadir + summary.tidakHadir + summary.reschedule).toLocaleString('id-ID'),
              },
            },
          },
        },
      },
      stroke: { width: 0 },
      theme: { mode: isDark ? 'dark' : 'light' },
    }
    return { series, options }
  }, [summary, isDark])

  // Chart 2: Nilai Tertinggi & Terendah per Sesi (Bar/Line)
  const scoreChart = useMemo(() => {
    const ordered = [...tilokSessions].reverse()
    const categories = ordered.map(
      (s) => `${formatDateId(s.period_date).replace(/\s20\d{2}/, '')} (S${s.sesi})`
    )
    const series = [
      { name: 'Nilai Tertinggi', data: ordered.map((s) => Number(s.nilai_max || 0)) },
      { name: 'Nilai Terendah', data: ordered.map((s) => Number(s.nilai_min || 0)) },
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
        bar: { borderRadius: 5, columnWidth: '52%' },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories,
        labels: {
          style: { colors: isDark ? '#94A3B8' : '#64748B', fontSize: '11px', fontWeight: 600 },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        labels: {
          style: { colors: isDark ? '#94A3B8' : '#64748B', fontSize: '11px', fontWeight: 600 },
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
        fontSize: '12px',
        fontWeight: 600,
      },
      theme: { mode: isDark ? 'dark' : 'light' },
    }
    return { series, options }
  }, [tilokSessions, isDark])

  if (!tilok) return null

  const totalPeserta = summary.hadir + summary.tidakHadir + summary.reschedule

  const handleExport = () => {
    const rows = tilokSessions.map((s, idx) => ({
      No: idx + 1,
      'Titik Lokasi': tilok.nama,
      Instansi: s.instansi_nama,
      Tanggal: s.period_date,
      Sesi: `Sesi ${s.sesi}`,
      Hadir: s.hadir,
      'Tidak Hadir': s.tidak_hadir,
      'Jadwal Ulang': s.reschedule,
      'Total Peserta': Number(s.hadir || 0) + Number(s.tidak_hadir || 0) + Number(s.reschedule || 0),
      'Nilai Terendah': s.nilai_min,
      'Nilai Tertinggi': s.nilai_max,
      'Petugas Input': s.created_by,
    }))
    exportToXlsx({
      filename: `Rekap_Harian_${tilok.nama.replace(/\s+/g, '_')}.xlsx`,
      sheetName: 'Rekap Harian',
      data: rows,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-5xl rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-400 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                Rekap Harian — {tilok.nama}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {tilok.kapasitas_pc} PC
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-xs font-semibold text-[#175CD3] dark:text-blue-300">
                  {formatDateId(tilok.tanggal_mulai)} – {formatDateId(tilok.tanggal_selesai)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto clean-scrollbar flex-1 p-5 space-y-5">
          {/* Filter Bar: Instansi + Search + Export */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-full sm:w-64">
                <SearchableSelect
                  compact
                  isClearable={false}
                  options={[
                    { value: 'ALL', label: `Semua Instansi (${instansiOptions.length})` },
                    ...instansiOptions.map((inst) => ({ value: inst, label: inst })),
                  ]}
                  value={selectedInstansi}
                  onChange={(val) => setSelectedInstansi(String(val || 'ALL'))}
                  placeholder="Pilih Instansi..."
                />
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari instansi atau petugas..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#175CD3]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={tilokSessions.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer self-start md:self-auto"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Unduh Excel</span>
            </button>
          </div>

          {/* Resume Peserta Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Sesi</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {summary.totalSesi}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Peserta Hadir</div>
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {summary.hadir.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tidak Hadir</div>
              <div className="text-lg font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                {summary.tidakHadir.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Peserta</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {totalPeserta.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nilai Min – Max</div>
              <div className="text-lg font-bold text-[#175CD3] dark:text-blue-400 mt-0.5">
                {summary.minScore ? `${summary.minScore} – ${summary.maxScore}` : '-'}
              </div>
            </div>
          </div>

          {/* Analytics Charts Row */}
          {tilokSessions.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 rounded-xl border border-slate-200/60 dark:border-slate-800 p-4 bg-white dark:bg-slate-900/60">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                  Kehadiran &amp; Resume Peserta
                </h4>
                <ReactApexChart
                  options={attendanceChart.options}
                  series={attendanceChart.series}
                  type="donut"
                  height={230}
                />
              </div>

              <div className="lg:col-span-7 rounded-xl border border-slate-200/60 dark:border-slate-800 p-4 bg-white dark:bg-slate-900/60">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                  Nilai Tertinggi &amp; Terendah per Sesi
                </h4>
                <ReactApexChart
                  options={scoreChart.options}
                  series={scoreChart.series}
                  type="bar"
                  height={230}
                />
              </div>
            </div>
          )}

          {/* Detail Table Riwayat Rekap Data per Instansi */}
          <div className="rounded-xl border border-slate-200/60 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/60 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
              Riwayat Entrian Rekap Harian per Instansi
            </div>
            <div className="overflow-x-auto clean-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/40 dark:bg-slate-800/20 border-b border-slate-200/60 dark:border-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold">
                    <th className="py-3 px-4">Instansi</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Sesi</th>
                    <th className="py-3 px-4">Hadir</th>
                    <th className="py-3 px-4">Tidak Hadir</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Nilai Min – Max</th>
                    <th className="py-3 px-4">Petugas Input</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {tilokSessions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                        Belum ada entrian data rekap harian untuk titik lokasi ini.
                      </td>
                    </tr>
                  ) : (
                    tilokSessions.map((s) => {
                      const rowTotal =
                        Number(s.hadir || 0) +
                        Number(s.tidak_hadir || 0) +
                        Number(s.reschedule || 0)
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                            {s.instansi_nama}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {formatDateId(s.period_date)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200">
                              Sesi {s.sesi}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                            {s.hadir}
                          </td>
                          <td className="py-3 px-4 font-semibold text-rose-600 dark:text-rose-400">
                            {s.tidak_hadir}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                            {rowTotal}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-200">
                            {s.nilai_min} – {s.nilai_max}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            {s.created_by}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
