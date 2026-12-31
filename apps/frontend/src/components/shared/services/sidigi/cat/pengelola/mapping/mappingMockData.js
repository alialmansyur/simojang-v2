export function calcTilokQuotas(kapasitasPc = 50) {
  const pc = Math.max(1, Number(kapasitasPc || 50))
  return {
    Koordinator: 1,
    IT: Math.ceil(pc / 50),
    Pengawas: Math.ceil(pc / 25),
    'Petugas registrasi': null,
    'Pemeriksa berkas': null,
    'Petugas body checking': null,
    'Petugas keamanan internal': null,
    'Petugas penitipan barang': null,
    'Petugas kebersihan': null,
    total() {
      return this.Koordinator + this.IT + this.Pengawas
    },
  }
}

export const EVENT_CONFIGS = [
  { id: 'Seleksi CPNS 2026', label: 'Seleksi CPNS 2026', mode: 'PER_TILOK' },
  { id: 'UDIN / CACT 2026', label: 'UDIN / CACT 2026', mode: 'PER_SESI_INSTANSI' },
  { id: 'Seleksi PPPK 2026', label: 'Seleksi PPPK 2026', mode: 'PER_TILOK' },
  { id: 'Profiling ASN 2026', label: 'Profiling ASN 2026', mode: 'PER_SESI_INSTANSI' },
]

export const ROLE_LIST = [
  'Koordinator',
  'IT',
  'Pengawas',
  'Petugas registrasi',
  'Pemeriksa berkas',
  'Petugas body checking',
  'Petugas keamanan internal',
  'Petugas penitipan barang',
  'Petugas kebersihan',
]

export const ROLE_META = {
  Koordinator: {
    label: 'Koordinator',
    short: 'Koor',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    blockClass: 'bg-amber-500 text-white border-amber-600',
    dotClass: 'bg-amber-500',
  },
  IT: {
    label: 'IT',
    short: 'IT',
    badgeClass:
      'bg-blue-50 text-[#175CD3] border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
    blockClass: 'bg-[#175CD3] text-white border-blue-700',
    dotClass: 'bg-[#175CD3]',
  },
  Pengawas: {
    label: 'Pengawas',
    short: 'Pengawas',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    blockClass: 'bg-emerald-600 text-white border-emerald-700',
    dotClass: 'bg-emerald-600',
  },
  'Petugas registrasi': {
    label: 'Petugas registrasi',
    short: 'Registrasi',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    blockClass: 'bg-sky-600 text-white border-sky-700',
    dotClass: 'bg-sky-600',
  },
  'Pemeriksa berkas': {
    label: 'Pemeriksa berkas',
    short: 'Berkas',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800',
    blockClass: 'bg-violet-600 text-white border-violet-700',
    dotClass: 'bg-violet-600',
  },
  'Petugas body checking': {
    label: 'Petugas body checking',
    short: 'Body Check',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    blockClass: 'bg-rose-600 text-white border-rose-700',
    dotClass: 'bg-rose-600',
  },
  'Petugas keamanan internal': {
    label: 'Petugas keamanan internal',
    short: 'Keamanan',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800',
    blockClass: 'bg-orange-600 text-white border-orange-700',
    dotClass: 'bg-orange-600',
  },
  'Petugas penitipan barang': {
    label: 'Petugas penitipan barang',
    short: 'Penitipan',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
    blockClass: 'bg-teal-600 text-white border-teal-700',
    dotClass: 'bg-teal-600',
  },
  'Petugas kebersihan': {
    label: 'Petugas kebersihan',
    short: 'Kebersihan',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    blockClass: 'bg-indigo-600 text-white border-indigo-700',
    dotClass: 'bg-indigo-600',
  },
}

export const TIM_KERJA_OPTIONS = [
  'Semua Tim Kerja',
  'Pengangkatan & Mutasi',
  'Status & Pemberhentian',
  'Pembinaan Manajemen ASN',
  'Pengawasan & Pengendalian',
  'SIDIGI',
  'Tata Usaha',
]

