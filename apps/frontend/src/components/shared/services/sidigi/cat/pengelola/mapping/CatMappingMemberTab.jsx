import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  X,
  CheckCircle2,
  XCircle,
  MapPin,
  User,
  Pencil,
  ArrowUpDown,
  RotateCcw,
  Users,
} from 'lucide-react'
import { DataTable } from '../../../../../../ui/DataTable'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'

const PAGE_SIZE = 10

export function CatMappingMemberTab({
  pegawaiList = [],
  onUpdatePegawai,
}) {
  const [search, setSearch] = useState('')
  const [availabilityTab, setAvailabilityTab] = useState('ALL') // 'ALL' | 'YES' | 'NO'
  const [filterTimKerja, setFilterTimKerja] = useState('Semua Tim Kerja')
  const [filterAreaTugas, setFilterAreaTugas] = useState('ALL')
  const [filterJabatan, setFilterJabatan] = useState('ALL')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [editingDomisili, setEditingDomisili] = useState(null)

  useEffect(() => {
    if (!editingDomisili) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setEditingDomisili(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [editingDomisili])

  const timKerjaOptions = useMemo(() => {
    const set = new Set()
    pegawaiList.forEach((p) => {
      if (p.tim_kerja) set.add(p.tim_kerja)
    })
    return ['Semua Tim Kerja', ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [pegawaiList])

  const counts = useMemo(() => {
    const yes = pegawaiList.filter((p) => p.bisa_bertugas === 'Ya').length
    const no = pegawaiList.filter((p) => p.bisa_bertugas !== 'Ya').length
    const koor = pegawaiList.filter((p) => p.jabatan_final === 'Koordinator').length
    const it = pegawaiList.filter((p) => p.jabatan_final === 'IT').length
    const pengawas = pegawaiList.filter((p) => p.jabatan_final === 'Pengawas').length
    return { all: pegawaiList.length, yes, no, koor, it, pengawas }
  }, [pegawaiList])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = pegawaiList.filter((p) => {
      const canServe = p.bisa_bertugas === 'Ya'
      if (availabilityTab === 'YES' && !canServe) return false
      if (availabilityTab === 'NO' && canServe) return false
      if (filterTimKerja !== 'Semua Tim Kerja' && p.tim_kerja !== filterTimKerja) return false
      if (filterAreaTugas !== 'ALL') {
        const area = p.status_tugas || 'Hanya Dalam Kota'
        if (!canServe || area !== filterAreaTugas) return false
      }
      if (filterJabatan !== 'ALL') {
        const jf = p.jabatan_final || ''
        if (filterJabatan === 'NONE') {
          if (jf !== '') return false
        } else if (jf !== filterJabatan) {
          return false
        }
      }
      if (q) {
        const hay = `${p.nama} ${p.nip} ${p.tim_kerja} ${p.domisili_kota || ''} ${p.domisili_kecamatan || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      const cmp = String(a.nama || '').localeCompare(String(b.nama || ''))
      return sortDir === 'asc' ? cmp : -cmp
    })

    return list
  }, [
    pegawaiList,
    availabilityTab,
    filterTimKerja,
    filterAreaTugas,
    filterJabatan,
    search,
    sortDir,
  ])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, safePage])

  const paginationMeta = {
    page: safePage,
    totalPages,
    total: filtered.length,
    from: filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1,
    to: Math.min(safePage * PAGE_SIZE, filtered.length),
  }

  const handleResetFilters = () => {
    setSearch('')
    setAvailabilityTab('ALL')
    setFilterTimKerja('Semua Tim Kerja')
    setFilterAreaTugas('ALL')
    setFilterJabatan('ALL')
    setPage(1)
  }

  const hasActiveFilter =
    search.trim() !== '' ||
    availabilityTab !== 'ALL' ||
    filterTimKerja !== 'Semua Tim Kerja' ||
    filterAreaTugas !== 'ALL' ||
    filterJabatan !== 'ALL'

  const tableHeaders = [
    <div key="th-petugas" className="space-y-1.5 min-w-[210px] normal-case tracking-normal font-medium">
      <button
        type="button"
        onClick={() => setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
        className="inline-flex items-center gap-1 hover:text-[#175CD3] dark:hover:text-blue-400 cursor-pointer uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200"
      >
        <span>Petugas</span>
        <ArrowUpDown className="w-3 h-3 opacity-60" />
      </button>
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="Filter nama / NIP..."
          className="w-full h-8 pl-7 pr-6 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setPage(1)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>,
    <div key="th-timkerja" className="space-y-1.5 min-w-[210px] normal-case tracking-normal font-medium">
      <div className="uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
        Tim Kerja &amp; Domisili
      </div>
      <SearchableSelect
        compact
        isClearable={false}
        options={timKerjaOptions}
        value={filterTimKerja}
        onChange={(val) => {
          setFilterTimKerja(String(val || 'Semua Tim Kerja'))
          setPage(1)
        }}
        placeholder="Semua Tim Kerja"
      />
    </div>,
    <div key="th-ketersediaan" className="space-y-1.5 min-w-[150px] normal-case tracking-normal font-medium">
      <div className="uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
        Ketersediaan
      </div>
      <SearchableSelect
        compact
        isClearable={false}
        options={[
          { value: 'ALL', label: 'Semua' },
          { value: 'YES', label: 'Bisa Bertugas' },
          { value: 'NO', label: 'Tidak Bisa' },
        ]}
        value={availabilityTab}
        onChange={(val) => {
          setAvailabilityTab(String(val || 'ALL'))
          setPage(1)
        }}
        placeholder="Semua"
      />
    </div>,
    <div key="th-area" className="space-y-1.5 min-w-[175px] normal-case tracking-normal font-medium">
      <div className="uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
        Area Tugas
      </div>
      <SearchableSelect
        compact
        isClearable={false}
        options={[
          { value: 'ALL', label: 'Semua Area' },
          { value: 'Hanya Dalam Kota', label: 'Hanya Dalam Kota' },
          { value: 'Bisa Luar Kota', label: 'Bisa Luar Kota' },
        ]}
        value={filterAreaTugas}
        onChange={(val) => {
          setFilterAreaTugas(String(val || 'ALL'))
          setPage(1)
        }}
        placeholder="Semua Area"
      />
    </div>,
    <div key="th-jabatan" className="space-y-1.5 min-w-[160px] normal-case tracking-normal font-medium">
      <div className="uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
        Jabatan
      </div>
      <SearchableSelect
        compact
        isClearable={false}
        options={[
          { value: 'ALL', label: 'Semua Jabatan' },
          { value: 'Koordinator', label: 'Koordinator' },
          { value: 'IT', label: 'IT' },
          { value: 'Pengawas', label: 'Pengawas' },
          { value: 'NONE', label: 'Belum Diatur' },
        ]}
        value={filterJabatan}
        onChange={(val) => {
          setFilterJabatan(String(val || 'ALL'))
          setPage(1)
        }}
        placeholder="Semua Jabatan"
      />
    </div>,
  ]

  return (
    <div className="space-y-3.5">
      {/* Filter Tabs + Search + Reset */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 gap-1">
          {[
            { id: 'ALL', label: `Semua (${counts.all})` },
            { id: 'YES', label: `Bisa (${counts.yes})`, fullLabel: `Bisa Bertugas (${counts.yes})` },
            { id: 'NO', label: `Tidak (${counts.no})`, fullLabel: `Tidak Bisa Bertugas (${counts.no})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setAvailabilityTab(tab.id)
                setPage(1)
              }}
              className={`px-2 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-xs font-bold whitespace-nowrap text-center transition-colors cursor-pointer ${
                availabilityTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <span className="sm:hidden">{tab.label}</span>
              <span className="hidden sm:inline">{tab.fullLabel || tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Role Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'Koordinator', label: `${counts.koor} Koor`, cls: 'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60' },
              { key: 'IT', label: `${counts.it} IT`, cls: 'bg-blue-50 text-[#175CD3] border-blue-200/70 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60' },
              { key: 'Pengawas', label: `${counts.pengawas} Pengawas`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60' },
            ].map((chip) => {
              const active = filterJabatan === chip.key
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    setFilterJabatan(active ? 'ALL' : chip.key)
                    setPage(1)
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                    active
                      ? `${chip.cls} ring-2 ring-[#175CD3]/30`
                      : `${chip.cls} opacity-80 hover:opacity-100`
                  }`}
                >
                  {chip.label}
                </button>
              )
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Cari nama, NIP, domisili..."
              className="w-full h-10 pl-10 pr-8 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 text-[13px] sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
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
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* DataTable with Pagination + thead Filters */}
      <DataTable
        headers={tableHeaders}
        paginationMeta={paginationMeta}
        onPageChange={setPage}
        minWidth="min-w-[960px]"
        emptyState={
          <div className="flex flex-col items-center justify-center py-6 gap-2.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-0.5 text-center">
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Tidak ada petugas yang sesuai filter
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Ubah atau reset filter pencarian untuk melihat daftar petugas.
              </div>
            </div>
          </div>
        }
      >
        {paginatedRows.map((peg) => {
          const canServe = peg.bisa_bertugas === 'Ya'

          return (
            <tr
              key={peg.nip}
              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors text-xs"
            >
              <td className="py-3.5 px-6">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-[#175CD3] dark:text-blue-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {peg.nama}
                    </div>
                    <div className="text-xs text-slate-500 font-medium tabular-nums">
                      NIP. {peg.nip}
                    </div>
                  </div>
                </div>
              </td>

              <td className="py-3.5 px-6">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {peg.tim_kerja}
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>
                    {peg.domisili_kecamatan || peg.domisili_kota
                      ? [
                          peg.domisili_kecamatan ? `Kec. ${peg.domisili_kecamatan}` : '',
                          peg.domisili_kota || '',
                        ]
                          .filter(Boolean)
                          .join(', ')
                      : 'Domisili belum diisi'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingDomisili({
                        nip: peg.nip,
                        nama: peg.nama,
                        domisili_kecamatan: peg.domisili_kecamatan || '',
                        domisili_kota: peg.domisili_kota || '',
                      })
                    }
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-xs font-semibold text-[#175CD3] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer transition-colors"
                    title="Atur Domisili"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Atur</span>
                  </button>
                </div>
              </td>

              <td className="py-3.5 px-6">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePegawai?.(peg.nip, {
                      bisa_bertugas: canServe ? 'Tidak' : 'Ya',
                      status_tugas: canServe ? '' : peg.status_tugas || 'Hanya Dalam Kota',
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                    canServe
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 border-rose-200/70 dark:bg-rose-950/40 dark:text-rose-300'
                  }`}
                  title="Klik untuk ubah status ketersediaan"
                >
                  {canServe ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Bisa Bertugas</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Tidak Bisa</span>
                    </>
                  )}
                </button>
              </td>

              <td className="py-3.5 px-6">
                {canServe ? (
                  <div className="w-44">
                    <SearchableSelect
                      compact
                      isClearable={false}
                      options={['Hanya Dalam Kota', 'Bisa Luar Kota']}
                      value={peg.status_tugas || 'Hanya Dalam Kota'}
                      onChange={(val) =>
                        onUpdatePegawai?.(peg.nip, {
                          status_tugas: String(val || 'Hanya Dalam Kota'),
                        })
                      }
                      placeholder="Area Tugas..."
                    />
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 font-medium">
                    {peg.catatan || '-'}
                  </span>
                )}
              </td>

              <td className="py-3.5 px-6">
                <div className="w-40 space-y-1">
                  <SearchableSelect
                    compact
                    isClearable
                    isDisabled={!canServe}
                    options={['Koordinator', 'IT', 'Pengawas']}
                    value={peg.jabatan_final || ''}
                    onChange={(val) => {
                      const nextRole = String(val || '')
                      onUpdatePegawai?.(peg.nip, {
                        jabatan_final: nextRole,
                        status_verifikasi: nextRole ? 'approved' : peg.status_verifikasi,
                      })
                    }}
                    placeholder="Pilih Jabatan..."
                  />
                  {peg.jabatan_aktual && peg.jabatan_aktual !== (peg.jabatan_final || '') && (
                    <div
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 truncate max-w-full"
                      title={`Jabatan aktual (sheet SDM): ${peg.jabatan_aktual}`}
                    >
                      Aktual: {peg.jabatan_aktual}
                    </div>
                  )}
                </div>
              </td>
            </tr>
          )
        })}
      </DataTable>

      {/* Modal Atur Domisili Petugas */}
      {editingDomisili && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              onUpdatePegawai?.(editingDomisili.nip, {
                domisili_kecamatan: editingDomisili.domisili_kecamatan.trim(),
                domisili_kota: editingDomisili.domisili_kota.trim(),
              })
              setEditingDomisili(null)
            }}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Atur Domisili Petugas
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {editingDomisili.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDomisili(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Kecamatan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Bandung Wetan"
                  value={editingDomisili.domisili_kecamatan}
                  onChange={(e) =>
                    setEditingDomisili((prev) => ({
                      ...prev,
                      domisili_kecamatan: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#175CD3]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Kota Bandung"
                  value={editingDomisili.domisili_kota}
                  onChange={(e) =>
                    setEditingDomisili((prev) => ({
                      ...prev,
                      domisili_kota: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#175CD3]"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingDomisili(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Domisili
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
