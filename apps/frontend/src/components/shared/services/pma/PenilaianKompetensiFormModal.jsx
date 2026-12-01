import { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { X, Save, Loader2, Award, AlertTriangle, CheckCircle2 } from 'lucide-react'
import {
  storePenilaianKompetensiData,
  fetchPenilaianKompetensiOptions,
  fetchPenilaianKompetensiTargets,
} from '../../../../services/api/pmaServicesApi'
import { SearchableInstansiSelect } from './SearchableInstansiSelect'

const SUMBER_OPTIONS = ['CACT', 'Integrasi Data', 'ProASN']

export function PenilaianKompetensiFormModal({
  isOpen,
  onClose,
  onSuccess,
  editingItem = null,
  initialData = null,
}) {
  const activeItem = editingItem || initialData
  const isEdit = Boolean(activeItem?.id || activeItem?.uid)

  const buildInitialForm = (item) => {
    if (item) {
      const normalizedSumber =
        String(item.metode || '').replace(/\s+/g, '').toLowerCase() === 'proasn'
          ? 'ProASN'
          : String(item.metode || '').toLowerCase().startsWith('cact')
            ? 'CACT'
            : item.metode || 'CACT'

      return {
        key: item.uid || item.id || '',
        instansi: item.instansi_id ? String(item.instansi_id) : '',
        tahun: String(item.tahun || (item.tanggal ? String(item.tanggal).slice(0, 4) : '2026')),
        jenis_jabatan_nama: item.jenis_jabatan_nama || 'Fungsional',
        jenis_kelompok_jabatan: item.jenis_kelompok_jabatan || '',
        jenjang_jf: item.jenjang_jf || '',
        jabatan_id: item.jabatan_id ? String(item.jabatan_id) : '',
        metode: normalizedSumber,
        total_peserta: item.total_peserta ?? '',
      }
    }
    return {
      key: '',
      instansi: '',
      tahun: '2026',
      jenis_jabatan_nama: 'Fungsional',
      jenis_kelompok_jabatan: '',
      jenjang_jf: '',
      jabatan_id: '',
      metode: 'CACT',
      total_peserta: '',
    }
  }

  const [formData, setFormData] = useState(() => buildInitialForm(activeItem))
  const [prevSyncKey, setPrevSyncKey] = useState(
    () => `${isOpen ? '1' : '0'}:${activeItem?.uid || activeItem?.id || 'new'}`
  )
  const [jabatanOptions, setJabatanOptions] = useState([])
  const [yearOptions, setYearOptions] = useState(['2026', '2025', '2024', '2023'])
  const [proasnTargetInfo, setProasnTargetInfo] = useState(null)
  const [isCheckingTarget, setIsCheckingTarget] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const currentSyncKey = `${isOpen ? '1' : '0'}:${activeItem?.uid || activeItem?.id || 'new'}`
  if (currentSyncKey !== prevSyncKey) {
    setPrevSyncKey(currentSyncKey)
    if (isOpen) {
      setFormData(buildInitialForm(activeItem))
      setErrorMsg('')
    }
  }

  useEffect(() => {
    if (!isOpen) return undefined
    let active = true
    fetchPenilaianKompetensiOptions()
      .then((res) => {
        if (!active) return
        if (Array.isArray(res?.jabatan_options)) {
          setJabatanOptions(res.jabatan_options)
        }
        if (Array.isArray(res?.years) && res.years.length > 0) {
          setYearOptions(res.years.map(String))
        }
      })
      .catch((err) => console.warn('Gagal memuat opsi referensi kompetensi:', err))
    return () => {
      active = false
    }
  }, [isOpen])

  // Check ProASN target when sumber === 'ProASN' and instansi + tahun are selected
  useEffect(() => {
    if (!isOpen || formData.metode !== 'ProASN' || !formData.instansi || !formData.tahun) {
      setProasnTargetInfo(null)
      return undefined
    }
    let active = true
    setIsCheckingTarget(true)
    fetchPenilaianKompetensiTargets({ tahun: formData.tahun })
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.data) ? res.data : []
        const match = rows.find((r) => String(r.instansi_id) === String(formData.instansi))
        setProasnTargetInfo(match || null)
      })
      .catch(() => {
        if (active) setProasnTargetInfo(null)
      })
      .finally(() => {
        if (active) setIsCheckingTarget(false)
      })
    return () => {
      active = false
    }
  }, [isOpen, formData.metode, formData.instansi, formData.tahun])

  useEffect(() => {
    if (!isOpen) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handler = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose?.()
    }
    window.addEventListener('keydown', handler)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handler)
    }
  }, [isOpen, isSubmitting, onClose])

  const jenisJabatanList = useMemo(() => {
    const set = new Set(jabatanOptions.map((o) => o.jenis_jabatan_nama))
    return set.size > 0 ? Array.from(set) : ['Struktural', 'Fungsional', 'Pelaksana']
  }, [jabatanOptions])

  const kelompokList = useMemo(() => {
    const filtered = jabatanOptions.filter(
      (o) => o.jenis_jabatan_nama === formData.jenis_jabatan_nama
    )
    return Array.from(new Set(filtered.map((o) => o.jenis_kelompok_jabatan)))
  }, [jabatanOptions, formData.jenis_jabatan_nama])

  const jenjangList = useMemo(() => {
    const filtered = jabatanOptions.filter(
      (o) =>
        o.jenis_jabatan_nama === formData.jenis_jabatan_nama &&
        o.jenis_kelompok_jabatan === formData.jenis_kelompok_jabatan &&
        o.jenjang_jf !== ''
    )
    return Array.from(new Set(filtered.map((o) => o.jenjang_jf)))
  }, [jabatanOptions, formData.jenis_jabatan_nama, formData.jenis_kelompok_jabatan])

  const resolvedJabatanId = useMemo(() => {
    const match = jabatanOptions.find(
      (o) =>
        o.jenis_jabatan_nama === formData.jenis_jabatan_nama &&
        o.jenis_kelompok_jabatan === formData.jenis_kelompok_jabatan &&
        String(o.jenjang_jf || '') === String(jenjangList.length > 0 ? formData.jenjang_jf : '')
    )
    return match ? String(match.id) : formData.jabatan_id
  }, [jabatanOptions, formData.jenis_jabatan_nama, formData.jenis_kelompok_jabatan, formData.jenjang_jf, formData.jabatan_id, jenjangList])

  if (!isOpen || typeof document === 'undefined') return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.instansi) {
      setErrorMsg('Pilih instansi kerja terlebih dahulu.')
      return
    }
    if (!formData.tahun) {
      setErrorMsg('Tahun penilaian kompetensi wajib diisi.')
      return
    }
    if (!resolvedJabatanId) {
      setErrorMsg('Pilih jenis jabatan, kelompok jabatan, dan jenjang JF dengan lengkap.')
      return
    }
    if (formData.total_peserta === '' || isNaN(Number(formData.total_peserta)) || Number(formData.total_peserta) < 0) {
      setErrorMsg('Jumlah PNS wajib diisi angka yang valid (>= 0).')
      return
    }

    try {
      setIsSubmitting(true)
      setErrorMsg('')

      await storePenilaianKompetensiData({
        key: formData.key,
        instansi: formData.instansi,
        tahun: formData.tahun,
        jabatan_id: resolvedJabatanId,
        jenis_jabatan_nama: formData.jenis_jabatan_nama,
        jenis_kelompok_jabatan: formData.jenis_kelompok_jabatan,
        jenjang_jf: jenjangList.length > 0 ? formData.jenjang_jf : '',
        metode: formData.metode,
        total_peserta: Number(formData.total_peserta),
      })

      if (onSuccess) onSuccess()
      onClose()
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan data Penilaian Kompetensi.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasValidProasnTarget = proasnTargetInfo && Number(proasnTargetInfo.target_pns || 0) > 0

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Ubah Data Penilaian Kompetensi' : 'Tambah Data Penilaian Kompetensi'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose?.()
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/65 backdrop-blur-xs modal-backdrop-animated"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto flex flex-col modal-dialog-animated">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isEdit ? 'Ubah Data Penilaian Kompetensi' : 'Tambah Data Penilaian Kompetensi'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Layanan 39 — CACT, Integrasi Data & ProASN
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/40 text-xs text-rose-700 dark:text-rose-300 font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Instansi */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Instansi Kerja <span className="text-rose-500">*</span>
            </label>
            <SearchableInstansiSelect
              name="instansi"
              value={formData.instansi}
              onChange={(val) =>
                setFormData((prev) => ({
                  ...prev,
                  instansi: typeof val === 'object' && val?.target ? val.target.value : val,
                }))
              }
              initialLabel={activeItem?.instansi_nama || activeItem?.instansi_name || activeItem?.instansi}
              placeholder="Cari nama instansi pemerintah daerah..."
              required
            />
          </div>

          {/* Tahun, Sumber, Jumlah PNS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Tahun <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.tahun}
                onChange={(e) => setFormData((prev) => ({ ...prev, tahun: e.target.value }))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Sumber Data <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.metode}
                onChange={(e) => setFormData((prev) => ({ ...prev, metode: e.target.value }))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
              >
                {SUMBER_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Jumlah PNS <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.total_peserta}
                onChange={(e) => setFormData((prev) => ({ ...prev, total_peserta: e.target.value }))}
                placeholder="120"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-bold"
              />
            </div>
          </div>

          {/* ProASN Target Status Banner */}
          {formData.metode === 'ProASN' && formData.instansi && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                isCheckingTarget
                  ? 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-300'
                  : hasValidProasnTarget
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800/50 dark:text-emerald-300'
                    : 'bg-amber-50/90 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800/50 dark:text-amber-300'
              }`}
            >
              {isCheckingTarget ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Memeriksa target ProASN instansi...</span>
                </>
              ) : hasValidProasnTarget ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Target ProASN {formData.tahun}:{' '}
                    <strong>{Number(proasnTargetInfo.target_pns).toLocaleString('id-ID')} PNS</strong>{' '}
                    (Realisasi saat ini: {Number(proasnTargetInfo.realisasi_proasn || 0).toLocaleString('id-ID')} PNS)
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Target ProASN tahun <strong>{formData.tahun}</strong> untuk instansi ini belum ditetapkan. Silakan atur pada tab <strong>Target & Capaian ProASN</strong> sebelum menyimpan.
                  </span>
                </>
              )}
            </div>
          )}

          {/* Cascading Jabatan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Jenis Jabatan <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.jenis_jabatan_nama}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    jenis_jabatan_nama: e.target.value,
                    jenis_kelompok_jabatan: '',
                    jenjang_jf: '',
                    jabatan_id: '',
                  }))
                }
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
              >
                {jenisJabatanList.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Kelompok Jabatan <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.jenis_kelompok_jabatan}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    jenis_kelompok_jabatan: e.target.value,
                    jenjang_jf: '',
                    jabatan_id: '',
                  }))
                }
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
              >
                <option value="">-- Pilih Kelompok --</option>
                {kelompokList.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Jenjang JF {jenjangList.length > 0 && <span className="text-rose-500">*</span>}
              </label>
              <select
                value={jenjangList.length > 0 ? formData.jenjang_jf : ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, jenjang_jf: e.target.value }))}
                disabled={jenjangList.length === 0}
                required={jenjangList.length > 0}
                className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {jenjangList.length === 0 ? (
                  <option value="">Non-JF</option>
                ) : (
                  <>
                    <option value="">-- Pilih Jenjang --</option>
                    {jenjangList.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-[#175CD3] hover:bg-[#1550B8] active:bg-[#124196] text-white shadow-2xs hover:shadow-xs disabled:opacity-50 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{isEdit ? 'Perbarui Data' : 'Simpan Data'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
