import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'react-toastify'
import {
  Award,
  Building2,
  Users,
  Cpu,
  Calendar,
  User,
  MapPin,
  Target,
  Search,
  RefreshCw,
  Check,
  X,
  Pencil,
  Briefcase,
  TrendingUp,
} from 'lucide-react'
import { PmaCrudLayoutShell } from '../../../components/shared/services/pma/PmaCrudLayoutShell'
import { PmaKpiGrid } from '../../../components/shared/services/pma/PmaKpiGrid'
import { PenilaianKompetensiFormModal } from '../../../components/shared/services/pma/PenilaianKompetensiFormModal'
import {
  DataOriginIcon,
  isExcelOrigin,
  PmaPeriodeBadge,
  PmaStatusBadge,
  PmaActionButtons,
} from '../../../components/shared/services/pma/PmaTableCells'
import {
  formatDateTimeId,
  formatKanregLabel,
  formatNip,
  formatNumber,
  formatWilayah,
} from '../../../components/shared/services/pma/pmaFormatters'

import {
  fetchPenilaianKompetensiSummary,
  fetchPenilaianKompetensiData,
  deletePenilaianKompetensiData,
  importBatchPenilaianKompetensi,
  fetchPenilaianKompetensiTargets,
  storePenilaianKompetensiTarget,
} from '../../../services/api/pmaServicesApi'

