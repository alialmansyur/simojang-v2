import { useEffect, useState, useCallback } from 'react'
import { X, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react'

const TOUR_STEPS = [
  {
    target: 'tour-event-select',
    tab: null,
    title: 'Pemilih Kegiatan',
    description:
      'Ganti kegiatan seleksi CAT yang sedang dikelola di sini (misalnya Seleksi CPNS 2026, PPPK 2026, atau Profiling ASN).',
  },
  {
    target: 'tour-btn-export',
    tab: null,
    title: 'Tombol Unduh Excel',
    description:
      'Ekspor seluruh hasil pemetaan petugas, titik lokasi, jabatan, dan tanggal tugas ke file Excel (.xlsx).',
  },
  {
    target: 'tour-btn-sync',
    tab: null,
    title: 'Tombol Sinkron ke Tim CAT',
    description:
      'Kirim dan sinkronkan hasil pemetaan petugas ke modul Manajemen Jadwal & Tim CAT sebagai dasar Surat Tugas.',
  },
  {
    target: 'tour-btn-add-tilok',
    tab: null,
    title: 'Tombol Tambah Tilok',
    description:
      'Tambahkan titik lokasi ujian baru beserta kapasitas PC, kategori (Dalam/Luar Kota), dan rentang tanggalnya.',
  },
  {
    target: 'tour-utilities',
    tab: null,
    title: 'Profil Aktif & Utilitas Halaman',
    description:
      'Menampilkan inisial pengguna aktif, tombol Panduan (?), pengalih Mode Gelap/Terang, Layar Penuh, dan Kunci Sesi.',
  },
  {
    target: 'tour-tabs',
    tab: null,
    title: 'Navigasi 5 Tab Kerja',
    description:
      'Beralih cepat antara Jadwal Tilok, Papan Status, Pemetaan Petugas, Jadwal Petugas, dan Daftar Petugas.',
  },
  {
    target: 'tour-timeline-filter',
    tab: 'timeline',
    title: 'Pencarian, Filter Area & Bulan',
    description:
      'Saring titik lokasi berdasarkan nama, area (Dalam/Luar Kota), serta ganti bulan dan tahun kalender.',
  },
  {
    target: 'tour-timeline-table',
    tab: 'timeline',
    title: 'Tabel Jadwal & Rekap Harian Tilok',
    description:
      'Pantau jarak antar jadwal lokasi. Klik nama lokasi atau batang biru/hijau untuk membuka popup grafik & rekap harian.',
  },
  {
    target: 'tour-status-board',
    tab: 'status',
    title: 'Papan Status Pelaksanaan',
    description:
      'Geser kartu lokasi antar kolom Persiapan, Sedang Berjalan, dan Selesai. Klik judul kartu atau ikon grafik untuk melihat rekap peserta.',
  },
  {
    target: 'tour-kanban-matrix',
    tab: 'mapping',
    title: 'Tabel Pemetaan Petugas (Kanban)',
    description:
      'Klik + Tambah di tiap sel Jabatan × Tilok atau geser kartu petugas. Sistem otomatis memvalidasi kuota & mencegah bentrok tanggal.',
  },
  {
    target: 'tour-schedule-calendar',
    tab: 'schedule',
    title: 'Kalender Jadwal Petugas (1–30)',
    description:
      'Lihat distribusi harian setiap pegawai dari tanggal 1–30 agar tidak ada petugas yang jadwalnya bertumpuk.',
  },
  {
    target: 'tour-member-table',
    tab: 'member',
    title: 'Daftar Petugas & Ketersediaan',
    description:
      'Kelola daftar pegawai dengan tab filter Bisa Bertugas / Tidak Bisa, ubah area tugas (Dalam/Luar Kota), dan tetapkan jabatan tim.',
  },
  {
    target: 'tour-rekap-tab',
    tab: 'rekap',
    title: 'Rekapitulasi Akumulasi Semua Tilok',
    description:
      'Pantau akumulasi rekap harian yang diinput petugas dari seluruh titik lokasi, lengkap dengan filter Tilok, Instansi, grafik, dan ekspor Excel.',
  },
]

export function CatMappingTourModal({ isOpen, onClose, onSwitchTab }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState(null)

  const current = TOUR_STEPS[stepIndex]
  const isFirst = stepIndex === 0
  const isLast = stepIndex === TOUR_STEPS.length - 1

  const measureTarget = useCallback(() => {
    if (!isOpen || !current?.target) return
    const el = document.querySelector(`[data-tour="${current.target}"]`)
    if (!el) {
      setRect(null)
      return
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    const r = el.getBoundingClientRect()
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    })
  }, [isOpen, current])

  useEffect(() => {
    if (!isOpen) return
    if (current?.tab && onSwitchTab) {
      onSwitchTab(current.tab)
    }
    const timer = setTimeout(measureTarget, 120)
    window.addEventListener('resize', measureTarget)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', measureTarget)
    }
  }, [isOpen, stepIndex, current, onSwitchTab, measureTarget])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
        setStepIndex(0)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const goToStep = (nextIdx) => {
    setStepIndex(nextIdx)
  }

  // Compute popover position near the highlighted rect
  const winW = typeof window !== 'undefined' ? window.innerWidth : 1200
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800
  const popWidth = Math.min(380, winW - 32)

  let popTop = winH / 2 - 110
  let popLeft = winW / 2 - popWidth / 2

  if (rect) {
    const spaceBelow = winH - (rect.top + rect.height)
    if (spaceBelow >= 220) {
      popTop = Math.min(rect.top + rect.height + 12, winH - 220)
    } else if (rect.top >= 220) {
      popTop = Math.max(16, rect.top - 210)
    } else {
      popTop = Math.max(16, winH - 230)
    }
    popLeft = Math.max(16, Math.min(rect.left, winW - popWidth - 16))
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto">
      {/* Backdrop when no rect, or Spotlight Box */}
      {rect ? (
        <div
          className="fixed rounded-xl ring-2 ring-[#175CD3] transition-all duration-200 pointer-events-none"
          style={{
            top: Math.max(0, rect.top - 4),
            left: Math.max(0, rect.left - 4),
            width: rect.width + 8,
            height: rect.height + 8,
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.68)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-slate-950/65" />
      )}

      {/* Floating Popover Card */}
      <div
        className="fixed z-50 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden transition-all duration-200"
        style={{
          top: popTop,
          left: popLeft,
          width: popWidth,
        }}
      >
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-400 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#175CD3] dark:text-blue-400">
                Panduan ({stepIndex + 1} dari {TOUR_STEPS.length})
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                {current.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose()
              setStepIndex(0)
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {current.description}
          </p>

          <div className="flex items-center gap-1 pt-1">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToStep(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === stepIndex
                    ? 'w-5 bg-[#175CD3]'
                    : 'w-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300'
                }`}
                aria-label={`Langkah ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose()
              setStepIndex(0)
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            Tutup
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose()
                  setStepIndex(0)
                } else {
                  goToStep(stepIndex + 1)
                }
              }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-semibold cursor-pointer"
            >
              <span>{isLast ? 'Selesai' : 'Lanjut'}</span>
              {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
