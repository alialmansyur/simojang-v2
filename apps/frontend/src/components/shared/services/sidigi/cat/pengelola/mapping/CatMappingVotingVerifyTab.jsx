import { useMemo, useState } from 'react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'
import {
  Search,
  User,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  X,
  Building2,
} from 'lucide-react'
import { ROLE_META, TIM_KERJA_OPTIONS } from './mappingMockData'

export function CatMappingVotingVerifyTab({
  pegawaiList = [],
  onUpdatePegawai,
}) {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [filterTimKerja, setFilterTimKerja] = useState('Semua Tim Kerja')
  const [detailPegawai, setDetailPegawai] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return pegawaiList.filter((p) => {
      if (filterStatus !== 'ALL' && p.status_verifikasi !== filterStatus) return false
      if (filterTimKerja !== 'Semua Tim Kerja' && p.tim_kerja !== filterTimKerja) return false
      if (q) {
        const hay = `${p.nama} ${p.nip} ${p.domisili_kota} ${p.domisili_kecamatan} ${p.tim_kerja}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [pegawaiList, filterStatus, filterTimKerja, search])

  const handleRoleChange = (nip, role) => {
    onUpdatePegawai?.(nip, { jabatan_final: role })
  }

  const handleVerify = (nip, status, fallbackRole) => {
    onUpdatePegawai?.(nip, {
      status_verifikasi: status,
      ...(status === 'approved' && fallbackRole ? { jabatan_final: fallbackRole } : {}),
    })
  }

  return (
    <div className="space-y-4">
      {/* Anti-Collision Filter Toolbar */}
      <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIP, kecamatan/kota..."
              className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-56">
            <SearchableSelect
              isClearable={false}
              options={TIM_KERJA_OPTIONS}
              value={filterTimKerja}
              onChange={(val) => setFilterTimKerja(String(val || 'Semua Tim Kerja'))}
              placeholder="Pilih Tim Kerja..."
            />
          </div>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/50 gap-1 overflow-x-auto clean-scrollbar">
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'pending', label: 'Menunggu Verifikasi' },
            { id: 'approved', label: 'Disetujui' },
            { id: 'rejected', label: 'Ditolak' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                filterStatus === tab.id
                  ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Standardized Max 6-Column Table */}
      <div className="rounded-2xl border border-slate-200/60 dark:border-slate-800/50 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto clean-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/60 dark:border-slate-800/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 sm:px-5">PEGAWAI & NIP</th>
                <th className="py-3.5 px-4 sm:px-5">TIM KERJA & DOMISILI</th>
                <th className="py-3.5 px-4 sm:px-5">KETERSEDIAAN</th>
                <th className="py-3.5 px-4 sm:px-5">MAPPING JABATAN FINAL</th>
                <th className="py-3.5 px-4 sm:px-5">STATUS VERIFIKASI</th>
                <th className="py-3.5 px-4 sm:px-5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map((peg) => {
                const roleBadge = ROLE_META[peg.jabatan_final]
                return (
                  <tr
                    key={peg.nip}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors"
                  >
                    {/* Col 1: Entitas Utama */}
                    <td className="py-3.5 px-4 sm:px-5">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/40 flex items-center justify-center shrink-0 mt-0.5">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div
                            onClick={() => setDetailPegawai(peg)}
                            className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-[#175CD3] truncate max-w-xs cursor-pointer"
                          >
                            {peg.nama}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                            NIP. {peg.nip}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Col 2: Konteks Tim Kerja & Domisili */}
                    <td className="py-3.5 px-4 sm:px-5">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/50">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        <span>{peg.tim_kerja}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>
                          Kec. {peg.domisili_kecamatan}, {peg.domisili_kota}
                        </span>
                      </div>
                    </td>

                    {/* Col 3: Ketersediaan */}
                    <td className="py-3.5 px-4 sm:px-5">
                      {peg.bisa_bertugas === 'Ya' ? (
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              peg.status_tugas === 'Bisa Luar Kota'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                                : 'bg-amber-50 text-amber-700 border-amber-200/60'
                            }`}
                          >
                            {peg.status_tugas}
                          </span>
                          <div className="text-[10px] text-slate-400">
                            Usulan: {peg.jabatan_usulan || '-'}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-rose-50 text-rose-700 border-rose-200/60">
                          Tidak Bisa Bertugas
                        </span>
                      )}
                    </td>

                    {/* Col 4: Mapping Jabatan Final */}
                    <td className="py-3.5 px-4 sm:px-5">
                      <select
                        value={peg.jabatan_final || ''}
                        disabled={peg.bisa_bertugas !== 'Ya'}
                        onChange={(e) => handleRoleChange(peg.nip, e.target.value)}
                        className={`h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none focus:border-[#175CD3] disabled:opacity-50 ${
                          roleBadge
                            ? roleBadge.badgeClass
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <option value="">-- Pilih Jabatan --</option>
                        <option value="Koordinator">Koordinator</option>
                        <option value="IT">IT</option>
                        <option value="Pengawas">Pengawas</option>
                      </select>
                    </td>

                    {/* Col 5: Status Verifikasi */}
                    <td className="py-3.5 px-4 sm:px-5">
                      {peg.status_verifikasi === 'approved' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200/60">
                          <CheckCircle2 className="w-3 h-3" />
                          Disetujui
                        </span>
                      )}
                      {peg.status_verifikasi === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-amber-50 text-amber-700 border-amber-200/60">
                          <Clock className="w-3 h-3" />
                          Menunggu
                        </span>
                      )}
                      {peg.status_verifikasi === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-rose-50 text-rose-700 border-rose-200/60">
                          <XCircle className="w-3 h-3" />
                          Ditolak
                        </span>
                      )}
                    </td>

                    {/* Col 6: Aksi */}
                    <td className="py-3.5 px-4 sm:px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailPegawai(peg)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Lihat detail & catatan"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {peg.status_verifikasi !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleVerify(
                                peg.nip,
                                'approved',
                                peg.jabatan_final || peg.jabatan_usulan || 'Pengawas'
                              )
                            }
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Setujui & Masukkan ke Pool"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {peg.status_verifikasi !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleVerify(peg.nip, 'rejected')}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Tolak"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {detailPegawai && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs modal-backdrop-animated">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden modal-dialog-animated">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {detailPegawai.nama}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  NIP. {detailPegawai.nip} • {detailPegawai.tim_kerja}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPegawai(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Domisili</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                    Kec. {detailPegawai.domisili_kecamatan}, {detailPegawai.domisili_kota}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Status Tugas</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                    {detailPegawai.bisa_bertugas === 'Ya'
                      ? detailPegawai.status_tugas
                      : 'Tidak Bisa Bertugas'}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="text-[10px] font-bold uppercase text-slate-400">Catatan Tambahan</div>
                <p className="text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                  {detailPegawai.catatan || 'Tidak ada catatan tambahan.'}
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailPegawai(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