export const STATUS_PELAKSANAAN_COLUMNS = [
  {
    id: 'akan_datang',
    label: 'Akan Datang',
    dotClass: 'bg-sky-500',
  },
  {
    id: 'persiapan',
    label: 'Persiapan',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'berjalan',
    label: 'Sedang Berjalan',
    dotClass: 'bg-[#175CD3]',
  },
  {
    id: 'selesai',
    label: 'Selesai',
    dotClass: 'bg-emerald-500',
  },
]

export function computeAutoTilokStatus(tilok) {
  const start = tilok?.tanggal_mulai || ''
  if (!start) return 'akan_datang'
  const end = tilok?.tanggal_selesai || start

  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

  const startDt = new Date(`${start}T00:00:00`)
  if (isNaN(startDt.getTime())) return tilok?.status_pelaksanaan || 'akan_datang'
  startDt.setDate(startDt.getDate() - 2)
  const hMinus2Str = `${startDt.getFullYear()}-${pad(startDt.getMonth() + 1)}-${pad(startDt.getDate())}`

  if (todayStr < hMinus2Str) return 'akan_datang'
  if (todayStr < start) return 'persiapan'
  if (todayStr <= end) return 'berjalan'
  return 'selesai'
}

export const INITIAL_TILOK_LIST = [
  {
    id: 'tilok-1',
    nama: 'Lab CAT Kanreg III Bandung',
    kota: 'Kota Bandung',
    lokasi_kategori: 'Dalam Kota',
    kapasitas_pc: 200,
    tanggal_mulai: '2026-11-02',
    tanggal_selesai: '2026-11-12',
    status_pelaksanaan: 'berjalan',
  },
  {
    id: 'tilok-2',
    nama: 'Tilok Sabuga ITB Bandung',
    kota: 'Kota Bandung',
    lokasi_kategori: 'Dalam Kota',
    kapasitas_pc: 500,
    tanggal_mulai: '2026-11-03',
    tanggal_selesai: '2026-11-10',
    status_pelaksanaan: 'berjalan',
  },
  {
    id: 'tilok-3',
    nama: 'Tilok Pemkab Bandung (Soreang)',
    kota: 'Kab. Bandung',
    lokasi_kategori: 'Dalam Kota',
    kapasitas_pc: 150,
    tanggal_mulai: '2026-11-05',
    tanggal_selesai: '2026-11-09',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-4',
    nama: 'Tilok Pemkot Bekasi',
    kota: 'Kota Bekasi',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 300,
    tanggal_mulai: '2026-11-04',
    tanggal_selesai: '2026-11-11',
    status_pelaksanaan: 'berjalan',
  },
  {
    id: 'tilok-5',
    nama: 'Tilok Pemkab Bogor',
    kota: 'Kab. Bogor',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 400,
    tanggal_mulai: '2026-11-06',
    tanggal_selesai: '2026-11-14',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-6',
    nama: 'Tilok Pemkot Cirebon',
    kota: 'Kota Cirebon',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 150,
    tanggal_mulai: '2026-11-08',
    tanggal_selesai: '2026-11-12',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-7',
    nama: 'Tilok Pemkab Garut',
    kota: 'Kab. Garut',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 100,
    tanggal_mulai: '2026-11-10',
    tanggal_selesai: '2026-11-13',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-8',
    nama: 'Tilok Pemkot Tasikmalaya',
    kota: 'Kota Tasikmalaya',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 150,
    tanggal_mulai: '2026-11-12',
    tanggal_selesai: '2026-11-16',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-9',
    nama: 'Tilok Pemkab Karawang',
    kota: 'Kab. Karawang',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 200,
    tanggal_mulai: '2026-11-14',
    tanggal_selesai: '2026-11-18',
    status_pelaksanaan: 'selesai',
  },
  {
    id: 'tilok-10',
    nama: 'Tilok Pemkab Sukabumi',
    kota: 'Kab. Sukabumi',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 100,
    tanggal_mulai: '2026-11-16',
    tanggal_selesai: '2026-11-19',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-11',
    nama: 'Tilok Pemkot Serang',
    kota: 'Kota Serang',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 250,
    tanggal_mulai: '2026-11-18',
    tanggal_selesai: '2026-11-23',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-12',
    nama: 'Tilok Pemkot Tangsel',
    kota: 'Kota Tangerang Selatan',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 300,
    tanggal_mulai: '2026-11-20',
    tanggal_selesai: '2026-11-26',
    status_pelaksanaan: 'persiapan',
  },
  {
    id: 'tilok-13',
    nama: 'Tilok Pemkab Pandeglang',
    kota: 'Kab. Pandeglang',
    lokasi_kategori: 'Luar Kota',
    kapasitas_pc: 50,
    tanggal_mulai: '2026-11-22',
    tanggal_selesai: '2026-11-24',
    status_pelaksanaan: 'selesai',
  },
]

