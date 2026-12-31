import { useMemo, useState } from 'react'
import { X, ArrowLeftRight, AlertTriangle } from 'lucide-react'
import { SearchableSelect } from '../../../../../../ui/SearchableSelect'

export function CatMappingMutationModal({
  assignment,
  pegawaiList = [],
  unitList = [], // array of { id, label, tanggal_mulai, tanggal_selesai }
  onClose,
  onSubmit,
}) {
  const [mode, setMode] = useState('replace') // 'replace' | 'move'
  const [targetNip, setTargetNip] = useState('')
  const [targetUnitId, setTargetUnitId] = useState('')
  const [effectiveDate, setEffectiveDate] = useState(
    assignment?.tugas_mulai || new Date().toISOString().slice(0, 10)
  )
  const [reason, setReason] = useState('')

  const currentPegawai = useMemo(
    () => pegawaiList.find((p) => p.nip === assignment?.nip),
    [pegawaiList, assignment]
  )

  const replacementOptions = useMemo(() => {
    const requiredRole = assignment?.role || ''
    return pegawaiList
      .filter(
        (p) =>
          p.bisa_bertugas === 'Ya' &&
          p.nip !== assignment?.nip &&
          (!requiredRole || p.jabatan_final === requiredRole)
      )
      .map((p) => ({
        value: p.nip,
        label: `${p.nama} (${p.jabatan_final || 'Belum dipetakan'})`,
      }))
  }, [pegawaiList, assignment])

  const unitOptions = useMemo(() => {
    return unitList
      .filter((u) => u.id !== (assignment?.slot_id || assignment?.tim_id || assignment?.tilok_id))
      .map((u) => ({ value: u.id, label: u.label }))
  }, [unitList, assignment])

  if (!assignment) return null

  const hasSt = assignment.st_status === 'terbit_st'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (mode === 'replace' && !targetNip) return
    if (mode === 'move' && !targetUnitId) return
    onSubmit?.({
      assignment,
      mode,
      targetNip,
      targetUnitId,
      effectiveDate,
      reason: reason.trim() || (mode === 'replace' ? 'Pergantian petugas' : 'Pergeseran lokasi/tim'),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#175CD3] dark:text-blue-400 flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Mutasi / Ganti Petugas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentPegawai?.nama || assignment.nip} • {assignment.role}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {hasSt && (
            <div className="p-3 rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                Penugasan ini sudah terhubung ke <strong>{assignment.nomor_st || 'ST Terbit'}</strong>.
                Mutasi akan menandai status <strong>Perlu Revisi ST</strong> pada riwayat.
              </div>
            </div>
          )}

          {/* Mode Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/60">
            <button
              type="button"
              onClick={() => setMode('replace')}
              className={`py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                mode === 'replace'
                  ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Ganti Petugas
            </button>
            <button
              type="button"
              onClick={() => setMode('move')}
              className={`py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                mode === 'move'
                  ? 'bg-white dark:bg-slate-900 text-[#175CD3] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Pindah Tilok / Tim
            </button>
          </div>

          {mode === 'replace' ? (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Petugas Pengganti
              </label>
              <SearchableSelect
                options={replacementOptions}
                value={targetNip}
                onChange={(val) => setTargetNip(String(val || ''))}
                placeholder="Cari nama petugas pengganti..."
              />
            </div>
          ) : (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Tujuan Tilok / Tim / Sesi
              </label>
              <SearchableSelect
                options={unitOptions}
                value={targetUnitId}
                onChange={(val) => setTargetUnitId(String(val || ''))}
                placeholder="Cari tilok / tim tujuan..."
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Tanggal Efektif Mutasi
            </label>
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Alasan / Catatan Mutasi
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Digantikan mulai pertengahan jadwal / penguatan tim..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#175CD3]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={(mode === 'replace' && !targetNip) || (mode === 'move' && !targetUnitId)}
              className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white font-bold disabled:opacity-50 cursor-pointer"
            >
              Simpan Mutasi
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
