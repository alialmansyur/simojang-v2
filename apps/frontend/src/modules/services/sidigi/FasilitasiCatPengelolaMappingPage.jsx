import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  Kanban,
  CalendarDays,
  CalendarRange,
  Users,
  Columns3,
  Plus,
  X,
  Download,
  RefreshCw,
  RotateCw,
  LogOut,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  HelpCircle,
  AlertCircle,
  BarChart3,
  History,
  ShieldAlert,
} from 'lucide-react'
import { SearchableSelect } from '../../../components/ui/SearchableSelect'
import { CatMappingTimelineTab } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingTimelineTab'
import { CatMappingStatusBoardTab } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingStatusBoardTab'
import { CatMappingKanbanBoard } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingKanbanBoard'
import { CatMappingCalendarMatrix } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingCalendarMatrix'
import { CatMappingMemberTab } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingMemberTab'
import { CatMappingRekapitulasiTab } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingRekapitulasiTab'
import { CatMappingTilokRekapModal } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingTilokRekapModal'
import { CatMappingTourModal } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingTourModal'
import { CatMappingMutationModal } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingMutationModal'
import { CatMappingMutationLogModal } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingMutationLogModal'
import { CatMappingSkeleton } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/CatMappingSkeleton'
import { calcTilokQuotas } from '../../../components/shared/services/sidigi/cat/pengelola/mapping/mappingMockData'
import { catTimMappingApi } from '../../../services/catTimMappingApi'
import { getAuthSession, isAuthenticated as checkIsAuthenticated } from '../../../services/auth'
import { exportToXlsx } from '../../../utils/exportXlsxTable'

const PUBLIC_ACCESS_KEY = 'simojang_cat_mapping_actor'

function buildSsoActor() {
  if (!checkIsAuthenticated()) return null
  const session = getAuthSession()
  if (!session?.token) return null
  const user = session.user || session
  const nip = String(user.username || user.nip || '').trim()
  const nama = String(user.fullname || user.nama || nip || 'Pengelola CAT').trim()
  const peran = String(user.role || 'Pengelola CAT').trim()
  if (!nip) return null
  return { nip, nama, peran, mode: 'sso' }
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
}