export const INITIAL_PEGAWAI_POOL = [
  {
    nip: '199707252024211004',
    nama: 'Ali Al Mansyur',
    tim_kerja: 'SIDIGI',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Antapani',
    jabatan_usulan: 'IT',
    jabatan_final: 'IT',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: 'Siap support jaringan & server.',
  },
  {
    nip: '198504122010011011',
    nama: 'Rudi Hartono',
    tim_kerja: 'SIDIGI',
    domisili_kota: 'Kota Cimahi',
    domisili_kecamatan: 'Cimahi Tengah',
    jabatan_usulan: 'Koordinator',
    jabatan_final: 'Koordinator',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: 'Berpengalaman koordinator tilok besar.',
  },
  {
    nip: '199008172015022003',
    nama: 'Dewi Sartika',
    tim_kerja: 'Pembinaan Manajemen ASN',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Coblong',
    jabatan_usulan: 'Pengawas',
    jabatan_final: 'Pengawas',
    bisa_bertugas: 'Ya',
    status_tugas: 'Hanya Dalam Kota',
    status_verifikasi: 'approved',
    catatan: 'Area Bandung Raya.',
  },
  {
    nip: '198811032014031002',
    nama: 'Budi Santoso',
    tim_kerja: 'SIDIGI',
    domisili_kota: 'Kab. Bandung',
    domisili_kecamatan: 'Baleendah',
    jabatan_usulan: 'IT',
    jabatan_final: 'IT',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: '',
  },
  {
    nip: '199203212018012005',
    nama: 'Siti Aminah',
    tim_kerja: 'Tata Usaha',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Buahbatu',
    jabatan_usulan: 'Pengawas',
    jabatan_final: 'Pengawas',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: '',
  },
  {
    nip: '198709142012121001',
    nama: 'Ahmad Fauzi',
    tim_kerja: 'Pengangkatan & Mutasi',
    domisili_kota: 'Kota Bekasi',
    domisili_kecamatan: 'Bekasi Timur',
    jabatan_usulan: 'IT',
    jabatan_final: 'IT',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: 'Domisili Bekasi.',
  },
  {
    nip: '198302192009011007',
    nama: 'Hendra Wijaya',
    tim_kerja: 'Pengawasan & Pengendalian',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Arcamanik',
    jabatan_usulan: 'Koordinator',
    jabatan_final: 'Koordinator',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: '',
  },
  {
    nip: '199506102020122008',
    nama: 'Nadia Putri',
    tim_kerja: 'Status & Pemberhentian',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Sukajadi',
    jabatan_usulan: 'Pengawas',
    jabatan_final: 'Pengawas',
    bisa_bertugas: 'Ya',
    status_tugas: 'Hanya Dalam Kota',
    status_verifikasi: 'approved',
    catatan: 'Hanya bisa dalam kota.',
  },
  {
    nip: '199401282019021004',
    nama: 'Dimas Pratama',
    tim_kerja: 'SIDIGI',
    domisili_kota: 'Kab. Bandung Barat',
    domisili_kecamatan: 'Lembang',
    jabatan_usulan: 'IT',
    jabatan_final: 'IT',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: '',
  },
  {
    nip: '198912052015042001',
    nama: 'Ratna Sari',
    tim_kerja: 'Pembinaan Manajemen ASN',
    domisili_kota: 'Kota Bogor',
    domisili_kecamatan: 'Bogor Tengah',
    jabatan_usulan: 'Koordinator',
    jabatan_final: 'Koordinator',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'approved',
    catatan: 'Siap Tilok Bogor / Tangsel.',
  },
  {
    nip: '199605112022031002',
    nama: 'Fajar Nugraha',
    tim_kerja: 'Tata Usaha',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Kiaracondong',
    jabatan_usulan: 'IT',
    jabatan_final: '',
    bisa_bertugas: 'Ya',
    status_tugas: 'Bisa Luar Kota',
    status_verifikasi: 'pending',
    catatan: 'Menunggu verifikasi & mapping jabatan.',
  },
  {
    nip: '199107302018032009',
    nama: 'Lestari Wulandari',
    tim_kerja: 'Pengangkatan & Mutasi',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Cicendo',
    jabatan_usulan: 'Pengawas',
    jabatan_final: '',
    bisa_bertugas: 'Ya',
    status_tugas: 'Hanya Dalam Kota',
    status_verifikasi: 'pending',
    catatan: 'Bersedia di Lab Kanreg III atau Sabuga.',
  },
  {
    nip: '198603182011011006',
    nama: 'Eko Prasetyo',
    tim_kerja: 'Pengawasan & Pengendalian',
    domisili_kota: 'Kota Bandung',
    domisili_kecamatan: 'Ujungberung',
    jabatan_usulan: 'Pengawas',
    jabatan_final: '',
    bisa_bertugas: 'Tidak',
    status_tugas: '',
    status_verifikasi: 'pending',
    catatan: 'Sedang mengikuti Diklat Pim.',
  },
]