function TargetProasnTab() {
  const [tahun, setTahun] = useState('2026')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingRowId, setEditingRowId] = useState(null)
  const [editTargetVal, setEditTargetVal] = useState('')
  const [editPopVal, setEditPopVal] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const loadTargets = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetchPenilaianKompetensiTargets({ tahun, search })
      setRows(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      toast.error(err.message || 'Gagal memuat target ProASN.')
    } finally {
      setIsLoading(false)
    }
  }, [tahun, search])

  useEffect(() => {
    const t = setTimeout(loadTargets, 250)
    return () => clearTimeout(t)
  }, [loadTargets])

  const stats = useMemo(() => {
    const totalTarget = rows.reduce((a, r) => a + Number(r.target_pns || 0), 0)
    const totalRealisasi = rows.reduce((a, r) => a + Number(r.realisasi_proasn || 0), 0)
    const totalPopulasi = rows.reduce((a, r) => a + Number(r.populasi_pns_aktif || 0), 0)
    const countWithTarget = rows.filter((r) => Number(r.target_pns || 0) > 0).length
    const pct = totalTarget > 0 ? ((totalRealisasi / totalTarget) * 100).toFixed(2) : '0.00'
    return { totalTarget, totalRealisasi, totalPopulasi, countWithTarget, pct }
  }, [rows])

  const startEdit = (row) => {
    setEditingRowId(row.instansi_id)
    setEditTargetVal(String(row.target_pns ?? 0))
    setEditPopVal(String(row.populasi_pns_aktif ?? 0))
  }

  const handleSave = async (row) => {
    const val = Number(editTargetVal)
    const pop = editPopVal === '' ? '' : Number(editPopVal)
    if (isNaN(val) || val < 0) {
      toast.error('Target ProASN harus berupa angka >= 0.')
      return
    }
    setIsSaving(true)
    try {
      await storePenilaianKompetensiTarget({
        tahun,
        instansi_id: row.instansi_id,
        target_pns: val,
        populasi_pns_aktif: pop,
      })
      toast.success(`Target ProASN ${row.instansi_nama} (${tahun}) disimpan.`)
      setEditingRowId(null)
      loadTargets()
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan target ProASN.')
    } finally {
      setIsSaving(false)
    }
  }

  const targetKpis = useMemo(
    () => [
      {
        id: 'total_target',
        label: `TOTAL TARGET PROASN ${tahun}`,
        value: stats.totalTarget,
        unit: 'PNS',
        context: `${stats.countWithTarget} / ${rows.length} instansi sudah diset`,
        badge: 'Kuota Tahunan',
        badgeColor: 'blue',
        icon: Target,
        iconColor: 'bg-blue-50/80 text-[#175CD3] dark:bg-blue-950/40 dark:text-blue-400',
      },
      {
        id: 'realisasi_proasn',
        label: `REALISASI PROASN ${tahun}`,
        value: stats.totalRealisasi,
        unit: 'PNS',
        context: `Capaian ${stats.pct}% terhadap target`,
        badge: `${stats.pct}% Tercapai`,
        badgeColor: 'emerald',
        icon: TrendingUp,
        iconColor: 'bg-emerald-50/80 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
      },
      {
        id: 'populasi_pns',
        label: 'POPULASI PNS AKTIF',
        value: stats.totalPopulasi,
        unit: 'PNS',
        context: 'Data SIASN per 1 November',
        badge: '37 Instansi',
        badgeColor: 'indigo',
        icon: Users,
        iconColor: 'bg-indigo-50/80 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400',
      },
      {
        id: 'sisa_target',
        label: 'SISA TARGET PROASN',
        value: Math.max(0, stats.totalTarget - stats.totalRealisasi),
        unit: 'PNS',
        context: `Gap pemenuhan target ${tahun}`,
        badge: 'Sisa Kuota',
        badgeColor: 'amber',
        icon: Building2,
        iconColor: 'bg-amber-50/80 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
      },
    ],
    [stats, rows.length, tahun]
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Header & Actions (Standardized with PmaCrudLayoutShell) */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Pembinaan Manajemen ASN</span>
          </div>
          <h1 className="text-2xl sm:text-[25px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            Target & Capaian ProASN
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl">
            Penetapan kuota target ProASN tahunan per instansi serta pemantauan realisasi dan persentase capaian.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center flex-nowrap whitespace-nowrap overflow-x-auto">
          <button
            type="button"
            onClick={loadTargets}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-xs shrink-0"
            title="Muat ulang data target"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {/* 2. 4 Bento KPI Cards (Standardized with PmaKpiGrid) */}
      <PmaKpiGrid kpis={targetKpis} isLoading={isLoading} />

      {/* 3. Filter Toolbar & Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-2xs overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kode instansi..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/50 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#175CD3]/20 focus:border-[#175CD3]"
            />
          </div>

          <select
            value={tahun}
            onChange={(e) => setTahun(e.target.value)}
            className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-slate-200/60 dark:border-slate-700/50 bg-slate-50/40 dark:bg-slate-800/40 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-100/70 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#175CD3]/20 focus:border-[#175CD3] transition-all cursor-pointer shadow-2xs"
            title="Pilih Periode Tahun"
          >
            {['2026', '2025', '2024', '2023'].map((y) => (
              <option key={y} value={y}>
                Tahun {y}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-slate-800">
                <th className="py-3 px-4">Instansi Kerja</th>
                <th className="py-3 px-4 text-right">Populasi PNS</th>
                <th className="py-3 px-4 text-right">Target ProASN</th>
                <th className="py-3 px-4 text-right">Realisasi ProASN</th>
                <th className="py-3 px-4 text-right">Sisa Target</th>
                <th className="py-3 px-4 w-44">Capaian</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {rows.map((row) => {
                const isEditing = editingRowId === row.instansi_id
                const pct = Math.min(100, Number(row.capaian_persen || 0))
                return (
                  <tr key={row.instansi_id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{row.instansi_nama}</div>
                      <div className="text-[11px] text-slate-500">
                        {formatWilayah(row.wilayah, row.kanreg)} • Kode: {row.instansi_id}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          value={editPopVal}
                          onChange={(e) => setEditPopVal(e.target.value)}
                          className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-right text-xs"
                        />
                      ) : (
                        formatNumber(row.populasi_pns_aktif || 0)
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          value={editTargetVal}
                          onChange={(e) => setEditTargetVal(e.target.value)}
                          className="w-24 px-2 py-1 rounded-lg border border-blue-400 bg-white dark:bg-slate-800 text-right text-xs font-bold"
                        />
                      ) : Number(row.target_pns) > 0 ? (
                        formatNumber(row.target_pns)
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">Belum diset</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatNumber(row.realisasi_proasn)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-600 dark:text-slate-300">
                      {formatNumber(row.sisa_target)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 w-12 text-right">
                          {Number(row.capaian_persen || 0).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSave(row)}
                            disabled={isSaving}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                            title="Simpan"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRowId(null)}
                            className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                            title="Batal"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-400 text-[11px] font-bold hover:bg-blue-100 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Atur Target</span>
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default function PenilaianKompetensiPage() {
  const [activeTab, setActiveTab] = useState('data')

  const renderKpis = (summary) => [
    {
      id: 'total_peserta',
      label: 'TOTAL PNS DINILAI',
      value: summary?.total_peserta ?? 0,
      unit: 'PNS',
      context: `Dari ${formatNumber(summary?.total_rekap ?? 0)} rincian baris jabatan`,
      badge: `${formatNumber(summary?.total_populasi_pns ?? 0)} Populasi`,
      badgeColor: 'blue',
      icon: Users,
      iconColor: 'bg-blue-50/80 text-[#175CD3] dark:bg-blue-950/40 dark:text-blue-400',
    },
    {
      id: 'proasn_target',
      label: 'REALISASI PROASN',
      value: summary?.total_peserta_proasn ?? 0,
      unit: 'PNS',
      context: `Target: ${formatNumber(summary?.total_target_proasn ?? 0)} PNS`,
      badge: `${summary?.capaian_proasn_persen ?? 0}% Target`,
      badgeColor: 'emerald',
      icon: Target,
      iconColor: 'bg-emerald-50/80 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
    },
    {
      id: 'total_instansi',
      label: 'INSTANSI TERLAYANI',
      value: summary?.total_instansi ?? 0,
      unit: 'Instansi',
      context: 'Pemerintah daerah wilayah kerja',
      badge: 'Kanreg III',
      badgeColor: 'indigo',
      icon: Building2,
      iconColor: 'bg-indigo-50/80 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400',
    },
    {
      id: 'fungsional_total',
      label: 'JABATAN FUNGSIONAL',
      value: summary?.total_fungsional ?? 0,
      unit: 'PNS',
      context: `Struktural: ${formatNumber(summary?.total_struktural ?? 0)} • Pelaksana: ${formatNumber(summary?.total_pelaksana ?? 0)}`,
      badge: 'Komposisi Jabatan',
      badgeColor: 'amber',
      icon: Briefcase,
      iconColor: 'bg-amber-50/80 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
    },
  ]

  const columns = [
    { header: 'Instansi & Wilayah' },
    { header: 'Tahun' },
    { header: 'Jabatan & Jenjang JF' },
    { header: 'Sumber Data' },
    { header: 'Jumlah PNS', className: 'text-right', align: 'right' },
    { header: 'Aksi', className: 'text-right', align: 'right' },
  ]

  const renderRow = (item, rowNo, onEdit, onDelete, onViewDetail) => {
    const sumber = item.metode || '-'
    const isCact = /cact/i.test(sumber)
    const isProasn = /pro\s*asn/i.test(sumber)
    const wilayahLabel = formatWilayah(item.wilayah, item.kanreg)
    const tahunLabel = item.tahun || (item.tanggal ? String(item.tanggal).slice(0, 4) : '-')

    return (
      <tr
        key={item.id || item.uid}
        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors font-semibold"
      >
        {/* 1. INSTANSI */}
        <td className="px-4 py-3.5">
          <div className="flex items-center gap-3">
            <DataOriginIcon isExcel={isExcelOrigin(item)} />
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onViewDetail && onViewDetail(item)}
                className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-[#175CD3] dark:hover:text-blue-400 transition-colors text-left block truncate max-w-xs sm:max-w-sm cursor-pointer"
              >
                {item.instansi_nama || item.instansi_name || `Instansi Kode: ${item.instansi_id}`}
              </button>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {wilayahLabel} • Kode: {item.instansi_id ?? '-'}
              </div>
            </div>
          </div>
        </td>

        {/* 2. TAHUN */}
        <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
          <PmaPeriodeBadge weightClass="font-bold">{tahunLabel}</PmaPeriodeBadge>
        </td>

        {/* 3. JABATAN & JENJANG JF */}
        <td className="py-3.5 px-4 sm:px-5">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {item.jenis_jabatan_nama || '-'} • {item.jenis_kelompok_jabatan || '-'}
          </div>
          {item.jenjang_jf && (
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Jenjang: {item.jenjang_jf}
            </div>
          )}
        </td>

        {/* 4. SUMBER DATA */}
        <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
          <PmaStatusBadge
            tone={isProasn ? 'emerald' : isCact ? 'blue' : 'indigo'}
            weightClass="font-semibold"
          >
            {sumber}
          </PmaStatusBadge>
        </td>

        {/* 5. JUMLAH PNS */}
        <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
          {formatNumber(item.total_peserta || 0)}
        </td>

        {/* 6. AKSI */}
        <td className="py-3.5 px-4 sm:px-5">
          <PmaActionButtons
            onView={() => onViewDetail?.(item)}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item)}
          />
        </td>
      </tr>
    )
  }

  const renderDetail = (item) => {
    const sumber = item.metode || '-'
    const isProasn = /pro\s*asn/i.test(sumber)
    const wilayahLabel = formatWilayah(item.wilayah, item.kanreg)
    const kanregLabel = formatKanregLabel(item.kanreg)
    const tahunLabel = item.tahun || (item.tanggal ? String(item.tanggal).slice(0, 4) : '-')
    const petugas = formatNip(item.updated_by || item.created_by || item.nip)

    return {
      title: item.instansi_nama || item.instansi_name || `Instansi Kode: ${item.instansi_id}`,
      subtitle: `Penilaian Kompetensi • Tahun ${tahunLabel} • ${wilayahLabel}`,
      badge: {
        label: sumber,
        className: isProasn
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50'
          : 'bg-blue-50 text-[#175CD3] border-blue-200/50 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
      },
      summary: [
        {
          label: 'Instansi',
          value: item.instansi_nama || '-',
          hint: `Kode Instansi: ${item.instansi_id ?? '-'}`,
          icon: Building2,
          tone: 'blue',
        },
        {
          label: 'Wilayah',
          value: wilayahLabel,
          hint: kanregLabel,
          icon: MapPin,
          tone: 'indigo',
        },
        {
          label: 'Tahun Penkom',
          value: String(tahunLabel),
          hint: `${item.jenis_jabatan_nama || '-'} (${item.jenis_kelompok_jabatan || '-'})`,
          icon: Calendar,
          tone: 'slate',
        },
        {
          label: 'Jumlah PNS',
          value: `${formatNumber(item.total_peserta || 0)} PNS`,
          hint: item.jenjang_jf ? `Jenjang: ${item.jenjang_jf}` : 'Non-JF',
          icon: Users,
          tone: 'indigo',
        },
        {
          label: 'Asesor / PIC',
          value: petugas,
          hint: `Diperbarui ${formatDateTimeId(item.updated_at || item.created_at)}`,
          icon: User,
          tone: 'slate',
        },
      ],
      sections: [
        {
          title: 'Rincian Data Penilaian Kompetensi',
          icon: Cpu,
          description: 'Rincian dimensi jabatan, sumber data, dan jumlah PNS ternilai.',
          rows: [
            { label: 'Kode Instansi', value: item.instansi_id ?? '-' },
            { label: 'Tahun Penkom', value: String(tahunLabel) },
            { label: 'Jenis Jabatan', value: item.jenis_jabatan_nama || '-' },
            { label: 'Kelompok Jabatan', value: item.jenis_kelompok_jabatan || '-' },
            { label: 'Jenjang JF', value: item.jenjang_jf || '-' },
            { label: 'Sumber Data', value: sumber },
            { label: 'Jumlah PNS', value: `${formatNumber(item.total_peserta || 0)} PNS` },
            { label: 'Diperbarui Pada', value: formatDateTimeId(item.updated_at || item.created_at) },
          ],
        },
      ],
    }
  }

  const categories = [
    { value: 'cact', label: 'CACT', values: ['CACT', 'CACT BKN'] },
    { value: 'integrasi', label: 'Integrasi Data', values: ['Integrasi Data'] },
    { value: 'proasn', label: 'ProASN', values: ['ProASN', 'Pro ASN'] },
  ]

  return (
    <div className="space-y-4">
      {/* Segmented Tab Bar */}
      <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60">
        <button
          type="button"
          onClick={() => setActiveTab('data')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'data'
              ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Data Penilaian Kompetensi</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('target')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'target'
              ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Target & Capaian ProASN</span>
        </button>
      </div>

      {activeTab === 'data' ? (
        <PmaCrudLayoutShell
          layananId={39}
          serviceTitle="Penilaian Kompetensi"
          shortTitle="Penilaian Kompetensi"
          timKerjaTitle="Pembinaan Manajemen ASN"
          description="Data riwayat penilaian kompetensi ASN per instansi, jabatan, jenjang JF, tahun, dan sumber data (CACT, Integrasi Data, ProASN)."
          templateUrl="/templates/pma/template-penilaian-kompetensi.xlsx"
          templateName="template-penilaian-kompetensi.xlsx"
          fetchSummaryFn={fetchPenilaianKompetensiSummary}
          fetchDataFn={fetchPenilaianKompetensiData}
          deleteDataFn={deletePenilaianKompetensiData}
          batchUploadFn={importBatchPenilaianKompetensi}
          renderKpis={renderKpis}
          columns={columns}
          renderRow={renderRow}
          renderDetail={renderDetail}
          FormComponent={PenilaianKompetensiFormModal}
          categories={categories}
          showYearFilter
          defaultYear="ALL"
          yearOptions={['ALL', '2026', '2025', '2024', '2023']}
          tableHeaderWeightClass="font-bold"
          tableBodyClassName="font-semibold"
          searchPlaceholder="Cari instansi, jabatan, jenjang JF, sumber..."
        />
      ) : (
        <TargetProasnTab />
      )}
    </div>
  )
}