export default function FasilitasiCatPengelolaMappingPage() {
  const navigate = useNavigate()

  const [verifiedActor, setVerifiedActor] = useState(() => buildSsoActor())
  const [accessDeniedError, setAccessDeniedError] = useState('')

  useEffect(() => {
    const onUnauthorized = (e) => {
      const status = Number(e?.detail?.status || 401)
      const msg = e?.detail?.message || ''
      if (status === 403) {
        setAccessDeniedError(msg || 'Akun Anda tidak memiliki akses ke Pemetaan Petugas CAT.')
        return
      }
      sessionStorage.removeItem(PUBLIC_ACCESS_KEY)
      setVerifiedActor(null)
    }
    window.addEventListener('cat-gate-unauthorized', onUnauthorized)
    return () => window.removeEventListener('cat-gate-unauthorized', onUnauthorized)
  }, [])
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem('simojang_theme')
      return saved ? saved === 'dark' : true
    } catch {
      return true
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    try {
      localStorage.setItem('simojang_theme', isDark ? 'dark' : 'light')
    } catch {
      // ignore storage errors
    }
  }, [isDark])

  const [activeTab, setActiveTab] = useState('rekap') // 'rekap' | 'timeline' | 'status' | 'mapping' | 'schedule' | 'member'
  const [events, setEvents] = useState([])
  const [selectedSeleksiId, setSelectedSeleksiId] = useState(null)
  const [tilokList, setTilokList] = useState([])
  const [tilokTeams, setTilokTeams] = useState([])
  const [udinSlots, setUdinSlots] = useState([])
  const [pegawaiList, setPegawaiList] = useState([])
  const [assignments, setAssignments] = useState([])
  const [crossEventAssignments, setCrossEventAssignments] = useState([])
  const [mutationLogs, setMutationLogs] = useState([])
  const [rekapSessions, setRekapSessions] = useState([])
  const [tilokRekapSessions, setTilokRekapSessions] = useState([])
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [mutatingAssignment, setMutatingAssignment] = useState(null)
  const [showMutationLog, setShowMutationLog] = useState(false)
  const [rekapTilok, setRekapTilok] = useState(null)
  const [showTour, setShowTour] = useState(false)
  const [showGapModal, setShowGapModal] = useState(false)

  const [showAddTilok, setShowAddTilok] = useState(false)
  const [showActiveUsersModal, setShowActiveUsersModal] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState([])

  const selectedEventObj = useMemo(
    () => events.find((e) => e.id === selectedSeleksiId) || events[0] || null,
    [events, selectedSeleksiId]
  )
  const selectedEvent = isLoadingData
    ? 'Memuat Kegiatan...'
    : (selectedEventObj?.label || 'Belum ada kegiatan (mulai 25 Des 2026)')
  const eventMode = selectedEventObj?.mode || 'PER_TILOK'
  const activeAssignments = assignments

  const loadWorkspaceData = useCallback(async (targetSeleksiId = null, { silent = false } = {}) => {
    if (!silent) {
      setIsLoadingData(true)
    }
    try {
      const bootRes = await catTimMappingApi.getBootstrap(targetSeleksiId)
      const boot = bootRes?.data || {}
      const loadedEvents = boot.events || []
      setEvents(loadedEvents)
      const effectiveId = targetSeleksiId || boot.activeEvent?.id || null
      if (boot.activeEvent?.id && !targetSeleksiId) {
        setSelectedSeleksiId(boot.activeEvent.id)
      }
      setTilokList(boot.tilokList || [])
      setTilokTeams(boot.tilokTeams || [])
      setUdinSlots(boot.udinSlots || [])
      setPegawaiList(boot.pegawaiPool || [])
      setAssignments(boot.assignments || [])
      setCrossEventAssignments(boot.crossEventAssignments || [])
      setMutationLogs(boot.mutationLogs || [])
      if (Array.isArray(boot.presence)) {
        setOnlineUsers(boot.presence)
      }
      if (effectiveId) {
        const rekapRes = await catTimMappingApi.getRekapitulasi({ seleksi_id: effectiveId })
        setRekapSessions(rekapRes?.data?.sessions || [])
      } else {
        setRekapSessions([])
      }
    } catch (err) {
      toast.error(err?.message || 'Gagal memuat data pemetaan dari server.')
    } finally {
      if (!silent) {
        setIsLoadingData(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!verifiedActor) return
    loadWorkspaceData(selectedSeleksiId)
  }, [verifiedActor, selectedSeleksiId, loadWorkspaceData])

  useEffect(() => {
    if (!rekapTilok?.id) {
      setTilokRekapSessions([])
      return
    }
    let cancelled = false
    catTimMappingApi
      .getRekapitulasiTilok(rekapTilok.id, selectedSeleksiId ? { seleksi_id: selectedSeleksiId } : undefined)
      .then((res) => {
        if (!cancelled) {
          setTilokRekapSessions(res?.data?.sessions || [])
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTilokRekapSessions(rekapSessions.filter((s) => s.tilok_id === rekapTilok.id))
        }
      })
    return () => {
      cancelled = true
    }
  }, [rekapTilok, selectedSeleksiId, rekapSessions])

  const incompleteTiloks = useMemo(() => {
    return tilokList
      .map((tilok) => {
        const quotas = calcTilokQuotas(tilok.kapasitas_pc)
        const tilokAssigns = assignments.filter((a) => a.tilok_id === tilok.id)
        const koor = tilokAssigns.filter((a) => a.role === 'Koordinator').length
        const it = tilokAssigns.filter((a) => a.role === 'IT').length
        const pengawas = tilokAssigns.filter((a) => a.role === 'Pengawas').length
        const missKoor = Math.max(0, quotas.Koordinator - koor)
        const missIt = Math.max(0, quotas.IT - it)
        const missPengawas = Math.max(0, quotas.Pengawas - pengawas)
        const totalMissing = missKoor + missIt + missPengawas
        return {
          tilok,
          missKoor,
          missIt,
          missPengawas,
          totalMissing,
        }
      })
      .filter((x) => x.totalMissing > 0)
  }, [tilokList, assignments])

  // Real-time presence heartbeat ke backend setiap 20 detik
  useEffect(() => {
    if (!verifiedActor) return

    let active = true
    const sendHeartbeat = async () => {
      try {
        const res = await catTimMappingApi.heartbeatPresence({
          nip: verifiedActor.nip,
          nama: verifiedActor.nama,
          peran: verifiedActor.peran || 'Pengelola CAT',
          active_tab: activeTab,
        })
        if (active && Array.isArray(res?.data)) {
          setOnlineUsers(res.data)
        }
      } catch {
        if (active) {
          setOnlineUsers((prev) =>
            prev.length > 0
              ? prev
              : [
                  {
                    nip: verifiedActor.nip,
                    nama: verifiedActor.nama,
                    peran: verifiedActor.peran || 'Pengelola CAT',
                    lastSeenText: 'Sedang aktif',
                  },
                ]
          )
        }
      }
    }

    sendHeartbeat()
    const interval = setInterval(sendHeartbeat, 20000)
    const handleUnload = () => {
      catTimMappingApi.leavePresenceKeepalive()
    }
    window.addEventListener('pagehide', handleUnload)
    window.addEventListener('beforeunload', handleUnload)

    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener('pagehide', handleUnload)
      window.removeEventListener('beforeunload', handleUnload)
    }
  }, [verifiedActor, activeTab])

  useEffect(() => {
    if (!verifiedActor) return
    return () => {
      catTimMappingApi.leavePresenceKeepalive()
    }
  }, [verifiedActor])

  useEffect(() => {
    if (!showAddTilok && !showGapModal && !showActiveUsersModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowAddTilok(false)
        setShowGapModal(false)
        setShowActiveUsersModal(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showAddTilok, showGapModal, showActiveUsersModal])
  const [newTilok, setNewTilok] = useState({
    nama: '',
    kapasitas_pc: 100,
    lokasi_kategori: 'Luar Kota',
    tanggal_mulai: '2026-11-02',
    tanggal_selesai: '2026-11-10',
    status_pelaksanaan: 'persiapan',
  })

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      toast.error('Browser tidak mengizinkan mode layar penuh otomatis.')
    }
  }

  const handleBackToHub = () => {
    catTimMappingApi.leavePresenceKeepalive()
    navigate('/layanan/fasilitasi-cat/pengelola')
  }

  const handleAssignPegawai = async (
    nip,
    tilokId,
    targetRole,
    customStart = '',
    customEnd = '',
    extra = {}
  ) => {
    const targetTilok = tilokList.find((t) => t.id === tilokId)
    const peg = pegawaiList.find((p) => p.nip === nip)
    try {
      const res = await catTimMappingApi.assignPegawai({
        nip,
        tilok_id: tilokId,
        tim_id: extra.timId || null,
        slot_id: extra.slotId || null,
        jadwal_id: extra.slotId || extra.timId || null,
        role: targetRole || peg?.jabatan_final || 'Pengawas',
        tugas_mulai: customStart || undefined,
        tugas_selesai: customEnd || undefined,
        actor_nip: verifiedActor?.nip,
      })
      if (res?.warning) {
        toast.warning(res.warning)
      }
      if (peg && targetTilok) {
        toast.success(`${peg.nama} ditambahkan ke ${targetTilok.nama}`)
      }
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal menambahkan petugas.')
    }
  }

  const handleMoveAssignment = async (assignId, tilokId, targetRole, extra = {}) => {
    const targetTilok = tilokList.find((t) => t.id === tilokId)
    try {
      const res = await catTimMappingApi.moveAssignment({
        id: assignId,
        tim_id: extra.timId,
        slot_id: extra.slotId,
        jadwal_id: extra.slotId || extra.timId,
        role: targetRole,
        start_date: extra.startDate,
        end_date: extra.endDate,
      })
      if (res?.warning) {
        toast.warning(res.warning)
      }
      if (targetTilok) {
        toast.success(`Petugas dipindahkan ke ${targetTilok.nama}`)
      }
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal memindahkan petugas.')
    }
  }

  const handleRemoveAssignment = async (assignId) => {
    try {
      await catTimMappingApi.deleteAssignment(assignId)
      toast.info('Petugas dikeluarkan dari titik lokasi')
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal menghapus penugasan.')
    }
  }

  const handleUpdateAssignmentDates = async (assignId, start, end) => {
    try {
      const res = await catTimMappingApi.updateAssignmentDates({
        id: assignId,
        tugas_mulai: start,
        tugas_selesai: end,
      })
      if (res?.warning) {
        toast.warning(res.warning)
      }
      toast.success('Jadwal petugas diperbarui')
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal memperbarui tanggal tugas.')
    }
  }

  const handleAddTeamToTilok = async (tilok, customData = {}) => {
    try {
      const res = await catTimMappingApi.createTeam({
        tilok_id: tilok.id,
        tim_label: customData.tim_label,
        tanggal_mulai: customData.tanggal_mulai || tilok.tanggal_mulai,
        tanggal_selesai: customData.tanggal_selesai || tilok.tanggal_selesai,
        actor_nip: verifiedActor?.nip,
      })
      const label = res?.data?.tim_label || customData.tim_label || 'Tim baru'
      toast.success(`${label} ditambahkan ke ${tilok.nama} (kapasitas tetap ${tilok.kapasitas_pc} PC)`)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal menambahkan tim.')
    }
  }

  const handleEditTeam = async (updatedTeam) => {
    try {
      await catTimMappingApi.updateTeam(updatedTeam)
      toast.success(`${updatedTeam.tim_label} diperbarui`)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal memperbarui tim.')
    }
  }

  const handleDeleteTeam = async (teamId) => {
    const target = tilokTeams.find((t) => t.id === teamId)
    try {
      await catTimMappingApi.deleteTeam(teamId)
      toast.info(`${target?.tim_label || 'Tim'} dihapus`)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal menghapus tim.')
    }
  }

  const handleMutateAssignment = async ({
    assignment,
    mode,
    targetNip,
    targetUnitId,
    effectiveDate,
    reason,
  }) => {
    try {
      await catTimMappingApi.mutateAssignment({
        tim_id_lama: assignment.id,
        jenis_mutasi: mode === 'replace' ? 'ganti_petugas' : 'pindah_tilok',
        nip_baru: targetNip,
        jadwal_id_tujuan: targetUnitId,
        tanggal_efektif: effectiveDate,
        alasan: reason,
        actor_nama: verifiedActor?.nama || verifiedActor?.nip,
      })
      toast.success('Mutasi petugas berhasil disimpan')
      setMutatingAssignment(null)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal memproses mutasi petugas.')
    }
  }

  const handleEditTilok = async (updatedTilok) => {
    try {
      await catTimMappingApi.updateTilok(updatedTilok)
      toast.success(`Titik lokasi "${updatedTilok.nama}" diperbarui`)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal memperbarui Tilok.')
    }
  }

  const handleDeleteTilok = async (tilokId) => {
    const target = tilokList.find((t) => t.id === tilokId)
    try {
      await catTimMappingApi.deleteTilok(tilokId)
      toast.info(`Titik lokasi "${target?.nama || ''}" dihapus`)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal menghapus Tilok.')
    }
  }

  const handleChangeTilokStatus = async (tilokId, targetStatus) => {
    const target = tilokList.find((t) => t.id === tilokId)
    if (!target || target.status_pelaksanaan === targetStatus) return
    setTilokList((prev) =>
      prev.map((t) => (t.id === tilokId ? { ...t, status_pelaksanaan: targetStatus } : t))
    )
    try {
      await catTimMappingApi.updateTilokStatus(tilokId, targetStatus)
      const labelMap = {
        persiapan: 'Persiapan',
        berjalan: 'Sedang Berjalan',
        selesai: 'Selesai',
      }
      toast.success(`${target.nama} dipindahkan ke ${labelMap[targetStatus] || targetStatus}`)
    } catch (err) {
      toast.error(err?.message || 'Gagal mengubah status Tilok.')
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    }
  }

  const handleUpdatePegawai = async (nip, patch) => {
    setPegawaiList((prev) =>
      prev.map((p) => (p.nip === nip ? { ...p, ...patch } : p))
    )
    try {
      await catTimMappingApi.updatePegawai({
        nip,
        ...patch,
        actor_nip: verifiedActor?.nip,
      })
      toast.success('Data petugas diperbarui')
    } catch (err) {
      toast.error(err?.message || 'Gagal memperbarui data petugas.')
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    }
  }

  const handleOpenAddTilok = (defaultStatus = 'persiapan') => {
    setNewTilok({
      nama: '',
      kapasitas_pc: 100,
      lokasi_kategori: 'Luar Kota',
      tanggal_mulai: '2026-11-02',
      tanggal_selesai: '2026-11-10',
      status_pelaksanaan: defaultStatus,
    })
    setShowAddTilok(true)
  }

  const handleAddTilok = async (e) => {
    e.preventDefault()
    if (!newTilok.nama.trim() || !selectedSeleksiId) return
    try {
      await catTimMappingApi.createTilok({
        seleksi_id: selectedSeleksiId,
        nama: newTilok.nama.trim(),
        kota: newTilok.lokasi_kategori,
        lokasi_kategori: newTilok.lokasi_kategori,
        kapasitas_pc: Math.max(10, Number(newTilok.kapasitas_pc || 50)),
        tanggal_mulai: newTilok.tanggal_mulai,
        tanggal_selesai: newTilok.tanggal_selesai,
        status_pelaksanaan: newTilok.status_pelaksanaan || 'persiapan',
        actor_nip: verifiedActor?.nip,
      })
      setShowAddTilok(false)
      toast.success(`Titik lokasi "${newTilok.nama.trim()}" ditambahkan`)
      await loadWorkspaceData(selectedSeleksiId, { silent: true })
    } catch (err) {
      toast.error(err?.message || 'Gagal menambahkan Tilok.')
    }
  }

  const handleExportExcel = () => {
    const pegawaiMap = new Map(pegawaiList.map((p) => [p.nip, p]))
    const tilokMap = new Map(tilokList.map((t) => [t.id, t]))

    const rows = assignments.map((a, idx) => {
      const peg = pegawaiMap.get(a.nip)
      const tilok = tilokMap.get(a.tilok_id)
      return {
        No: idx + 1,
        Kegiatan: selectedEvent,
        'Titik Lokasi': tilok?.nama || '-',
        'Kapasitas PC': tilok?.kapasitas_pc || 0,
        Jabatan: a.role,
        'Nama Petugas': peg?.nama || '-',
        NIP: a.nip,
        'Tim Kerja': peg?.tim_kerja || '-',
        'Tanggal Mulai': a.tugas_mulai || tilok?.tanggal_mulai || '-',
        'Tanggal Selesai': a.tugas_selesai || tilok?.tanggal_selesai || '-',
      }
    })

    exportToXlsx({
      filename: `Pemetaan_Petugas_${selectedEvent.replace(/\s+/g, '_')}.xlsx`,
      sheetName: 'Pemetaan Petugas',
      data: rows,
    })
  }

  const handleSyncToTimCat = async () => {
    if (!selectedSeleksiId) return
    try {
      const res = await catTimMappingApi.syncPengelola(selectedSeleksiId)
      toast.success(res?.message || 'Sinkronisasi ke Tim CAT berhasil.')
    } catch (err) {
      toast.error(err?.message || 'Gagal melakukan sinkronisasi ke Tim CAT.')
    }
  }

  // Jika belum login SIMOJANG, redirect langsung ke halaman login utama
  if (!verifiedActor) {
    return <Navigate to="/login?redirect=/tim-cat" replace />
  }

  // Jika sudah login SIMOJANG namun tidak terdaftar sebagai Pengelola CAT / ADM / KDL
  if (accessDeniedError) {
    return (
      <div className="min-h-[100dvh] bg-[#F7F9FC] dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[440px] rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Akses Terbatas
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {accessDeniedError}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('/layanan/fasilitasi-cat/pengelola')}
              className="flex-1 h-10 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              Ke Hub Pengelola
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex-1 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Ke Beranda
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (isLoadingData) {
    return <CatMappingSkeleton activeTab={activeTab} />
  }

  return (
    <div className="h-[100dvh] overflow-y-auto clean-scrollbar bg-[#F7F9FC] dark:bg-[#0B111E] px-4 sm:px-6 lg:px-8 py-4 space-y-4">
      {/* Compact SaaS Top Header: Judul + Pemilih Kegiatan + Utilitas & Aksi Utama */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight shrink-0">
            Pemetaan Petugas
          </h1>

          <div
            data-tour="tour-event-select"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 min-w-0"
          >
            <span className="text-slate-400 dark:text-slate-500 font-medium shrink-0 hidden sm:inline">•</span>
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Kegiatan
            </span>
            <div className="flex-1 min-w-0 sm:flex-none sm:w-72">
              <SearchableSelect
                compact
                isClearable={false}
                options={events.map((e) => ({ value: e.id, label: e.label }))}
                value={selectedSeleksiId}
                onChange={(val) => setSelectedSeleksiId(val ? Number(val) : null)}
                placeholder={isLoadingData ? 'Memuat...' : 'Pilih Kegiatan...'}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between xl:justify-end gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {mutationLogs.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMutationLog(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <History className="w-4 h-4 text-[#175CD3]" />
                <span>Riwayat Mutasi</span>
                <span className="px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#175CD3] dark:text-blue-300 text-xs font-bold tabular-nums">
                  {mutationLogs.length}
                </span>
              </button>
            )}
            {assignments.length > 0 && incompleteTiloks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowGapModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer"
                title="Lihat daftar lokasi yang kuota petugasnya belum lengkap"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{incompleteTiloks.length} Lokasi Belum Lengkap</span>
              </button>
            )}

            <button
              type="button"
              data-tour="tour-btn-export"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Unduh Excel</span>
            </button>

            <button
              type="button"
              data-tour="tour-btn-sync"
              onClick={handleSyncToTimCat}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#175CD3]" />
              <span>Sinkron ke Tim CAT</span>
            </button>

            <button
              type="button"
              data-tour="tour-btn-add-tilok"
              onClick={() => handleOpenAddTilok('persiapan')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-[13px] sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Tilok</span>
            </button>
          </div>

          <div data-tour="tour-utilities" className="flex items-center gap-2 pl-1 flex-wrap">
          {/* Real-time Active Users Avatar Stack with Hover Preview & Click Modal */}
          <div className="relative group/presence mr-1">
            <button
              type="button"
              onClick={() => setShowActiveUsersModal(true)}
              className="flex items-center -space-x-1.5 cursor-pointer focus:outline-none"
              title="Lihat daftar pengguna yang sedang aktif"
            >
              {onlineUsers.slice(0, 4).map((u, idx) => (
                <span
                  key={u.nip}
                  className={`relative w-7 h-7 rounded-full border-2 border-white dark:border-slate-900 text-white flex items-center justify-center text-xs font-semibold ${
                    idx === 0 ? 'bg-emerald-600' : 'bg-[#175CD3]'
                  }`}
                >
                  {getInitials(u.nama)}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-white dark:border-slate-900" />
                </span>
              ))}
              {onlineUsers.length > 4 && (
                <span className="w-7 h-7 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                  +{onlineUsers.length - 4}
                </span>
              )}
            </button>

            {/* Hover Preview Popover */}
            <div className="pointer-events-none opacity-0 group-hover/presence:opacity-100 transition-opacity duration-150 absolute left-0 sm:left-auto sm:right-0 top-9 z-40 w-60 max-w-[85vw] rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Sedang Mengakses ({onlineUsers.length})</span>
                <span className="text-[#175CD3] dark:text-blue-400">Klik untuk detail</span>
              </div>
              <div className="space-y-1.5">
                {onlineUsers.slice(0, 4).map((u) => (
                  <div key={u.nip} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {u.nama}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Aktif
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadWorkspaceData(selectedSeleksiId)}
            disabled={isLoadingData}
            className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
            title="Muat Ulang Data"
          >
            <RotateCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin text-[#175CD3]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowTour(true)}
            className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            title="Panduan Halaman"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            title={isDark ? 'Mode Terang' : 'Mode Gelap'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-[#175CD3]" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleBackToHub}
            className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            title="Kembali ke Hub Pengelola"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
        </div>
      </div>

      {/* Row 3: Underline Tab Bar */}
      <div
        data-tour="tour-tabs"
        className="border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-4 md:gap-4 lg:gap-6 pr-2 overflow-x-auto clean-scrollbar"
      >
        {[
          { id: 'rekap', label: 'Rekapitulasi', icon: BarChart3 },
          { id: 'timeline', label: 'Jadwal Tilok', icon: CalendarRange },
          { id: 'status', label: 'Papan Status', icon: Columns3 },
          { id: 'mapping', label: 'Pemetaan Petugas', icon: Kanban },
          { id: 'schedule', label: 'Jadwal Petugas', icon: CalendarDays },
          { id: 'member', label: 'Daftar Petugas', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-1.5 lg:gap-2 pb-3 text-xs lg:text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'text-[#175CD3] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-[#175CD3] dark:bg-blue-400" />
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'timeline' && (
        <CatMappingTimelineTab
          mode={eventMode}
          tilokList={tilokList}
          tilokTeams={tilokTeams}
          udinSlots={udinSlots}
          assignments={activeAssignments}
          crossEventAssignments={crossEventAssignments}
          onOpenTilokRekap={setRekapTilok}
        />
      )}

      {activeTab === 'status' && (
        <CatMappingStatusBoardTab
          tilokList={tilokList}
          pegawaiList={pegawaiList}
          assignments={activeAssignments}
          crossEventAssignments={crossEventAssignments}
          onChangeTilokStatus={handleChangeTilokStatus}
          onOpenAddTilok={handleOpenAddTilok}
          onOpenTilokRekap={setRekapTilok}
        />
      )}

      {activeTab === 'mapping' && (
        <CatMappingKanbanBoard
          mode={eventMode}
          tilokList={tilokList}
          tilokTeams={tilokTeams}
          udinSlots={udinSlots}
          pegawaiList={pegawaiList}
          assignments={activeAssignments}
          crossEventAssignments={crossEventAssignments}
          onAssignPegawai={handleAssignPegawai}
          onMoveAssignment={handleMoveAssignment}
          onRemoveAssignment={handleRemoveAssignment}
          onUpdateAssignmentDates={handleUpdateAssignmentDates}
          onEditTilok={handleEditTilok}
          onDeleteTilok={handleDeleteTilok}
          onOpenTilokRekap={setRekapTilok}
          onAddTeamToTilok={handleAddTeamToTilok}
          onEditTeam={handleEditTeam}
          onDeleteTeam={handleDeleteTeam}
          onOpenMutation={setMutatingAssignment}
        />
      )}

      {activeTab === 'schedule' && (
        <CatMappingCalendarMatrix
          mode={eventMode}
          tilokList={tilokList}
          tilokTeams={tilokTeams}
          udinSlots={udinSlots}
          pegawaiList={pegawaiList}
          assignments={activeAssignments}
          crossEventAssignments={crossEventAssignments}
        />
      )}

      {activeTab === 'member' && (
        <CatMappingMemberTab
          pegawaiList={pegawaiList}
          assignments={assignments}
          tilokList={tilokList}
          onUpdatePegawai={handleUpdatePegawai}
        />
      )}

      {activeTab === 'rekap' && (
        <CatMappingRekapitulasiTab
          tilokList={tilokList}
          sessions={rekapSessions}
        />
      )}

      {/* Modal Tour Guide */}
      <CatMappingTourModal
        isOpen={showTour}
        onClose={() => setShowTour(false)}
        onSwitchTab={(tab) => setActiveTab(tab)}
      />

      {/* Modal Mutasi / Ganti Petugas */}
      <CatMappingMutationModal
        assignment={mutatingAssignment}
        pegawaiList={pegawaiList}
        unitList={
          eventMode === 'PER_SESI_INSTANSI'
            ? udinSlots.map((s) => ({
                id: s.id,
                label: `${s.instansi_nama} — Sesi ${s.sesi} (${s.tanggal})`,
              }))
            : tilokTeams.map((t) => {
                const tilok = tilokList.find((tl) => tl.id === t.tilok_id)
                return {
                  id: t.id,
                  label: `${tilok?.nama || t.tilok_id} — ${t.tim_label}`,
                }
              })
        }
        onClose={() => setMutatingAssignment(null)}
        onSubmit={handleMutateAssignment}
      />

      {/* Modal Riwayat Mutasi */}
      <CatMappingMutationLogModal
        isOpen={showMutationLog}
        logs={mutationLogs}
        onClose={() => setShowMutationLog(false)}
      />

      {/* Modal Ringkasan Lokasi Belum Lengkap */}
      {showGapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden flex flex-col max-h-[82vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Lokasi Belum Lengkap ({incompleteTiloks.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar titik lokasi yang masih membutuhkan tambahan petugas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGapModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto clean-scrollbar divide-y divide-slate-100 dark:divide-slate-800">
              {incompleteTiloks.map(({ tilok, missKoor, missIt, missPengawas }) => (
                <div key={tilok.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                      {tilok.nama}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {missKoor > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                          Kurang {missKoor} Koordinator
                        </span>
                      )}
                      {missIt > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#175CD3] dark:text-blue-300 text-xs font-semibold">
                          Kurang {missIt} IT
                        </span>
                      )}
                      {missPengawas > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                          Kurang {missPengawas} Pengawas
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowGapModal(false)
                      setActiveTab('mapping')
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Atur
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengguna Sedang Aktif */}
      {showActiveUsersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Pengguna Sedang Mengakses ({onlineUsers.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar petugas yang sedang membuka halaman ini secara langsung.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowActiveUsersModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto clean-scrollbar divide-y divide-slate-100 dark:divide-slate-800">
              {onlineUsers.map((u, idx) => (
                <div key={u.nip} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`relative w-9 h-9 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0 ${
                        idx === 0 ? 'bg-emerald-600' : 'bg-[#175CD3]'
                      }`}
                    >
                      {getInitials(u.nama)}
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white dark:border-slate-900" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                        {u.nama}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        NIP. {u.nip}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {u.lastSeenText || 'Sedang aktif'}
                    </span>
                    <div className="text-xs text-slate-400 mt-0.5">{u.peran || 'Tim CAT'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Rekap Harian Per Tilok */}
      <CatMappingTilokRekapModal
        tilok={rekapTilok}
        sessions={tilokRekapSessions}
        onClose={() => setRekapTilok(null)}
      />

      {/* Modal Tambah Tilok */}
      {showAddTilok && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <form
            onSubmit={handleAddTilok}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden max-h-[90dvh] flex flex-col"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Tambah Titik Lokasi (Tilok)
              </h3>
              <button
                type="button"
                onClick={() => setShowAddTilok(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nama Titik Lokasi
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Tilok Mandiri Pemkab Sumedang"
                  value={newTilok.nama}
                  onChange={(e) => setNewTilok((prev) => ({ ...prev, nama: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#175CD3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Kapasitas (PC)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    required
                    value={newTilok.kapasitas_pc}
                    onChange={(e) =>
                      setNewTilok((prev) => ({ ...prev, kapasitas_pc: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#175CD3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Kategori Lokasi
                  </label>
                  <SearchableSelect
                    compact
                    isClearable={false}
                    options={['Dalam Kota', 'Luar Kota']}
                    value={newTilok.lokasi_kategori}
                    onChange={(val) =>
                      setNewTilok((prev) => ({
                        ...prev,
                        lokasi_kategori: String(val || 'Dalam Kota'),
                      }))
                    }
                    placeholder="Pilih Kategori..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={newTilok.tanggal_mulai}
                    onChange={(e) =>
                      setNewTilok((prev) => ({ ...prev, tanggal_mulai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={newTilok.tanggal_selesai}
                    onChange={(e) =>
                      setNewTilok((prev) => ({ ...prev, tanggal_selesai: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddTilok(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/80 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#175CD3] hover:bg-[#1249A8] text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Tilok
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