export const INITIAL_ASSIGNMENTS = [
  {
    id: 'assign-1',
    nip: '199707252024211004',
    tilok_id: 'tilok-1',
    tim_id: 'tim-1-1',
    role: 'IT',
    tugas_mulai: '2026-11-02',
    tugas_selesai: '2026-11-06',
    status_penugasan: 'aktif',
    st_status: 'terbit_st',
    nomor_st: 'ST/112/KR.III/2026',
  },
  {
    id: 'assign-2',
    nip: '199707252024211004',
    tilok_id: 'tilok-9',
    tim_id: 'tim-9-1',
    role: 'IT',
    tugas_mulai: '',
    tugas_selesai: '',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-3',
    nip: '198504122010011011',
    tilok_id: 'tilok-2',
    tim_id: 'tim-2-1',
    role: 'Koordinator',
    tugas_mulai: '2026-11-03',
    tugas_selesai: '2026-11-05',
    status_penugasan: 'aktif',
    st_status: 'terbit_st',
    nomor_st: 'ST/115/KR.III/2026',
  },
  {
    id: 'assign-4',
    nip: '199008172015022003',
    tilok_id: 'tilok-2',
    tim_id: 'tim-2-1',
    role: 'Pengawas',
    tugas_mulai: '2026-11-03',
    tugas_selesai: '2026-11-05',
    status_penugasan: 'aktif',
    st_status: 'terbit_st',
    nomor_st: 'ST/115/KR.III/2026',
  },
  {
    id: 'assign-5',
    nip: '198811032014031002',
    tilok_id: 'tilok-2',
    tim_id: 'tim-2-2',
    role: 'IT',
    tugas_mulai: '2026-11-06',
    tugas_selesai: '2026-11-08',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-6',
    nip: '199203212018012005',
    tilok_id: 'tilok-1',
    tim_id: 'tim-1-2',
    role: 'Pengawas',
    tugas_mulai: '2026-11-07',
    tugas_selesai: '2026-11-12',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-7',
    nip: '198709142012121001',
    tilok_id: 'tilok-4',
    tim_id: 'tim-4-1',
    role: 'IT',
    tugas_mulai: '',
    tugas_selesai: '',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-8',
    nip: '198302192009011007',
    tilok_id: 'tilok-1',
    tim_id: 'tim-1-1',
    role: 'Koordinator',
    tugas_mulai: '2026-11-02',
    tugas_selesai: '2026-11-06',
    status_penugasan: 'aktif',
    st_status: 'terbit_st',
    nomor_st: 'ST/112/KR.III/2026',
  },
  {
    id: 'assign-9',
    nip: '198912052015042001',
    tilok_id: 'tilok-5',
    tim_id: 'tim-5-1',
    role: 'Koordinator',
    tugas_mulai: '',
    tugas_selesai: '',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-10',
    nip: '198302192009011007',
    tilok_id: 'tilok-1',
    tim_id: 'tim-1-2',
    role: 'Koordinator',
    tugas_mulai: '2026-11-07',
    tugas_selesai: '2026-11-12',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-11',
    nip: '198811032014031002',
    tilok_id: 'tilok-1',
    tim_id: 'tim-1-2',
    role: 'IT',
    tugas_mulai: '2026-11-07',
    tugas_selesai: '2026-11-12',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-12',
    nip: '198504122010011011',
    tilok_id: 'tilok-2',
    tim_id: 'tim-2-2',
    role: 'Koordinator',
    tugas_mulai: '2026-11-06',
    tugas_selesai: '2026-11-08',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-13',
    nip: '198504122010011011',
    tilok_id: 'tilok-2',
    tim_id: 'tim-2-3',
    role: 'Koordinator',
    tugas_mulai: '2026-11-09',
    tugas_selesai: '2026-11-10',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
  {
    id: 'assign-14',
    nip: '199707252024211004',
    tilok_id: 'tilok-2',
    tim_id: 'tim-2-3',
    role: 'IT',
    tugas_mulai: '2026-11-09',
    tugas_selesai: '2026-11-10',
    status_penugasan: 'aktif',
    st_status: 'draft',
  },
]

export const INITIAL_TILOK_TEAMS = [
  // Sample 1 Tilok dengan 2 Tim (Lab CAT Kanreg III Bandung - kapasitas tetap 200 PC)
  {
    id: 'tim-1-1',
    tilok_id: 'tilok-1',
    tim_label: 'Tim 1',
    tanggal_mulai: '2026-11-02',
    tanggal_selesai: '2026-11-06',
    st_status: 'terbit_st',
    nomor_st: 'ST/112/KR.III/2026',
  },
  {
    id: 'tim-1-2',
    tilok_id: 'tilok-1',
    tim_label: 'Tim 2',
    tanggal_mulai: '2026-11-07',
    tanggal_selesai: '2026-11-12',
    st_status: 'draft',
    nomor_st: '',
  },
  // Sample 1 Tilok dengan 3 Tim (Tilok Sabuga ITB Bandung - kapasitas tetap 500 PC)
  {
    id: 'tim-2-1',
    tilok_id: 'tilok-2',
    tim_label: 'Tim 1',
    tanggal_mulai: '2026-11-03',
    tanggal_selesai: '2026-11-05',
    st_status: 'terbit_st',
    nomor_st: 'ST/115/KR.III/2026',
  },
  {
    id: 'tim-2-2',
    tilok_id: 'tilok-2',
    tim_label: 'Tim 2',
    tanggal_mulai: '2026-11-06',
    tanggal_selesai: '2026-11-08',
    st_status: 'draft',
    nomor_st: '',
  },
  {
    id: 'tim-2-3',
    tilok_id: 'tilok-2',
    tim_label: 'Tim 3',
    tanggal_mulai: '2026-11-09',
    tanggal_selesai: '2026-11-10',
    st_status: 'draft',
    nomor_st: '',
  },
  // Default 1 Tim untuk tilok lainnya
  { id: 'tim-3-1', tilok_id: 'tilok-3', tim_label: 'Tim 1', tanggal_mulai: '2026-11-05', tanggal_selesai: '2026-11-09', st_status: 'draft', nomor_st: '' },
  { id: 'tim-4-1', tilok_id: 'tilok-4', tim_label: 'Tim 1', tanggal_mulai: '2026-11-04', tanggal_selesai: '2026-11-11', st_status: 'draft', nomor_st: '' },
  { id: 'tim-5-1', tilok_id: 'tilok-5', tim_label: 'Tim 1', tanggal_mulai: '2026-11-06', tanggal_selesai: '2026-11-14', st_status: 'draft', nomor_st: '' },
  { id: 'tim-6-1', tilok_id: 'tilok-6', tim_label: 'Tim 1', tanggal_mulai: '2026-11-08', tanggal_selesai: '2026-11-12', st_status: 'draft', nomor_st: '' },
  { id: 'tim-7-1', tilok_id: 'tilok-7', tim_label: 'Tim 1', tanggal_mulai: '2026-11-10', tanggal_selesai: '2026-11-13', st_status: 'draft', nomor_st: '' },
  { id: 'tim-8-1', tilok_id: 'tilok-8', tim_label: 'Tim 1', tanggal_mulai: '2026-11-12', tanggal_selesai: '2026-11-16', st_status: 'draft', nomor_st: '' },
  { id: 'tim-9-1', tilok_id: 'tilok-9', tim_label: 'Tim 1', tanggal_mulai: '2026-11-14', tanggal_selesai: '2026-11-18', st_status: 'draft', nomor_st: '' },
  { id: 'tim-10-1', tilok_id: 'tilok-10', tim_label: 'Tim 1', tanggal_mulai: '2026-11-16', tanggal_selesai: '2026-11-19', st_status: 'draft', nomor_st: '' },
  { id: 'tim-11-1', tilok_id: 'tilok-11', tim_label: 'Tim 1', tanggal_mulai: '2026-11-18', tanggal_selesai: '2026-11-23', st_status: 'draft', nomor_st: '' },
  { id: 'tim-12-1', tilok_id: 'tilok-12', tim_label: 'Tim 1', tanggal_mulai: '2026-11-20', tanggal_selesai: '2026-11-26', st_status: 'draft', nomor_st: '' },
  { id: 'tim-13-1', tilok_id: 'tilok-13', tim_label: 'Tim 1', tanggal_mulai: '2026-11-22', tanggal_selesai: '2026-11-24', st_status: 'draft', nomor_st: '' },
]

export const INITIAL_UDIN_SLOTS = [
  {
    id: 'udin-1',
    tilok_id: 'tilok-1',
    tanggal: '2026-11-06',
    sesi: 1,
    jam_mulai: '08:00',
    jam_selesai: '10:00',
    instansi_nama: 'Pemerintah Kota Bandung',
    kapasitas_pc: 200,
  },
  {
    id: 'udin-2',
    tilok_id: 'tilok-1',
    tanggal: '2026-11-06',
    sesi: 2,
    jam_mulai: '10:30',
    jam_selesai: '12:30',
    instansi_nama: 'Pemerintah Kabupaten Garut',
    kapasitas_pc: 200,
  },
  {
    id: 'udin-3',
    tilok_id: 'tilok-1',
    tanggal: '2026-11-06',
    sesi: 3,
    jam_mulai: '13:30',
    jam_selesai: '15:30',
    instansi_nama: 'Pemerintah Kota Cimahi',
    kapasitas_pc: 200,
  },
  {
    id: 'udin-4',
    tilok_id: 'tilok-1',
    tanggal: '2026-11-07',
    sesi: 1,
    jam_mulai: '08:00',
    jam_selesai: '10:00',
    instansi_nama: 'Pemerintah Kabupaten Bandung',
    kapasitas_pc: 200,
  },
  {
    id: 'udin-5',
    tilok_id: 'tilok-1',
    tanggal: '2026-11-07',
    sesi: 2,
    jam_mulai: '10:30',
    jam_selesai: '12:30',
    instansi_nama: 'Pemerintah Kota Tasikmalaya',
    kapasitas_pc: 200,
  },
]

export const INITIAL_UDIN_ASSIGNMENTS = [
  // 1 petugas di 3 instansi pada hari yang sama (sesi 1, 2, 3) tanpa bentrok
  { id: 'uassign-1', nip: '198302192009011007', tilok_id: 'tilok-1', slot_id: 'udin-1', role: 'Koordinator', tugas_mulai: '2026-11-06', tugas_selesai: '2026-11-06', sesi: 1, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-2', nip: '199707252024211004', tilok_id: 'tilok-1', slot_id: 'udin-1', role: 'IT', tugas_mulai: '2026-11-06', tugas_selesai: '2026-11-06', sesi: 1, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-3', nip: '198302192009011007', tilok_id: 'tilok-1', slot_id: 'udin-2', role: 'Koordinator', tugas_mulai: '2026-11-06', tugas_selesai: '2026-11-06', sesi: 2, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-4', nip: '199707252024211004', tilok_id: 'tilok-1', slot_id: 'udin-2', role: 'IT', tugas_mulai: '2026-11-06', tugas_selesai: '2026-11-06', sesi: 2, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-5', nip: '198302192009011007', tilok_id: 'tilok-1', slot_id: 'udin-3', role: 'Koordinator', tugas_mulai: '2026-11-06', tugas_selesai: '2026-11-06', sesi: 3, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-6', nip: '199707252024211004', tilok_id: 'tilok-1', slot_id: 'udin-3', role: 'IT', tugas_mulai: '2026-11-06', tugas_selesai: '2026-11-06', sesi: 3, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-7', nip: '198811032014031002', tilok_id: 'tilok-1', slot_id: 'udin-4', role: 'IT', tugas_mulai: '2026-11-07', tugas_selesai: '2026-11-07', sesi: 1, status_penugasan: 'aktif', st_status: 'draft' },
  { id: 'uassign-8', nip: '199008172015022003', tilok_id: 'tilok-1', slot_id: 'udin-4', role: 'Pengawas', tugas_mulai: '2026-11-07', tugas_selesai: '2026-11-07', sesi: 1, status_penugasan: 'aktif', st_status: 'draft' },
]

export const INITIAL_MUTATION_LOGS = [
  {
    id: 'mut-1',
    created_at: '2026-11-01 09:15',
    jenis_mutasi: 'ganti_petugas',
    nip_lama: '199203212018012005',
    nama_lama: 'Siti Aminah',
    nip_baru: '199008172015022003',
    nama_baru: 'Dewi Sartika',
    tilok_asal: 'Lab CAT Kanreg III Bandung (Tim 1)',
    tilok_tujuan: 'Lab CAT Kanreg III Bandung (Tim 1)',
    tanggal_efektif: '2026-11-02',
    alasan: 'Penyesuaian domisili tugas dalam kota.',
    dampak_st: 'perlu_revisi_st',
    created_by: 'Ali Al Mansyur',
  },
  {
    id: 'mut-2',
    created_at: '2026-11-01 14:30',
    jenis_mutasi: 'pindah_tilok',
    nip_lama: '198811032014031002',
    nama_lama: 'Budi Santoso',
    nip_baru: '198811032014031002',
    nama_baru: 'Budi Santoso',
    tilok_asal: 'Tilok Pemkot Bekasi (Tim 1)',
    tilok_tujuan: 'Tilok Sabuga ITB Bandung (Tim 2)',
    tanggal_efektif: '2026-11-06',
    alasan: 'Penguatan tim IT untuk kapasitas 500 PC gelombang 2.',
    dampak_st: 'belum_st',
    created_by: 'Rudi Hartono',
  },
]

function shiftDateYmd(dateStr, deltaDays) {
  if (!dateStr || !deltaDays) return dateStr || ''
  const parts = String(dateStr).split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateStr
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + Number(deltaDays)))
  return dt.toISOString().slice(0, 10)
}

