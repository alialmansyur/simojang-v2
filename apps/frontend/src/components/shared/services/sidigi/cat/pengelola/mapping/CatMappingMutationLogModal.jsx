import { useMemo, useState } from 'react'
import { X, Search, Download, History } from 'lucide-react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import { exportToXlsx } from '../../../../../../../utils/exportXlsxTable'

export function CatMappingMutationLogModal({ isOpen, logs = [], onClose }) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((l) => {
      if (typeFilter !== 'ALL' && l.jenis_mutasi !== typeFilter) return false
      if (q) {
        const hay = `${l.nama_lama} ${l.nama_baru} ${l.tilok_asal} ${l.tilok_tujuan} ${l.alasan}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [logs, typeFilter, search])

  if (!isOpen) return null

  const handleExport = () => {
    const rows = filtered.map((l, i) => ({
      No: i + 1,
      Waktu: l.created_at,
      Jenis: l.jenis_mutasi === 'ganti_petugas' ? 'Ganti Petugas' : 'Pindah Tilok / Tim',
      'Petugas Awal': `${l.nama_lama} (${l.nip_lama})`,
      'Petugas Pengganti': `${l.nama_baru} (${l.nip_baru})`,
      'Lokasi / Tim Asal': l.tilok_asal,
      'Lokasi / Tim Tujuan': l.tilok_tujuan,
      'Tanggal Efektif': l.tanggal_efektif,
      'Dampak ST': l.dampak_st === 'perlu_revisi_st' ? 'Perlu Revisi ST' : 'Belum Terbit ST',
      Alasan: l.alasan,
      Oleh: l.created_by,
    }))
    exportToXlsx({
      filename: 'Riwayat_Mutasi_Petugas_CAT.xlsx',
      sheetName: 'Riwayat Mutasi',
      data: rows,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-4xl rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#175CD3] dark:text-blue-400 flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Riwayat Mutasi &amp; Pergantian Petugas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Jejak perpindahan petugas, tanggal efektif, dan status dampak Surat Tugas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-48">
              <SearchableSelect
                compact
                isClearable={false}
                options={[
                  { value: 'ALL', label: 'Semua Jenis Mutasi' },
                  { value: 'ganti_petugas', label: 'Ganti Petugas' },
                  { value: 'pindah_tilok', label: 'Pindah Tilok / Tim' },
                ]}
                value={typeFilter}
                onChange={(val) => setTypeFilter(String(val || 'ALL'))}
              />
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, lokasi, alasan..."
                className="w-full h-[30px] pl-9 pr-3 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#175CD3]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 h-[30px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
        </div>

        <div className="overflow-y-auto clean-scrollbar flex-1 p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Belum ada riwayat mutasi yang sesuai filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          item.jenis_mutasi === 'ganti_petugas'
                            ? 'bg-blue-50 text-[#175CD3] dark:bg-blue-950/50 dark:text-blue-300'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                        }`}
                      >
                        {item.jenis_mutasi === 'ganti_petugas' ? 'Ganti Petugas' : 'Pindah Tilok / Tim'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        Efektif: {item.tanggal_efektif}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.dampak_st === 'perlu_revisi_st' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          Perlu Revisi ST
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.created_at} • {item.created_by}
                      </span>
                    </div>
                  </div>

                  <div className="text-slate-700 dark:text-slate-200 font-medium">
                    {item.jenis_mutasi === 'ganti_petugas' ? (
                      <>
                        <span className="font-bold">{item.nama_lama}</span> digantikan oleh{' '}
                        <span className="font-bold text-[#175CD3] dark:text-blue-400">
                          {item.nama_baru}
                        </span>{' '}
                        di <span className="font-semibold">{item.tilok_tujuan}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold">{item.nama_lama}</span> dipindahkan dari{' '}
                        <span className="font-semibold">{item.tilok_asal}</span> ke{' '}
                        <span className="font-bold text-[#175CD3] dark:text-blue-400">
                          {item.tilok_tujuan}
                        </span>
                      </>
                    )}
                  </div>

                  {item.alasan && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Alasan: {item.alasan}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