export function findAssignmentConflict({
  nip,
  tilokId,
  timId = null,
  slotId = null,
  sesi = null,
  startDate,
  endDate,
  bufferBefore = 0,
  bufferAfter = 0,
  assignments = [],
  tilokList = [],
  excludeAssignmentId = null,
}) {
  const tilokMap = new Map(tilokList.map((t) => [t.id, t]))
  const targetTilok = tilokMap.get(tilokId)
  const rawStart = startDate || targetTilok?.tanggal_mulai || ''
  const rawEnd = endDate || targetTilok?.tanggal_selesai || rawStart
  const effStart = shiftDateYmd(rawStart, -Math.max(0, Number(bufferBefore || 0)))
  const effEnd = shiftDateYmd(rawEnd, Math.max(0, Number(bufferAfter || 0)))

  for (const item of assignments) {
    if (excludeAssignmentId && item.id === excludeAssignmentId) continue
    if (item.nip !== nip) continue
    if (item.status_penugasan && item.status_penugasan !== 'aktif') continue

    const itemTilok = tilokMap.get(item.tilok_id)
    const labelName = item.is_cross_event
      ? `${item.nama_seleksi || 'Kegiatan Lain'} — ${item.nama_tilok || 'Tilok'}`
      : (itemTilok?.nama || item.nama_tilok || 'Tilok lain')

    if (!item.is_cross_event && slotId && item.slot_id) {
      if (item.slot_id === slotId) {
        return {
          type: 'same_slot',
          conflictTilokName: `${labelName} (Sesi ${item.sesi})`,
          conflictStart: item.tugas_mulai || '',
          conflictEnd: item.tugas_selesai || '',
        }
      }
      const aStart = item.tugas_mulai || ''
      const aEnd = item.tugas_selesai || aStart
      if (effStart && effEnd && aStart && aEnd && effStart <= aEnd && effEnd >= aStart) {
        if (sesi && item.sesi && Number(sesi) === Number(item.sesi)) {
          return {
            type: 'sesi_overlap',
            conflictTilokName: `${labelName} (Sesi ${item.sesi})`,
            conflictStart: aStart,
            conflictEnd: aEnd,
          }
        }
      }
      continue
    }

    if (!item.is_cross_event && timId && item.tim_id && item.tim_id === timId) {
      return {
        type: 'same_tilok',
        conflictTilokName: itemTilok?.nama || 'Tim ini',
        conflictStart: item.tugas_mulai || itemTilok?.tanggal_mulai || '',
        conflictEnd: item.tugas_selesai || itemTilok?.tanggal_selesai || '',
      }
    }

    const aRawStart = item.tugas_mulai || itemTilok?.tanggal_mulai || ''
    const aRawEnd = item.tugas_selesai || itemTilok?.tanggal_selesai || aRawStart
    const aStart = shiftDateYmd(aRawStart, -Math.max(0, Number(item.buffer_sebelum || 0)))
    const aEnd = shiftDateYmd(aRawEnd, Math.max(0, Number(item.buffer_sesudah || 0)))

    if (effStart && effEnd && aStart && aEnd) {
      if (effStart <= aEnd && effEnd >= aStart) {
        return {
          type: 'date_overlap',
          conflictTilokName: labelName,
          conflictStart: aStart,
          conflictEnd: aEnd,
        }
      }
    }
  }

  return null
}

export const INITIAL_TILOK_REKAP_SESSIONS = [
  {
    id: 'rekap-1',
    tilok_id: 'tilok-1',
    instansi_nama: 'Pemerintah Kota Bandung',
    period_date: '2026-11-06',
    sesi: 3,
    hadir: 192,
    tidak_hadir: 8,
    reschedule: 0,
    nilai_min: 245,
    nilai_max: 478,
    created_by: 'Ali Al Mansyur',
  },
  {
    id: 'rekap-2',
    tilok_id: 'tilok-1',
    instansi_nama: 'Pemerintah Kota Bandung',
    period_date: '2026-11-06',
    sesi: 2,
    hadir: 196,
    tidak_hadir: 4,
    reschedule: 0,
    nilai_min: 260,
    nilai_max: 465,
    created_by: 'Siti Aminah',
  },
  {
    id: 'rekap-3',
    tilok_id: 'tilok-1',
    instansi_nama: 'Pemerintah Kota Cimahi',
    period_date: '2026-11-05',
    sesi: 1,
    hadir: 188,
    tidak_hadir: 10,
    reschedule: 2,
    nilai_min: 230,
    nilai_max: 452,
    created_by: 'Hendra Wijaya',
  },
  {
    id: 'rekap-4',
    tilok_id: 'tilok-2',
    instansi_nama: 'Pemerintah Provinsi Jawa Barat',
    period_date: '2026-11-05',
    sesi: 2,
    hadir: 485,
    tidak_hadir: 15,
    reschedule: 0,
    nilai_min: 275,
    nilai_max: 492,
    created_by: 'Budi Santoso',
  },
  {
    id: 'rekap-5',
    tilok_id: 'tilok-2',
    instansi_nama: 'Pemerintah Provinsi Jawa Barat',
    period_date: '2026-11-05',
    sesi: 1,
    hadir: 490,
    tidak_hadir: 10,
    reschedule: 0,
    nilai_min: 268,
    nilai_max: 488,
    created_by: 'Rudi Hartono',
  },
  {
    id: 'rekap-6',
    tilok_id: 'tilok-4',
    instansi_nama: 'Pemerintah Kota Bekasi',
    period_date: '2026-11-04',
    sesi: 2,
    hadir: 289,
    tidak_hadir: 11,
    reschedule: 0,
    nilai_min: 250,
    nilai_max: 470,
    created_by: 'Ahmad Fauzi',
  },
]

