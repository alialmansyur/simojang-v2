<?php

namespace App\Models\Apps\Services;

use App\Filters\CatGateFilter;
use CodeIgniter\Model;
use Firebase\JWT\JWT;

class CatTimMappingModel extends Model
{
    protected $table            = 'txn_cat_tim';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';

    private const EVENT_CUTOFF_AT = '2026-12-25 00:00:00';

    /**
     * Verifikasi NIP whitelist (cfg_cat_pengelola) dan kode akses publik /tim-cat.
     */
    public function verifyGateAccess(string $nip, string $pin): array
    {
        $cleanNip = preg_replace('/\D+/', '', trim($nip));
        if (strlen($cleanNip) < 8) {
            return ['ok' => false, 'code' => 422, 'message' => 'Masukkan NIP yang valid (minimal 8 digit).'];
        }

        $expectedPin = (string) (env('CAT_TIM_MAPPING_PIN') ?: '2026');
        if (trim($pin) !== $expectedPin) {
            return ['ok' => false, 'code' => 401, 'message' => 'Kode akses (PIN) tidak sesuai.'];
        }

        $pengelola = $this->db->table('cfg_cat_pengelola')
            ->where('nip', $cleanNip)
            ->where('is_active', 1)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$pengelola) {
            return ['ok' => false, 'code' => 403, 'message' => 'NIP tidak terdaftar pada whitelist pengelola CAT.'];
        }

        $nama = trim((string) ($pengelola['nama'] ?? ''));
        if ($nama === '' && $this->db->tableExists('data_pegawai')) {
            $peg = $this->db->table('data_pegawai')->select('nama')->where('nip', $cleanNip)->limit(1)->get()->getRowArray();
            $nama = trim((string) ($peg['nama'] ?? $cleanNip));
        }

        $finalNama = $nama !== '' ? $nama : $cleanNip;
        $secret    = CatGateFilter::resolveSecret();
        $token     = $secret !== ''
            ? JWT::encode([
                'iss'   => 'simojang-cat-gate',
                'scope' => 'cat_tim_mapping_gate',
                'nip'   => $cleanNip,
                'nama'  => $finalNama,
                'iat'   => time(),
                'exp'   => time() + (12 * 3600),
            ], $secret, 'HS256')
            : '';

        return [
            'ok'   => true,
            'data' => [
                'nip'   => $cleanNip,
                'nama'  => $finalNama,
                'peran' => 'Pengelola CAT',
                'token' => $token,
            ],
        ];
    }

    /**
     * Simpan/update heartbeat presence user aktif dan kembalikan daftar user aktif (< 2 menit).
     */
    public function heartbeatPresence(array $payload): array
    {
        $nip       = preg_replace('/\D+/', '', trim((string) ($payload['nip'] ?? '')));
        $nama      = trim((string) ($payload['nama'] ?? ''));
        $peran     = trim((string) ($payload['peran'] ?? 'Pengelola CAT'));
        $activeTab = trim((string) ($payload['active_tab'] ?? 'rekap'));

        if ($nip !== '' && $this->db->tableExists('txn_cat_presence')) {
            $now = date('Y-m-d H:i:s');
            $existing = $this->db->table('txn_cat_presence')->where('nip', $nip)->limit(1)->get()->getRowArray();
            if ($existing) {
                $this->db->table('txn_cat_presence')->where('nip', $nip)->update([
                    'nama'         => $nama !== '' ? $nama : $existing['nama'],
                    'peran'        => $peran !== '' ? $peran : $existing['peran'],
                    'active_tab'   => $activeTab,
                    'last_seen_at' => $now,
                ]);
            } else {
                $this->db->table('txn_cat_presence')->insert([
                    'nip'          => $nip,
                    'nama'         => $nama !== '' ? $nama : $nip,
                    'peran'        => $peran,
                    'active_tab'   => $activeTab,
                    'last_seen_at' => $now,
                ]);
            }
        }

        return $this->getActivePresence();
    }

    /**
     * Hapus presence user saat menutup tab, keluar dari halaman, atau logout.
     */
    public function leavePresence(string $nip): array
    {
        $cleanNip = preg_replace('/\D+/', '', trim($nip));
        if ($cleanNip !== '' && $this->db->tableExists('txn_cat_presence')) {
            $this->db->table('txn_cat_presence')->where('nip', $cleanNip)->delete();
        }

        return $this->getActivePresence();
    }

    /**
     * Ambil daftar user aktif dalam 45 detik terakhir (heartbeat tiap 20 detik).
     */
    public function getActivePresence(): array
    {
        if (!$this->db->tableExists('txn_cat_presence')) {
            return [];
        }

        $cutoff = date('Y-m-d H:i:s', time() - 45);
        $rows = $this->db->table('txn_cat_presence')
            ->where('last_seen_at >=', $cutoff)
            ->orderBy('last_seen_at', 'DESC')
            ->get()
            ->getResultArray();

        $nowTs = time();
        return array_map(static function ($row) use ($nowTs) {
            $seenTs = strtotime((string) $row['last_seen_at']) ?: $nowTs;
            $diffSec = max(0, $nowTs - $seenTs);
            $lastSeenText = $diffSec < 60
                ? 'Sedang aktif'
                : (int) floor($diffSec / 60) . ' menit lalu';

            return [
                'nip'          => $row['nip'],
                'nama'         => $row['nama'],
                'peran'        => $row['peran'] ?: 'Pengelola CAT',
                'active_tab'   => $row['active_tab'] ?: 'rekap',
                'last_seen_at' => $row['last_seen_at'],
                'lastSeenText' => $lastSeenText,
            ];
        }, $rows);
    }

    /**
     * Load paket bootstrap lengkap untuk halaman /tim-cat.
     */
    public function getBootstrap(?int $seleksiId = null): array
    {
        $events = $this->db->table('txn_cat_seleksi s')
            ->select('s.id, s.uid, s.nama_seleksi, s.periode, s.jenis_tes_id, jt.kode AS jenis_tes_kode, jt.nama AS jenis_tes_nama, jt.mode_penjadwalan')
            ->join('data_support_jenis_tes jt', 'jt.id = s.jenis_tes_id', 'left')
            ->where('s.created_at >=', self::EVENT_CUTOFF_AT)
            ->orderBy('s.periode', 'DESC')
            ->orderBy('s.id', 'DESC')
            ->get()
            ->getResultArray();

        $formattedEvents = array_map(static function ($ev) {
            return [
                'id'              => (int) $ev['id'],
                'uid'             => $ev['uid'],
                'label'           => $ev['nama_seleksi'],
                'periode'         => $ev['periode'],
                'jenis_tes_id'    => (int) $ev['jenis_tes_id'],
                'jenis_tes_kode'  => $ev['jenis_tes_kode'] ?? '',
                'jenis_tes_nama'  => $ev['jenis_tes_nama'] ?? '',
                'mode'            => $ev['mode_penjadwalan'] ?: 'PER_TILOK',
            ];
        }, $events);

        $activeEvent = null;
        if ($seleksiId !== null && $seleksiId > 0) {
            foreach ($formattedEvents as $ev) {
                if ($ev['id'] === $seleksiId) {
                    $activeEvent = $ev;
                    break;
                }
            }
        }
        if (!$activeEvent && !empty($formattedEvents)) {
            $activeEvent = $formattedEvents[0];
        }

        $activeSeleksiId = $activeEvent ? (int) $activeEvent['id'] : 0;

        // Tilok list for active seleksi
        $tilokRows = $activeSeleksiId > 0
            ? $this->db->table('txn_cat_tilok')
                ->where('seleksi_id', $activeSeleksiId)
                ->orderBy('id', 'ASC')
                ->get()
                ->getResultArray()
            : [];

        $tilokList = array_map(function ($t) {
            $start = !empty($t['tanggal_mulai']) ? $t['tanggal_mulai'] : ($t['period_start_date'] ?: date('Y-m-d'));
            $end   = !empty($t['tanggal_selesai']) ? $t['tanggal_selesai'] : ($t['period_end_date'] ?: $start);
            return [
                'id'                 => (int) $t['id'],
                'uid'                => $t['uid'],
                'seleksi_id'         => (int) $t['seleksi_id'],
                'nama'               => $t['nama_tilok'],
                'kota'               => $t['kota'] ?? '',
                'lokasi_kategori'    => $t['lokasi_kategori'] ?: 'Dalam Kota',
                'kapasitas_pc'       => (int) ($t['kapasitas'] ?: 50),
                'tanggal_mulai'      => $start,
                'tanggal_selesai'    => $end,
                'status_pelaksanaan' => $this->computeAutoTilokStatus($start, $end),
            ];
        }, $tilokRows);

        // Jadwal rows for active seleksi
        $jadwalRows = $activeSeleksiId > 0
            ? $this->db->table('txn_cat_jadwal j')
                ->select('j.*, i.nama AS instansi_nama, t.kapasitas AS tilok_kapasitas')
                ->join('data_instansi i', 'i.kodeins = j.instansi_id', 'left')
                ->join('txn_cat_tilok t', 't.id = j.tilok_id', 'left')
                ->where('j.seleksi_id', $activeSeleksiId)
                ->orderBy('j.tilok_id', 'ASC')
                ->orderBy('j.tim_urutan', 'ASC')
                ->orderBy('j.tanggal_mulai', 'ASC')
                ->orderBy('j.sesi', 'ASC')
                ->orderBy('j.id', 'ASC')
                ->get()
                ->getResultArray()
            : [];

        $tilokTeams = [];
        $udinSlots  = [];
        foreach ($jadwalRows as $j) {
            if (!empty($j['sesi'])) {
                $udinSlots[] = [
                    'id'              => (int) $j['id'],
                    'tilok_id'        => (int) $j['tilok_id'],
                    'tanggal'         => $j['tanggal_mulai'],
                    'sesi'            => (int) $j['sesi'],
                    'jam_mulai'       => $j['jam_mulai'] ? substr($j['jam_mulai'], 0, 5) : '08:00',
                    'jam_selesai'     => $j['jam_selesai'] ? substr($j['jam_selesai'], 0, 5) : '10:00',
                    'instansi_id'     => $j['instansi_id'],
                    'instansi_nama'   => $j['instansi_nama'] ?: ($j['nama_jadwal'] ?: 'Instansi'),
                    'kapasitas_pc'    => (int) ($j['tilok_kapasitas'] ?: 50),
                    'buffer_sebelum'  => (int) ($j['buffer_sebelum'] ?? 0),
                    'buffer_sesudah'  => (int) ($j['buffer_sesudah'] ?? 0),
                ];
            } else {
                $tilokTeams[] = [
                    'id'              => (int) $j['id'],
                    'tilok_id'        => (int) $j['tilok_id'],
                    'tim_label'       => $j['tim_label'] ?: ('Tim ' . max(1, (int) ($j['tim_urutan'] ?? 1))),
                    'tim_urutan'      => (int) ($j['tim_urutan'] ?? 1),
                    'tanggal_mulai'   => $j['tanggal_mulai'],
                    'tanggal_selesai' => $j['tanggal_selesai'],
                    'buffer_sebelum'  => (int) ($j['buffer_sebelum'] ?? 0),
                    'buffer_sesudah'  => (int) ($j['buffer_sesudah'] ?? 0),
                    'st_status'       => $j['st_status'] === 'terhubung' ? 'terbit_st' : 'draft',
                    'nomor_st'        => $j['nomor_st'] ?? '',
                ];
            }
        }

        // Pegawai Pool: Live dari data_pegawai + unit_kerja, digabung di PHP dengan cfg_cat_petugas (menghindari collation mismatch antar tabel)
        $pegawaiRows = $this->db->table('data_pegawai p')
            ->select('p.nip, p.nama, uk.nama AS unit_kerja_nama')
            ->join('data_pegawai_unit_kerja uk', 'uk.id = p.unit_kerja_id', 'left')
            ->where('p.is_status', 1)
            ->where('p.nip IS NOT NULL')
            ->where('p.nip !=', '')
            ->orderBy('p.nama', 'ASC')
            ->get()
            ->getResultArray();

        $petugasMap = [];
        if ($this->db->tableExists('cfg_cat_petugas')) {
            $cpRows = $this->db->table('cfg_cat_petugas')->get()->getResultArray();
            foreach ($cpRows as $cp) {
                $cpNip = trim((string) ($cp['nip'] ?? ''));
                if ($cpNip !== '') {
                    $petugasMap[$cpNip] = $cp;
                }
            }
        }

        $pegawaiPool = array_map(static function ($p) use ($petugasMap) {
            $nip = trim((string) ($p['nip'] ?? ''));
            $cp  = $petugasMap[$nip] ?? [];
            return [
                'nip'                => $nip,
                'nama'               => $p['nama'],
                'tim_kerja'          => $p['unit_kerja_nama'] ?: ($cp['tim_kerja'] ?? 'Kantor Regional III BKN'),
                'domisili_kecamatan' => $cp['domisili_kecamatan'] ?? null,
                'domisili_kota'      => $cp['domisili_kota'] ?? null,
                'jabatan_usulan'     => $cp['jabatan_usulan'] ?? null,
                'jabatan_final'      => !empty($cp['jabatan_final']) ? $cp['jabatan_final'] : 'Pengawas',
                'jabatan_aktual'     => !empty($cp['jabatan_aktual']) ? $cp['jabatan_aktual'] : 'Pengawas',
                'bisa_bertugas'      => !empty($cp['bisa_bertugas']) ? $cp['bisa_bertugas'] : 'Ya',
                'status_tugas'       => !empty($cp['status_tugas']) ? $cp['status_tugas'] : 'Hanya Dalam Kota',
                'status_verifikasi'  => !empty($cp['status_verifikasi']) ? $cp['status_verifikasi'] : 'approved',
                'catatan'            => $cp['catatan'] ?? null,
            ];
        }, $pegawaiRows);

        // Assignments for active seleksi
        $assignmentRows = $activeSeleksiId > 0
            ? $this->db->table('txn_cat_tim tm')
                ->select('tm.*, j.tilok_id, j.sesi AS jadwal_sesi, j.jam_mulai AS jadwal_jam_mulai, j.jam_selesai AS jadwal_jam_selesai, j.tim_label')
                ->join('txn_cat_jadwal j', 'j.id = tm.jadwal_id', 'inner')
                ->where('j.seleksi_id', $activeSeleksiId)
                ->where('tm.status_penugasan', 'aktif')
                ->orderBy('tm.id', 'ASC')
                ->get()
                ->getResultArray()
            : [];

        $assignments = array_map(static function ($a) {
            $isSesi = !empty($a['jadwal_sesi']) || !empty($a['sesi']);
            return [
                'id'               => (int) $a['id'],
                'jadwal_id'        => (int) $a['jadwal_id'],
                'tim_id'           => !$isSesi ? (int) $a['jadwal_id'] : null,
                'slot_id'          => $isSesi ? (int) $a['jadwal_id'] : null,
                'tilok_id'         => (int) $a['tilok_id'],
                'nip'              => $a['nip'],
                'nama'             => $a['nama'],
                'role'             => $a['peran'],
                'tugas_mulai'      => $a['tanggal_mulai'],
                'tugas_selesai'    => $a['tanggal_selesai'],
                'sesi'             => $a['sesi'] !== null ? (int) $a['sesi'] : ($a['jadwal_sesi'] !== null ? (int) $a['jadwal_sesi'] : null),
                'jam_mulai'        => $a['jam_mulai'] ?: $a['jadwal_jam_mulai'],
                'jam_selesai'      => $a['jam_selesai'] ?: $a['jadwal_jam_selesai'],
                'buffer_sebelum'   => (int) ($a['buffer_sebelum'] ?? 0),
                'buffer_sesudah'   => (int) ($a['buffer_sesudah'] ?? 0),
                'status_penugasan' => $a['status_penugasan'] ?: 'aktif',
                'st_status'        => $a['st_status'] ?: 'draft',
                'nomor_st'         => $a['nomor_st'] ?? '',
            ];
        }, $assignmentRows);

        // Mutation logs for active seleksi
        $mutationLogs = $activeSeleksiId > 0
            ? $this->getMutationLogs(['seleksi_id' => $activeSeleksiId])
            : [];

        // Instansi options for UDIN/CACT slot modal
        $instansiOptions = $this->db->table('data_instansi')
            ->select('kodeins AS id, nama')
            ->orderBy('nama', 'ASC')
            ->limit(250)
            ->get()
            ->getResultArray();

        // Cross-event active assignments (untuk deteksi bentrok lintas kegiatan di UI)
        $crossEventRows = $activeSeleksiId > 0
            ? $this->db->table('txn_cat_tim tm')
                ->select('tm.id, tm.jadwal_id, tm.nip, tm.peran, tm.tanggal_mulai, tm.tanggal_selesai, tm.sesi, tm.jam_mulai, tm.jam_selesai, tm.buffer_sebelum, tm.buffer_sesudah, j.tilok_id, j.seleksi_id, j.sesi AS jadwal_sesi, j.jam_mulai AS jadwal_jam_mulai, j.jam_selesai AS jadwal_jam_selesai, t.nama_tilok, s.nama_seleksi')
                ->join('txn_cat_jadwal j', 'j.id = tm.jadwal_id', 'inner')
                ->join('txn_cat_tilok t', 't.id = j.tilok_id', 'left')
                ->join('txn_cat_seleksi s', 's.id = j.seleksi_id', 'inner')
                ->where('s.created_at >=', self::EVENT_CUTOFF_AT)
                ->where('j.seleksi_id !=', $activeSeleksiId)
                ->where('tm.status_penugasan', 'aktif')
                ->get()
                ->getResultArray()
            : [];

        $crossEventAssignments = array_map(static function ($a) {
            return [
                'id'               => (int) $a['id'],
                'jadwal_id'        => (int) $a['jadwal_id'],
                'seleksi_id'       => (int) $a['seleksi_id'],
                'nama_seleksi'     => $a['nama_seleksi'] ?? '',
                'nama_tilok'       => $a['nama_tilok'] ?? '',
                'tilok_id'         => (int) $a['tilok_id'],
                'nip'              => $a['nip'],
                'role'             => $a['peran'],
                'tugas_mulai'      => $a['tanggal_mulai'],
                'tugas_selesai'    => $a['tanggal_selesai'],
                'sesi'             => $a['sesi'] !== null ? (int) $a['sesi'] : ($a['jadwal_sesi'] !== null ? (int) $a['jadwal_sesi'] : null),
                'jam_mulai'        => $a['jam_mulai'] ?: $a['jadwal_jam_mulai'],
                'jam_selesai'      => $a['jam_selesai'] ?: $a['jadwal_jam_selesai'],
                'buffer_sebelum'   => (int) ($a['buffer_sebelum'] ?? 0),
                'buffer_sesudah'   => (int) ($a['buffer_sesudah'] ?? 0),
                'status_penugasan' => 'aktif',
                'is_cross_event'   => true,
            ];
        }, $crossEventRows);

        return [
            'events'                => $formattedEvents,
            'activeEvent'           => $activeEvent,
            'tilokList'             => $tilokList,
            'tilokTeams'            => $tilokTeams,
            'udinSlots'             => $udinSlots,
            'pegawaiPool'           => $pegawaiPool,
            'assignments'           => $assignments,
            'crossEventAssignments' => $crossEventAssignments,
            'mutationLogs'          => $mutationLogs,
            'instansiOptions'       => $instansiOptions,
            'presence'              => $this->getActivePresence(),
        ];
    }

    /**
     * Hitung status pelaksanaan Tilok otomatis berdasarkan tanggal saat ini:
     * - akan_datang: belum menyentuh H-2 tanggal_mulai
     * - persiapan: H-2 s.d. H-1 sebelum tanggal_mulai
     * - berjalan: tanggal_mulai s.d. tanggal_selesai
     * - selesai: melewati tanggal_selesai
     */
    public function computeAutoTilokStatus(?string $startDate, ?string $endDate = null): string
    {
        if (empty($startDate)) {
            return 'akan_datang';
        }
        $today   = date('Y-m-d');
        $hMinus2 = date('Y-m-d', strtotime($startDate . ' -2 days'));
        $effEnd  = !empty($endDate) ? $endDate : $startDate;

        if ($today < $hMinus2) {
            return 'akan_datang';
        }
        if ($today < $startDate) {
            return 'persiapan';
        }
        if ($today <= $effEnd) {
            return 'berjalan';
        }
        return 'selesai';
    }

    /**
     * Hitung buffer default H- dan H+ sesuai aturan bisnis.
     */
    public function computeDefaultBuffers(string $jenisTesKode, int $timUrutan, string $lokasiKategori): array
    {
        $kode = strtoupper($jenisTesKode);
        if (str_contains($kode, 'CPNS') || str_contains($kode, 'PPPK') || str_contains($kode, 'SEKDIN')) {
            return $timUrutan <= 1 ? [2, 1] : [1, 1];
        }
        return $lokasiKategori === 'Luar Kota' ? [1, 1] : [0, 0];
    }

    /**
     * Tambah Tilok baru + default Tim 1 di txn_cat_jadwal.
     */
    public function createTilok(array $data): array
    {
        $seleksiId = (int) ($data['seleksi_id'] ?? 0);
        $nama      = trim((string) ($data['nama'] ?? ''));
        if ($seleksiId <= 0 || $nama === '') {
            return ['ok' => false, 'code' => 422, 'message' => 'Seleksi dan nama Tilok wajib diisi.'];
        }

        $seleksi = $this->db->table('txn_cat_seleksi s')
            ->select('s.*, jt.kode AS jenis_tes_kode')
            ->join('data_support_jenis_tes jt', 'jt.id = s.jenis_tes_id', 'left')
            ->where('s.id', $seleksiId)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$seleksi) {
            return ['ok' => false, 'code' => 404, 'message' => 'Kegiatan seleksi tidak ditemukan.'];
        }

        $kapasitas       = max(1, (int) ($data['kapasitas_pc'] ?? 100));
        $lokasiKategori  = in_array(($data['lokasi_kategori'] ?? ''), ['Dalam Kota', 'Luar Kota'], true)
            ? $data['lokasi_kategori']
            : 'Dalam Kota';
        $start           = !empty($data['tanggal_mulai']) ? $data['tanggal_mulai'] : date('Y-m-d');
        $end             = !empty($data['tanggal_selesai']) ? $data['tanggal_selesai'] : $start;
        $statusPelaks    = in_array(($data['status_pelaksanaan'] ?? ''), ['akan_datang', 'persiapan', 'berjalan', 'selesai'], true)
            ? $data['status_pelaksanaan']
            : $this->computeAutoTilokStatus($start, $end);
        $kota            = trim((string) ($data['kota'] ?? ''));
        $actorNip        = trim((string) ($data['actor_nip'] ?? 'system'));
        $now             = date('Y-m-d H:i:s');

        $this->db->transBegin();

        $this->db->table('txn_cat_tilok')->insert([
            'uid'                => $this->generateUuid(),
            'seleksi_id'         => $seleksiId,
            'jenis_tes_id'       => (int) $seleksi['jenis_tes_id'],
            'period'             => $seleksi['periode'] ?: date('Y'),
            'period_start_date'  => $start,
            'period_end_date'    => $end,
            'tanggal_mulai'      => $start,
            'tanggal_selesai'    => $end,
            'nama_tilok'         => $nama,
            'kota'               => $kota !== '' ? $kota : null,
            'kapasitas'          => $kapasitas,
            'lokasi_kategori'    => $lokasiKategori,
            'status_pelaksanaan' => $statusPelaks,
            'created_by'         => $actorNip,
            'created_at'         => $now,
            'updated_at'         => $now,
        ]);
        $tilokId = (int) $this->db->insertID();

        [$bufBefore, $bufAfter] = $this->computeDefaultBuffers((string) ($seleksi['jenis_tes_kode'] ?? ''), 1, $lokasiKategori);

        $this->db->table('txn_cat_jadwal')->insert([
            'uid'             => $this->generateUuid(),
            'jenis_tes_id'    => (int) $seleksi['jenis_tes_id'],
            'seleksi_id'      => $seleksiId,
            'tilok_id'        => $tilokId,
            'nama_jadwal'     => $nama . ' - Tim 1',
            'tim_label'       => 'Tim 1',
            'tim_urutan'      => 1,
            'tanggal_mulai'   => $start,
            'tanggal_selesai' => $end,
            'buffer_sebelum'  => $bufBefore,
            'buffer_sesudah'  => $bufAfter,
            'st_status'       => 'menunggu',
            'status'          => 'aktif',
            'created_by'      => $actorNip,
            'created_at'      => $now,
            'updated_at'      => $now,
        ]);
        $teamId = (int) $this->db->insertID();

        if ($this->db->transStatus() === false) {
            $this->db->transRollback();
            return ['ok' => false, 'code' => 500, 'message' => 'Gagal menyimpan Tilok ke database.'];
        }
        $this->db->transCommit();

        return [
            'ok'   => true,
            'data' => [
                'tilok' => [
                    'id'                 => $tilokId,
                    'seleksi_id'         => $seleksiId,
                    'nama'               => $nama,
                    'kota'               => $kota,
                    'lokasi_kategori'    => $lokasiKategori,
                    'kapasitas_pc'       => $kapasitas,
                    'tanggal_mulai'      => $start,
                    'tanggal_selesai'    => $end,
                    'status_pelaksanaan' => $statusPelaks,
                ],
                'team' => [
                    'id'              => $teamId,
                    'tilok_id'        => $tilokId,
                    'tim_label'       => 'Tim 1',
                    'tim_urutan'      => 1,
                    'tanggal_mulai'   => $start,
                    'tanggal_selesai' => $end,
                    'buffer_sebelum'  => $bufBefore,
                    'buffer_sesudah'  => $bufAfter,
                    'st_status'       => 'draft',
                ],
            ],
        ];
    }

    /**
     * Edit Tilok.
     */
    public function updateTilok(array $data): array
    {
        $tilokId = (int) ($data['id'] ?? $data['tilok_id'] ?? 0);
        if ($tilokId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'ID Tilok tidak valid.'];
        }

        $existing = $this->db->table('txn_cat_tilok')->where('id', $tilokId)->limit(1)->get()->getRowArray();
        if (!$existing) {
            return ['ok' => false, 'code' => 404, 'message' => 'Tilok tidak ditemukan.'];
        }

        $payload = ['updated_at' => date('Y-m-d H:i:s')];
        if (isset($data['nama']) && trim((string) $data['nama']) !== '') {
            $payload['nama_tilok'] = trim((string) $data['nama']);
        }
        if (array_key_exists('kota', $data)) {
            $payload['kota'] = trim((string) $data['kota']) ?: null;
        }
        if (isset($data['kapasitas_pc'])) {
            $payload['kapasitas'] = max(1, (int) $data['kapasitas_pc']);
        }
        if (isset($data['lokasi_kategori']) && in_array($data['lokasi_kategori'], ['Dalam Kota', 'Luar Kota'], true)) {
            $payload['lokasi_kategori'] = $data['lokasi_kategori'];
        }
        if (!empty($data['tanggal_mulai'])) {
            $payload['tanggal_mulai']     = $data['tanggal_mulai'];
            $payload['period_start_date'] = $data['tanggal_mulai'];
        }
        if (!empty($data['tanggal_selesai'])) {
            $payload['tanggal_selesai'] = $data['tanggal_selesai'];
            $payload['period_end_date'] = $data['tanggal_selesai'];
        }
        if (isset($data['status_pelaksanaan']) && in_array($data['status_pelaksanaan'], ['akan_datang', 'persiapan', 'berjalan', 'selesai'], true)) {
            $payload['status_pelaksanaan'] = $data['status_pelaksanaan'];
        }

        $this->db->table('txn_cat_tilok')->where('id', $tilokId)->update($payload);

        return ['ok' => true, 'message' => 'Tilok berhasil diperbarui.'];
    }

    /**
     * Hapus Tilok beserta seluruh jadwal tim & penugasannya.
     */
    public function deleteTilok(int $tilokId): array
    {
        if ($tilokId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'ID Tilok tidak valid.'];
        }

        $this->db->transBegin();
        $jadwalIds = array_column(
            $this->db->table('txn_cat_jadwal')->select('id')->where('tilok_id', $tilokId)->get()->getResultArray(),
            'id'
        );

        if (!empty($jadwalIds)) {
            $this->db->table('txn_cat_tim')->whereIn('jadwal_id', $jadwalIds)->delete();
            $this->db->table('txn_cat_jadwal_instansi')->whereIn('jadwal_id', $jadwalIds)->delete();
            $this->db->table('txn_cat_jadwal')->whereIn('id', $jadwalIds)->delete();
        }
        $this->db->table('txn_cat_tilok_instansi')->where('tilok_id', $tilokId)->delete();
        $this->db->table('txn_cat_tilok')->where('id', $tilokId)->delete();

        if ($this->db->transStatus() === false) {
            $this->db->transRollback();
            return ['ok' => false, 'code' => 500, 'message' => 'Gagal menghapus Tilok.'];
        }
        $this->db->transCommit();

        return ['ok' => true, 'message' => 'Tilok dan seluruh jadwal terkait berhasil dihapus.'];
    }

    /**
     * Ubah status pelaksanaan Tilok.
     */
    public function updateTilokStatus(int $tilokId, string $status): array
    {
        if ($tilokId <= 0 || !in_array($status, ['akan_datang', 'persiapan', 'berjalan', 'selesai'], true)) {
            return ['ok' => false, 'code' => 422, 'message' => 'Parameter status pelaksanaan tidak valid.'];
        }

        $this->db->table('txn_cat_tilok')->where('id', $tilokId)->update([
            'status_pelaksanaan' => $status,
            'updated_at'         => date('Y-m-d H:i:s'),
        ]);

        return ['ok' => true, 'message' => 'Status pelaksanaan Tilok diperbarui.'];
    }

    /**
     * Tambah Tim 2, 3, dst. pada Tilok yang sama.
     */
    public function createTeam(array $data): array
    {
        $tilokId = (int) ($data['tilok_id'] ?? 0);
        if ($tilokId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'ID Tilok wajib diisi.'];
        }

        $tilok = $this->db->table('txn_cat_tilok t')
            ->select('t.*, jt.kode AS jenis_tes_kode')
            ->join('data_support_jenis_tes jt', 'jt.id = t.jenis_tes_id', 'left')
            ->where('t.id', $tilokId)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$tilok) {
            return ['ok' => false, 'code' => 404, 'message' => 'Tilok tidak ditemukan.'];
        }

        $maxRow = $this->db->table('txn_cat_jadwal')
            ->selectMax('tim_urutan')
            ->where('tilok_id', $tilokId)
            ->where('sesi IS NULL')
            ->get()
            ->getRowArray();

        $nextUrutan = max(1, (int) ($maxRow['tim_urutan'] ?? 0) + 1);
        $timLabel   = trim((string) ($data['tim_label'] ?? '')) ?: ('Tim ' . $nextUrutan);
        $start      = !empty($data['tanggal_mulai']) ? $data['tanggal_mulai'] : ($tilok['tanggal_mulai'] ?: date('Y-m-d'));
        $end        = !empty($data['tanggal_selesai']) ? $data['tanggal_selesai'] : ($tilok['tanggal_selesai'] ?: $start);

        [$defBefore, $defAfter] = $this->computeDefaultBuffers(
            (string) ($tilok['jenis_tes_kode'] ?? ''),
            $nextUrutan,
            (string) ($tilok['lokasi_kategori'] ?: 'Dalam Kota')
        );

        $bufBefore = isset($data['buffer_sebelum']) ? max(0, (int) $data['buffer_sebelum']) : $defBefore;
        $bufAfter  = isset($data['buffer_sesudah']) ? max(0, (int) $data['buffer_sesudah']) : $defAfter;
        $now       = date('Y-m-d H:i:s');

        $this->db->table('txn_cat_jadwal')->insert([
            'uid'             => $this->generateUuid(),
            'jenis_tes_id'    => (int) $tilok['jenis_tes_id'],
            'seleksi_id'      => (int) $tilok['seleksi_id'],
            'tilok_id'        => $tilokId,
            'nama_jadwal'     => $tilok['nama_tilok'] . ' - ' . $timLabel,
            'tim_label'       => $timLabel,
            'tim_urutan'      => $nextUrutan,
            'tanggal_mulai'   => $start,
            'tanggal_selesai' => $end,
            'buffer_sebelum'  => $bufBefore,
            'buffer_sesudah'  => $bufAfter,
            'st_status'       => 'menunggu',
            'status'          => 'aktif',
            'created_by'      => trim((string) ($data['actor_nip'] ?? 'system')),
            'created_at'      => $now,
            'updated_at'      => $now,
        ]);

        $id = (int) $this->db->insertID();

        return [
            'ok'   => true,
            'data' => [
                'id'              => $id,
                'tilok_id'        => $tilokId,
                'tim_label'       => $timLabel,
                'tim_urutan'      => $nextUrutan,
                'tanggal_mulai'   => $start,
                'tanggal_selesai' => $end,
                'buffer_sebelum'  => $bufBefore,
                'buffer_sesudah'  => $bufAfter,
                'st_status'       => 'draft',
            ],
        ];
    }

    /**
     * Update Tim (label, tanggal, buffer).
     */
    public function updateTeam(array $data): array
    {
        $teamId = (int) ($data['id'] ?? $data['tim_id'] ?? 0);
        if ($teamId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'ID Tim tidak valid.'];
        }

        $payload = ['updated_at' => date('Y-m-d H:i:s')];
        if (!empty($data['tim_label'])) {
            $payload['tim_label'] = trim((string) $data['tim_label']);
        }
        if (!empty($data['tanggal_mulai'])) {
            $payload['tanggal_mulai'] = $data['tanggal_mulai'];
        }
        if (!empty($data['tanggal_selesai'])) {
            $payload['tanggal_selesai'] = $data['tanggal_selesai'];
        }
        if (isset($data['buffer_sebelum'])) {
            $payload['buffer_sebelum'] = max(0, (int) $data['buffer_sebelum']);
        }
        if (isset($data['buffer_sesudah'])) {
            $payload['buffer_sesudah'] = max(0, (int) $data['buffer_sesudah']);
        }

        $this->db->table('txn_cat_jadwal')->where('id', $teamId)->update($payload);

        return ['ok' => true, 'message' => 'Data gelombang tim diperbarui.'];
    }

    /**
     * Hapus Tim 2+ tanpa menghapus Tilok utama.
     */
    public function deleteTeam(int $teamId): array
    {
        if ($teamId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'ID Tim tidak valid.'];
        }

        $team = $this->db->table('txn_cat_jadwal')->where('id', $teamId)->limit(1)->get()->getRowArray();
        if (!$team) {
            return ['ok' => false, 'code' => 404, 'message' => 'Tim tidak ditemukan.'];
        }
        if ((int) ($team['tim_urutan'] ?? 1) <= 1) {
            return ['ok' => false, 'code' => 422, 'message' => 'Tim 1 tidak dapat dihapus terpisah; gunakan Hapus Tilok jika ingin menghapus Tilok.'];
        }

        $this->db->transBegin();
        $this->db->table('txn_cat_tim')->where('jadwal_id', $teamId)->delete();
        $this->db->table('txn_cat_jadwal')->where('id', $teamId)->delete();

        if ($this->db->transStatus() === false) {
            $this->db->transRollback();
            return ['ok' => false, 'code' => 500, 'message' => 'Gagal menghapus tim.'];
        }
        $this->db->transCommit();

        return ['ok' => true, 'message' => 'Gelombang tim berhasil dihapus.'];
    }

    /**
     * Tambah/ubah slot sesi instansi harian untuk mode UDIN/CACT.
     */
    public function saveUdinSlot(array $data): array
    {
        $slotId      = (int) ($data['id'] ?? 0);
        $tilokId     = (int) ($data['tilok_id'] ?? 0);
        $tanggal     = trim((string) ($data['tanggal'] ?? ''));
        $sesi        = max(1, (int) ($data['sesi'] ?? 1));
        $jamMulai    = trim((string) ($data['jam_mulai'] ?? '08:00'));
        $jamSelesai  = trim((string) ($data['jam_selesai'] ?? '10:00'));
        $instansiId  = trim((string) ($data['instansi_id'] ?? ''));
        $instansiNm  = trim((string) ($data['instansi_nama'] ?? ''));

        if ($tilokId <= 0 || $tanggal === '') {
            return ['ok' => false, 'code' => 422, 'message' => 'Tilok dan tanggal sesi wajib diisi.'];
        }

        $tilok = $this->db->table('txn_cat_tilok')->where('id', $tilokId)->limit(1)->get()->getRowArray();
        if (!$tilok) {
            return ['ok' => false, 'code' => 404, 'message' => 'Tilok tidak ditemukan.'];
        }

        if ($instansiNm === '' && $instansiId !== '') {
            $ins = $this->db->table('data_instansi')->where('kodeins', $instansiId)->limit(1)->get()->getRowArray();
            $instansiNm = $ins['nama'] ?? $instansiId;
        }

        $now = date('Y-m-d H:i:s');
        $payload = [
            'jenis_tes_id'    => (int) $tilok['jenis_tes_id'],
            'seleksi_id'      => (int) $tilok['seleksi_id'],
            'tilok_id'        => $tilokId,
            'instansi_id'     => $instansiId !== '' ? $instansiId : null,
            'nama_jadwal'     => $instansiNm !== '' ? $instansiNm : ('Sesi ' . $sesi),
            'tim_label'       => 'Sesi ' . $sesi,
            'tim_urutan'      => $sesi,
            'sesi'            => $sesi,
            'tanggal_mulai'   => $tanggal,
            'tanggal_selesai' => $tanggal,
            'jam_mulai'       => strlen($jamMulai) === 5 ? $jamMulai . ':00' : $jamMulai,
            'jam_selesai'     => strlen($jamSelesai) === 5 ? $jamSelesai . ':00' : $jamSelesai,
            'updated_at'      => $now,
        ];

        if ($slotId > 0) {
            $this->db->table('txn_cat_jadwal')->where('id', $slotId)->update($payload);
        } else {
            $payload['uid']        = $this->generateUuid();
            $payload['st_status']  = 'menunggu';
            $payload['status']     = 'aktif';
            $payload['created_by'] = trim((string) ($data['actor_nip'] ?? 'system'));
            $payload['created_at'] = $now;
            $this->db->table('txn_cat_jadwal')->insert($payload);
            $slotId = (int) $this->db->insertID();
        }

        return [
            'ok'   => true,
            'data' => [
                'id'            => $slotId,
                'tilok_id'      => $tilokId,
                'tanggal'       => $tanggal,
                'sesi'          => $sesi,
                'jam_mulai'     => substr($payload['jam_mulai'], 0, 5),
                'jam_selesai'   => substr($payload['jam_selesai'], 0, 5),
                'instansi_id'   => $instansiId,
                'instansi_nama' => $payload['nama_jadwal'],
                'kapasitas_pc'  => (int) ($tilok['kapasitas'] ?: 50),
            ],
        ];
    }

    /**
     * Validasi kuota per peran pada sebuah jadwal (1 Koor, IT ceil(PC/50), Pengawas ceil(PC/25)).
     */
    private function validateQuota(int $jadwalId, string $role, ?int $excludeTimId = null): ?string
    {
        $jadwal = $this->db->table('txn_cat_jadwal j')
            ->select('t.kapasitas, t.nama_tilok')
            ->join('txn_cat_tilok t', 't.id = j.tilok_id', 'left')
            ->where('j.id', $jadwalId)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$jadwal) {
            return 'Jadwal tidak ditemukan.';
        }

        if (!in_array($role, ['Koordinator', 'IT', 'Pengawas'], true)) {
            // Jabatan support bersifat fleksibel / tanpa batas kuota per Tilok
            return null;
        }

        $pc = max(1, (int) ($jadwal['kapasitas'] ?: 50));
        $maxQuota = match ($role) {
            'Koordinator' => 1,
            'IT'          => (int) ceil($pc / 50),
            default       => (int) ceil($pc / 25),
        };

        $builder = $this->db->table('txn_cat_tim')
            ->where('jadwal_id', $jadwalId)
            ->where('peran', $role)
            ->where('status_penugasan', 'aktif');
        if ($excludeTimId !== null && $excludeTimId > 0) {
            $builder->where('id !=', $excludeTimId);
        }
        $currentCount = (int) $builder->countAllResults();

        if ($currentCount >= $maxQuota) {
            return "Kuota {$role} untuk {$jadwal['nama_tilok']} sudah penuh ({$currentCount}/{$maxQuota}).";
        }

        return null;
    }

    /**
     * Validasi bentrok 2-level (tanggal + sesi/jam) lintas event termasuk buffer H- dan H+.
     */
    public function validateAssignmentConflict(array $params): array
    {
        $nip           = (string) ($params['nip'] ?? '');
        $targetJadwal  = (int) ($params['jadwal_id'] ?? 0);
        $startDate     = (string) ($params['tanggal_mulai'] ?? '');
        $endDate       = (string) ($params['tanggal_selesai'] ?? $startDate);
        $sesi          = isset($params['sesi']) && $params['sesi'] !== null ? (int) $params['sesi'] : null;
        $jamMulai      = $params['jam_mulai'] ?? null;
        $jamSelesai    = $params['jam_selesai'] ?? null;
        $bufBefore     = max(0, (int) ($params['buffer_sebelum'] ?? 0));
        $bufAfter      = max(0, (int) ($params['buffer_sesudah'] ?? 0));
        $excludeTimId  = isset($params['exclude_tim_id']) ? (int) $params['exclude_tim_id'] : null;

        if ($nip === '' || $startDate === '') {
            return ['conflict' => null, 'warning' => null];
        }

        $targetInfo = $this->db->table('txn_cat_jadwal')->select('tilok_id')->where('id', $targetJadwal)->limit(1)->get()->getRowArray();
        $targetTilokId = (int) ($targetInfo['tilok_id'] ?? 0);

        $effStart = date('Y-m-d', strtotime($startDate . " -{$bufBefore} days"));
        $effEnd   = date('Y-m-d', strtotime($endDate . " +{$bufAfter} days"));

        $existing = $this->db->table('txn_cat_tim tm')
            ->select('tm.*, j.tilok_id, j.sesi AS jadwal_sesi, j.jam_mulai AS jadwal_jam_mulai, j.jam_selesai AS jadwal_jam_selesai, j.tim_label, t.nama_tilok, s.nama_seleksi')
            ->join('txn_cat_jadwal j', 'j.id = tm.jadwal_id', 'inner')
            ->join('txn_cat_tilok t', 't.id = j.tilok_id', 'left')
            ->join('txn_cat_seleksi s', 's.id = j.seleksi_id', 'inner')
            ->where('s.created_at >=', self::EVENT_CUTOFF_AT)
            ->where('tm.nip', $nip)
            ->where('tm.status_penugasan', 'aktif')
            ->get()
            ->getResultArray();

        $softWarning = null;

        foreach ($existing as $row) {
            if ($excludeTimId !== null && (int) $row['id'] === $excludeTimId) {
                continue;
            }
            if ((int) $row['jadwal_id'] === $targetJadwal) {
                return [
                    'conflict' => "Petugas sudah terdaftar di {$row['nama_tilok']} ({$row['tim_label']}).",
                    'warning'  => null,
                ];
            }

            $aBufBefore = max(0, (int) ($row['buffer_sebelum'] ?? 0));
            $aBufAfter  = max(0, (int) ($row['buffer_sesudah'] ?? 0));
            $aEffStart  = date('Y-m-d', strtotime($row['tanggal_mulai'] . " -{$aBufBefore} days"));
            $aEffEnd    = date('Y-m-d', strtotime($row['tanggal_selesai'] . " +{$aBufAfter} days"));

            if ($effStart <= $aEffEnd && $effEnd >= $aEffStart) {
                $rowSesi = $row['sesi'] !== null ? (int) $row['sesi'] : ($row['jadwal_sesi'] !== null ? (int) $row['jadwal_sesi'] : null);
                $rowJamStart = $row['jam_mulai'] ?: $row['jadwal_jam_mulai'];
                $rowJamEnd   = $row['jam_selesai'] ?: $row['jadwal_jam_selesai'];

                if ($sesi !== null && $rowSesi !== null && $startDate === $row['tanggal_mulai']) {
                    if ($sesi === $rowSesi) {
                        return [
                            'conflict' => "Bentrok sesi {$sesi} pada {$startDate} dengan {$row['nama_seleksi']} di {$row['nama_tilok']}.",
                            'warning'  => null,
                        ];
                    }
                    if ($jamMulai && $jamSelesai && $rowJamStart && $rowJamEnd) {
                        $j1 = substr((string) $jamMulai, 0, 5);
                        $j2 = substr((string) $jamSelesai, 0, 5);
                        $r1 = substr((string) $rowJamStart, 0, 5);
                        $r2 = substr((string) $rowJamEnd, 0, 5);
                        if ($j1 < $r2 && $j2 > $r1) {
                            return [
                                'conflict' => "Bentrok jam ({$j1}-{$j2}) dengan Sesi {$rowSesi} ({$r1}-{$r2}) di {$row['nama_tilok']}.",
                                'warning'  => null,
                            ];
                        }
                    }
                    if ($targetTilokId > 0 && (int) $row['tilok_id'] !== $targetTilokId) {
                        $softWarning = "Perhatian: Petugas juga bertugas di {$row['nama_tilok']} (Sesi {$rowSesi}) pada hari yang sama.";
                    }
                    continue;
                }

                return [
                    'conflict' => "Bentrok jadwal (termasuk buffer H-{$aBufBefore}/H+{$aBufAfter}) dengan {$row['nama_seleksi']} di {$row['nama_tilok']} ({$aEffStart} s.d. {$aEffEnd}).",
                    'warning'  => null,
                ];
            }
        }

        return ['conflict' => null, 'warning' => $softWarning];
    }

    /**
     * Assign petugas ke tim/sesi.
     */
    public function assignPegawai(array $data): array
    {
        $nip      = preg_replace('/\D+/', '', trim((string) ($data['nip'] ?? '')));
        $jadwalId = (int) ($data['jadwal_id'] ?? $data['tim_id'] ?? $data['slot_id'] ?? 0);
        $role     = trim((string) ($data['role'] ?? $data['peran'] ?? 'Pengawas'));

        $validRoles = [
            'Koordinator',
            'IT',
            'Pengawas',
            'Petugas registrasi',
            'Pemeriksa berkas',
            'Petugas body checking',
            'Petugas keamanan internal',
            'Petugas penitipan barang',
            'Petugas kebersihan',
        ];
        if ($nip === '' || $jadwalId <= 0 || !in_array($role, $validRoles, true)) {
            return ['ok' => false, 'code' => 422, 'message' => 'NIP, jadwal tujuan, dan peran wajib valid.'];
        }

        $jadwal = $this->db->table('txn_cat_jadwal')->where('id', $jadwalId)->limit(1)->get()->getRowArray();
        if (!$jadwal) {
            return ['ok' => false, 'code' => 404, 'message' => 'Jadwal tim/sesi tidak ditemukan.'];
        }

        if ($quotaErr = $this->validateQuota($jadwalId, $role)) {
            return ['ok' => false, 'code' => 422, 'message' => $quotaErr];
        }

        $pegawai = $this->db->table('data_pegawai')->where('nip', $nip)->limit(1)->get()->getRowArray();
        $petugas = $this->db->table('cfg_cat_petugas')->where('nip', $nip)->limit(1)->get()->getRowArray();
        if ($petugas && ($petugas['bisa_bertugas'] ?? 'Ya') !== 'Ya') {
            return ['ok' => false, 'code' => 422, 'message' => 'Petugas sedang berhalangan / tidak bisa bertugas.'];
        }
        $jabatanPetugas = trim((string) ($petugas['jabatan_final'] ?? ''));
        if ($jabatanPetugas === '') {
            return ['ok' => false, 'code' => 422, 'message' => 'Jabatan petugas pada Daftar Petugas belum ditetapkan.'];
        }
        if ($jabatanPetugas !== $role) {
            return ['ok' => false, 'code' => 422, 'message' => "Jabatan terkunci: {$jabatanPetugas} hanya dapat ditempatkan pada slot {$jabatanPetugas} (tidak dapat mengisi {$role})."];
        }

        $startDate = !empty($data['tugas_mulai']) ? $data['tugas_mulai'] : $jadwal['tanggal_mulai'];
        $endDate   = !empty($data['tugas_selesai']) ? $data['tugas_selesai'] : $jadwal['tanggal_selesai'];
        $bufBefore = isset($data['buffer_sebelum']) ? (int) $data['buffer_sebelum'] : (int) ($jadwal['buffer_sebelum'] ?? 0);
        $bufAfter  = isset($data['buffer_sesudah']) ? (int) $data['buffer_sesudah'] : (int) ($jadwal['buffer_sesudah'] ?? 0);

        $check = $this->validateAssignmentConflict([
            'nip'             => $nip,
            'jadwal_id'       => $jadwalId,
            'tanggal_mulai'   => $startDate,
            'tanggal_selesai' => $endDate,
            'sesi'            => $jadwal['sesi'],
            'jam_mulai'       => $jadwal['jam_mulai'],
            'jam_selesai'     => $jadwal['jam_selesai'],
            'buffer_sebelum'  => $bufBefore,
            'buffer_sesudah'  => $bufAfter,
        ]);

        if (!empty($check['conflict'])) {
            return ['ok' => false, 'code' => 409, 'message' => $check['conflict']];
        }

        $nama    = $petugas['nama'] ?? ($pegawai['nama'] ?? $nip);
        $now     = date('Y-m-d H:i:s');

        $this->db->table('txn_cat_tim')->insert([
            'jadwal_id'        => $jadwalId,
            'pegawai_id'       => !empty($pegawai['id']) ? (int) $pegawai['id'] : null,
            'nip'              => $nip,
            'nama'             => $nama,
            'jabatan'          => $pegawai['jabatan'] ?? null,
            'peran'            => $role,
            'sesi'             => $jadwal['sesi'],
            'tanggal_mulai'    => $startDate,
            'tanggal_selesai'  => $endDate,
            'jam_mulai'        => $jadwal['jam_mulai'],
            'jam_selesai'      => $jadwal['jam_selesai'],
            'buffer_sebelum'   => $bufBefore,
            'buffer_sesudah'   => $bufAfter,
            'status_penugasan' => 'aktif',
            'st_status'        => 'draft',
            'created_by'       => trim((string) ($data['actor_nip'] ?? 'system')),
            'created_at'       => $now,
            'updated_at'       => $now,
        ]);

        $newId = (int) $this->db->insertID();

        return [
            'ok'      => true,
            'warning' => $check['warning'],
            'data'    => [
                'id'               => $newId,
                'jadwal_id'        => $jadwalId,
                'tim_id'           => empty($jadwal['sesi']) ? $jadwalId : null,
                'slot_id'          => !empty($jadwal['sesi']) ? $jadwalId : null,
                'tilok_id'         => (int) $jadwal['tilok_id'],
                'nip'              => $nip,
                'nama'             => $nama,
                'role'             => $role,
                'tugas_mulai'      => $startDate,
                'tugas_selesai'    => $endDate,
                'sesi'             => $jadwal['sesi'] !== null ? (int) $jadwal['sesi'] : null,
                'buffer_sebelum'   => $bufBefore,
                'buffer_sesudah'   => $bufAfter,
                'status_penugasan' => 'aktif',
                'st_status'        => 'draft',
            ],
        ];
    }

    /**
     * Pindahkan penugasan (drag & drop).
     */
    public function moveAssignment(array $data): array
    {
        $timId    = (int) ($data['id'] ?? $data['assign_id'] ?? 0);
        $jadwalId = (int) ($data['jadwal_id'] ?? $data['tim_id'] ?? $data['slot_id'] ?? 0);
        $role     = trim((string) ($data['role'] ?? $data['peran'] ?? ''));

        $existing = $this->db->table('txn_cat_tim')->where('id', $timId)->limit(1)->get()->getRowArray();
        if (!$existing) {
            return ['ok' => false, 'code' => 404, 'message' => 'Penugasan tidak ditemukan.'];
        }

        $validRoles = [
            'Koordinator',
            'IT',
            'Pengawas',
            'Petugas registrasi',
            'Pemeriksa berkas',
            'Petugas body checking',
            'Petugas keamanan internal',
            'Petugas penitipan barang',
            'Petugas kebersihan',
        ];
        $targetJadwalId = $jadwalId > 0 ? $jadwalId : (int) $existing['jadwal_id'];
        $targetRole     = in_array($role, $validRoles, true) ? $role : $existing['peran'];

        $petugas        = $this->db->table('cfg_cat_petugas')->where('nip', $existing['nip'])->limit(1)->get()->getRowArray();
        $jabatanPetugas = trim((string) ($petugas['jabatan_final'] ?? ''));
        $lockedRole     = $jabatanPetugas !== '' ? $jabatanPetugas : (string) $existing['peran'];
        if ($lockedRole !== $targetRole) {
            return ['ok' => false, 'code' => 422, 'message' => "Jabatan terkunci: {$lockedRole} hanya dapat ditempatkan pada slot {$lockedRole} (tidak dapat dipindah ke {$targetRole})."];
        }

        $jadwal = $this->db->table('txn_cat_jadwal')->where('id', $targetJadwalId)->limit(1)->get()->getRowArray();
        if (!$jadwal) {
            return ['ok' => false, 'code' => 404, 'message' => 'Jadwal tujuan tidak ditemukan.'];
        }

        if ($quotaErr = $this->validateQuota($targetJadwalId, $targetRole, $timId)) {
            return ['ok' => false, 'code' => 422, 'message' => $quotaErr];
        }

        $startDate = !empty($data['start_date']) ? $data['start_date'] : $jadwal['tanggal_mulai'];
        $endDate   = !empty($data['end_date']) ? $data['end_date'] : $jadwal['tanggal_selesai'];

        $check = $this->validateAssignmentConflict([
            'nip'             => $existing['nip'],
            'jadwal_id'       => $targetJadwalId,
            'tanggal_mulai'   => $startDate,
            'tanggal_selesai' => $endDate,
            'sesi'            => $jadwal['sesi'],
            'jam_mulai'       => $jadwal['jam_mulai'],
            'jam_selesai'     => $jadwal['jam_selesai'],
            'buffer_sebelum'  => (int) ($jadwal['buffer_sebelum'] ?? 0),
            'buffer_sesudah'  => (int) ($jadwal['buffer_sesudah'] ?? 0),
            'exclude_tim_id'  => $timId,
        ]);

        if (!empty($check['conflict'])) {
            return ['ok' => false, 'code' => 409, 'message' => $check['conflict']];
        }

        $this->db->table('txn_cat_tim')->where('id', $timId)->update([
            'jadwal_id'       => $targetJadwalId,
            'peran'           => $targetRole,
            'sesi'            => $jadwal['sesi'],
            'tanggal_mulai'   => $startDate,
            'tanggal_selesai' => $endDate,
            'jam_mulai'       => $jadwal['jam_mulai'],
            'jam_selesai'     => $jadwal['jam_selesai'],
            'buffer_sebelum'  => (int) ($jadwal['buffer_sebelum'] ?? 0),
            'buffer_sesudah'  => (int) ($jadwal['buffer_sesudah'] ?? 0),
            'updated_at'      => date('Y-m-d H:i:s'),
        ]);

        return ['ok' => true, 'warning' => $check['warning'], 'message' => 'Penugasan berhasil dipindahkan.'];
    }

    /**
     * Ubah tanggal tugas & buffer H-/H+ per petugas.
     */
    public function updateAssignmentDates(array $data): array
    {
        $timId = (int) ($data['id'] ?? $data['assign_id'] ?? 0);
        $start = trim((string) ($data['tugas_mulai'] ?? $data['start_date'] ?? ''));
        $end   = trim((string) ($data['tugas_selesai'] ?? $data['end_date'] ?? $start));

        $existing = $this->db->table('txn_cat_tim')->where('id', $timId)->limit(1)->get()->getRowArray();
        if (!$existing || $start === '') {
            return ['ok' => false, 'code' => 422, 'message' => 'Penugasan dan tanggal mulai wajib diisi.'];
        }

        $bufBefore = isset($data['buffer_sebelum']) ? max(0, (int) $data['buffer_sebelum']) : (int) ($existing['buffer_sebelum'] ?? 0);
        $bufAfter  = isset($data['buffer_sesudah']) ? max(0, (int) $data['buffer_sesudah']) : (int) ($existing['buffer_sesudah'] ?? 0);

        $check = $this->validateAssignmentConflict([
            'nip'             => $existing['nip'],
            'jadwal_id'       => (int) $existing['jadwal_id'],
            'tanggal_mulai'   => $start,
            'tanggal_selesai' => $end,
            'sesi'            => $existing['sesi'],
            'jam_mulai'       => $existing['jam_mulai'],
            'jam_selesai'     => $existing['jam_selesai'],
            'buffer_sebelum'  => $bufBefore,
            'buffer_sesudah'  => $bufAfter,
            'exclude_tim_id'  => $timId,
        ]);

        if (!empty($check['conflict'])) {
            return ['ok' => false, 'code' => 409, 'message' => $check['conflict']];
        }

        $this->db->table('txn_cat_tim')->where('id', $timId)->update([
            'tanggal_mulai'   => $start,
            'tanggal_selesai' => $end,
            'buffer_sebelum'  => $bufBefore,
            'buffer_sesudah'  => $bufAfter,
            'updated_at'      => date('Y-m-d H:i:s'),
        ]);

        return ['ok' => true, 'warning' => $check['warning'], 'message' => 'Tanggal tugas petugas diperbarui.'];
    }

    /**
     * Hapus penugasan petugas dari tim/sesi.
     */
    public function deleteAssignment(int $timId): array
    {
        if ($timId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'ID penugasan tidak valid.'];
        }

        $this->db->table('txn_cat_tim')->where('id', $timId)->delete();
        return ['ok' => true, 'message' => 'Petugas dikeluarkan dari jadwal.'];
    }

    /**
     * Eksekusi mutasi (ganti_petugas atau pindah_tilok) + audit log + deteksi dampak ST.
     */
    public function mutateAssignment(array $data): array
    {
        $timId           = (int) ($data['tim_id_lama'] ?? $data['assign_id'] ?? 0);
        $jenisMutasi     = trim((string) ($data['jenis_mutasi'] ?? 'ganti_petugas'));
        $tanggalEfektif  = trim((string) ($data['tanggal_efektif'] ?? date('Y-m-d')));
        $alasan          = trim((string) ($data['alasan'] ?? ''));
        $actorNama       = trim((string) ($data['actor_nama'] ?? $data['actor_nip'] ?? 'Pengelola CAT'));

        if ($timId <= 0 || !in_array($jenisMutasi, ['ganti_petugas', 'pindah_tilok', 'geser_tanggal'], true)) {
            return ['ok' => false, 'code' => 422, 'message' => 'Parameter mutasi tidak valid.'];
        }

        $oldAssign = $this->db->table('txn_cat_tim tm')
            ->select('tm.*, j.seleksi_id, j.tilok_id, j.tim_label, t.nama_tilok')
            ->join('txn_cat_jadwal j', 'j.id = tm.jadwal_id', 'inner')
            ->join('txn_cat_tilok t', 't.id = j.tilok_id', 'left')
            ->where('tm.id', $timId)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$oldAssign) {
            return ['ok' => false, 'code' => 404, 'message' => 'Penugasan asal tidak ditemukan.'];
        }

        $now       = date('Y-m-d H:i:s');
        $dampakSt  = ($oldAssign['st_status'] === 'terbit_st') ? 'perlu_revisi_st' : 'belum_st';
        $tilokAsal = trim((string) ($oldAssign['nama_tilok'] . ' (' . ($oldAssign['tim_label'] ?: 'Tim 1') . ')'));

        $this->db->transBegin();

        // Potong jadwal lama jika tanggal efektif > tanggal_mulai, atau tandai digantikan/dimutasi
        $oldEnd = date('Y-m-d', strtotime($tanggalEfektif . ' -1 day'));
        $newStatusLama = $jenisMutasi === 'ganti_petugas' ? 'digantikan' : 'dimutasi';

        if ($tanggalEfektif > $oldAssign['tanggal_mulai']) {
            $this->db->table('txn_cat_tim')->where('id', $timId)->update([
                'tanggal_selesai'  => $oldEnd,
                'status_penugasan' => $newStatusLama,
                'st_status'        => $dampakSt === 'perlu_revisi_st' ? 'perlu_revisi' : $oldAssign['st_status'],
                'updated_at'       => $now,
            ]);
        } else {
            $this->db->table('txn_cat_tim')->where('id', $timId)->update([
                'status_penugasan' => $newStatusLama,
                'st_status'        => $dampakSt === 'perlu_revisi_st' ? 'perlu_revisi' : $oldAssign['st_status'],
                'updated_at'       => $now,
            ]);
        }

        $nipBaru       = $oldAssign['nip'];
        $namaBaru      = $oldAssign['nama'];
        $targetJadwal  = (int) $oldAssign['jadwal_id'];
        $tilokTujuan   = $tilokAsal;
        $endBaru       = $oldAssign['tanggal_selesai'];
        $bufBeforeBaru = (int) ($oldAssign['buffer_sebelum'] ?? 0);
        $bufAfterBaru  = (int) ($oldAssign['buffer_sesudah'] ?? 0);
        $sesiBaru      = $oldAssign['sesi'];
        $jamMulaiBaru  = $oldAssign['jam_mulai'];
        $jamSelesaiBaru = $oldAssign['jam_selesai'];

        if ($jenisMutasi === 'ganti_petugas') {
            $nipBaru = preg_replace('/\D+/', '', trim((string) ($data['nip_baru'] ?? '')));
            if ($nipBaru === '') {
                $this->db->transRollback();
                return ['ok' => false, 'code' => 422, 'message' => 'Petugas pengganti wajib dipilih.'];
            }
            $pegBaru  = $this->db->table('cfg_cat_petugas')->where('nip', $nipBaru)->limit(1)->get()->getRowArray();
            if ($pegBaru && ($pegBaru['bisa_bertugas'] ?? 'Ya') !== 'Ya') {
                $this->db->transRollback();
                return ['ok' => false, 'code' => 422, 'message' => 'Petugas pengganti sedang berhalangan / tidak bisa bertugas.'];
            }
            $jabatanBaru = trim((string) ($pegBaru['jabatan_final'] ?? ''));
            if ($jabatanBaru !== (string) $oldAssign['peran']) {
                $this->db->transRollback();
                return ['ok' => false, 'code' => 422, 'message' => "Jabatan terkunci: petugas pengganti harus memiliki jabatan {$oldAssign['peran']}."];
            }
            $namaBaru = $pegBaru['nama'] ?? $nipBaru;
        } elseif ($jenisMutasi === 'pindah_tilok') {
            $targetJadwal = (int) ($data['jadwal_id_tujuan'] ?? $data['tim_id_tujuan'] ?? 0);
            $jadwalTujuan = $this->db->table('txn_cat_jadwal j')
                ->select('j.*, t.nama_tilok')
                ->join('txn_cat_tilok t', 't.id = j.tilok_id', 'left')
                ->where('j.id', $targetJadwal)
                ->limit(1)
                ->get()
                ->getRowArray();
            if (!$jadwalTujuan) {
                $this->db->transRollback();
                return ['ok' => false, 'code' => 404, 'message' => 'Jadwal/Tilok tujuan tidak ditemukan.'];
            }
            if ($quotaErr = $this->validateQuota($targetJadwal, $oldAssign['peran'])) {
                $this->db->transRollback();
                return ['ok' => false, 'code' => 422, 'message' => $quotaErr];
            }
            $tilokTujuan    = trim((string) ($jadwalTujuan['nama_tilok'] . ' (' . ($jadwalTujuan['tim_label'] ?: 'Tim 1') . ')'));
            $endBaru        = $jadwalTujuan['tanggal_selesai'];
            $bufBeforeBaru  = (int) ($jadwalTujuan['buffer_sebelum'] ?? 0);
            $bufAfterBaru   = (int) ($jadwalTujuan['buffer_sesudah'] ?? 0);
            $sesiBaru       = $jadwalTujuan['sesi'];
            $jamMulaiBaru   = $jadwalTujuan['jam_mulai'];
            $jamSelesaiBaru = $jadwalTujuan['jam_selesai'];
        }

        $finalEndBaru = $endBaru >= $tanggalEfektif ? $endBaru : $tanggalEfektif;

        // Validasi bentrok lintas event/tilok/tim termasuk buffer untuk hasil mutasi
        $conflictCheck = $this->validateAssignmentConflict([
            'nip'             => $nipBaru,
            'jadwal_id'       => $targetJadwal,
            'tanggal_mulai'   => $tanggalEfektif,
            'tanggal_selesai' => $finalEndBaru,
            'sesi'            => $sesiBaru,
            'jam_mulai'       => $jamMulaiBaru,
            'jam_selesai'     => $jamSelesaiBaru,
            'buffer_sebelum'  => $bufBeforeBaru,
            'buffer_sesudah'  => $bufAfterBaru,
            'exclude_tim_id'  => $timId,
        ]);
        if (!empty($conflictCheck['conflict'])) {
            $this->db->transRollback();
            return ['ok' => false, 'code' => 409, 'message' => $conflictCheck['conflict']];
        }

        $this->db->table('txn_cat_tim')->insert([
            'jadwal_id'            => $targetJadwal,
            'nip'                  => $nipBaru,
            'nama'                 => $namaBaru,
            'peran'                => $oldAssign['peran'],
            'sesi'                 => $sesiBaru,
            'tanggal_mulai'        => $tanggalEfektif,
            'tanggal_selesai'      => $finalEndBaru,
            'jam_mulai'            => $jamMulaiBaru,
            'jam_selesai'          => $jamSelesaiBaru,
            'buffer_sebelum'       => $bufBeforeBaru,
            'buffer_sesudah'       => $bufAfterBaru,
            'status_penugasan'     => 'aktif',
            'replaced_from_tim_id' => $timId,
            'st_status'            => 'draft',
            'created_by'           => $actorNama,
            'created_at'           => $now,
            'updated_at'           => $now,
        ]);
        $timIdBaru = (int) $this->db->insertID();

        $this->db->table('txn_cat_tim_mutasi_log')->insert([
            'seleksi_id'      => (int) $oldAssign['seleksi_id'],
            'jenis_mutasi'    => $jenisMutasi,
            'tim_id_lama'     => $timId,
            'tim_id_baru'     => $timIdBaru,
            'nip_lama'        => $oldAssign['nip'],
            'nama_lama'       => $oldAssign['nama'],
            'nip_baru'        => $nipBaru,
            'nama_baru'       => $namaBaru,
            'tilok_asal'      => $tilokAsal,
            'tilok_tujuan'    => $tilokTujuan,
            'tanggal_efektif' => $tanggalEfektif,
            'alasan'          => $alasan,
            'dampak_st'       => $dampakSt,
            'created_by'      => $actorNama,
            'created_at'      => $now,
        ]);

        if ($this->db->transStatus() === false) {
            $this->db->transRollback();
            return ['ok' => false, 'code' => 500, 'message' => 'Gagal menyimpan mutasi penugasan.'];
        }
        $this->db->transCommit();

        return ['ok' => true, 'message' => 'Mutasi petugas berhasil dicatat.', 'dampak_st' => $dampakSt];
    }

    /**
     * Ambil daftar riwayat mutasi.
     */
    public function getMutationLogs(array $filters = []): array
    {
        if (!$this->db->tableExists('txn_cat_tim_mutasi_log')) {
            return [];
        }

        $builder = $this->db->table('txn_cat_tim_mutasi_log');
        if (!empty($filters['seleksi_id'])) {
            $builder->where('seleksi_id', (int) $filters['seleksi_id']);
        }
        if (!empty($filters['jenis_mutasi']) && $filters['jenis_mutasi'] !== 'semua') {
            $builder->where('jenis_mutasi', $filters['jenis_mutasi']);
        }
        if (!empty($filters['search'])) {
            $q = trim((string) $filters['search']);
            $builder->groupStart()
                ->like('nama_lama', $q)
                ->orLike('nama_baru', $q)
                ->orLike('tilok_asal', $q)
                ->orLike('tilok_tujuan', $q)
                ->orLike('alasan', $q)
                ->groupEnd();
        }

        return $builder->orderBy('created_at', 'DESC')->orderBy('id', 'DESC')->get()->getResultArray();
    }

    /**
     * Update master global cfg_cat_petugas.
     */
    public function updatePegawaiMaster(array $data): array
    {
        $nip = preg_replace('/\D+/', '', trim((string) ($data['nip'] ?? '')));
        if ($nip === '') {
            return ['ok' => false, 'code' => 422, 'message' => 'NIP wajib diisi.'];
        }

        $payload = ['updated_at' => date('Y-m-d H:i:s')];
        if (isset($data['bisa_bertugas']) && in_array($data['bisa_bertugas'], ['Ya', 'Tidak'], true)) {
            $payload['bisa_bertugas'] = $data['bisa_bertugas'];
        }
        if (isset($data['status_tugas']) && in_array($data['status_tugas'], ['Hanya Dalam Kota', 'Bisa Luar Kota'], true)) {
            $payload['status_tugas'] = $data['status_tugas'];
        }
        $validRoles = [
            'Koordinator',
            'IT',
            'Pengawas',
            'Petugas registrasi',
            'Pemeriksa berkas',
            'Petugas body checking',
            'Petugas keamanan internal',
            'Petugas penitipan barang',
            'Petugas kebersihan',
        ];
        if (array_key_exists('jabatan_final', $data)) {
            $jf = trim((string) ($data['jabatan_final'] ?? ''));
            if ($jf === '') {
                $payload['jabatan_final'] = null;
            } elseif (in_array($jf, $validRoles, true)) {
                $payload['jabatan_final'] = $jf;
            }
        }
        if (array_key_exists('jabatan_aktual', $data) && $this->db->fieldExists('jabatan_aktual', 'cfg_cat_petugas')) {
            $ja = trim((string) ($data['jabatan_aktual'] ?? ''));
            $payload['jabatan_aktual'] = $ja !== '' ? $ja : null;
        }
        if (array_key_exists('domisili_kecamatan', $data)) {
            $kec = trim((string) ($data['domisili_kecamatan'] ?? ''));
            $payload['domisili_kecamatan'] = $kec !== '' ? $kec : null;
        }
        if (array_key_exists('domisili_kota', $data)) {
            $kota = trim((string) ($data['domisili_kota'] ?? ''));
            $payload['domisili_kota'] = $kota !== '' ? $kota : null;
        }
        if (array_key_exists('catatan', $data)) {
            $payload['catatan'] = trim((string) $data['catatan']);
        }
        if (!empty($data['actor_nip'])) {
            $payload['updated_by'] = trim((string) $data['actor_nip']);
        }

        $existing = $this->db->table('cfg_cat_petugas')->where('nip', $nip)->limit(1)->get()->getRowArray();
        if ($existing) {
            $this->db->table('cfg_cat_petugas')->where('nip', $nip)->update($payload);
        } else {
            $peg = $this->db->table('data_pegawai p')
                ->select('p.nama, uk.nama AS tim_kerja')
                ->join('data_pegawai_unit_kerja uk', 'uk.id = p.unit_kerja_id', 'left')
                ->where('p.nip', $nip)
                ->limit(1)
                ->get()
                ->getRowArray();
            $this->db->table('cfg_cat_petugas')->insert(array_merge([
                'nip'               => $nip,
                'nama'              => $peg['nama'] ?? $nip,
                'tim_kerja'         => $peg['tim_kerja'] ?? 'Kantor Regional III BKN',
                'bisa_bertugas'     => 'Ya',
                'status_tugas'      => 'Hanya Dalam Kota',
                'status_verifikasi' => 'approved',
                'created_at'        => date('Y-m-d H:i:s'),
            ], $payload));
        }

        return ['ok' => true, 'message' => 'Profil petugas global berhasil diperbarui.'];
    }

    /**
     * Sinkronisasi data mapping ke modul Pengelola Tim CAT.
     */
    public function syncToPengelola(int $seleksiId): array
    {
        if ($seleksiId <= 0) {
            return ['ok' => false, 'code' => 422, 'message' => 'Seleksi ID wajib diisi.'];
        }

        $now = date('Y-m-d H:i:s');
        $this->db->table('txn_cat_jadwal')
            ->where('seleksi_id', $seleksiId)
            ->update(['status' => 'aktif', 'updated_at' => $now]);

        $totalTim = (int) $this->db->table('txn_cat_tim tm')
            ->join('txn_cat_jadwal j', 'j.id = tm.jadwal_id', 'inner')
            ->where('j.seleksi_id', $seleksiId)
            ->where('tm.status_penugasan', 'aktif')
            ->countAllResults();

        return [
            'ok'      => true,
            'message' => "Sinkronisasi berhasil: {$totalTim} penugasan aktif siap digunakan di Pengelola Tim & Surat Tugas.",
            'total'   => $totalTim,
        ];
    }

    /**
     * Rekapitulasi akumulasi entrian txn_cat_hasil lintas Tilok/Instansi/Tanggal/Sesi.
     */
    public function getRekapitulasi(array $filters = []): array
    {
        $seleksiId  = !empty($filters['seleksi_id']) ? (int) $filters['seleksi_id'] : 0;
        $tilokId    = !empty($filters['tilok_id']) ? (int) $filters['tilok_id'] : 0;
        $instansiId = trim((string) ($filters['instansi_id'] ?? ''));

        $builder = $this->db->table('txn_cat_hasil h')
            ->select('h.*, t.nama_tilok, i.nama AS instansi_nama')
            ->join('txn_cat_seleksi s', 's.id = h.seleksi_id', 'inner')
            ->join('txn_cat_tilok t', 't.id = h.tilok_id', 'left')
            ->join('data_instansi i', 'i.kodeins = h.instansi_id', 'left')
            ->where('s.created_at >=', self::EVENT_CUTOFF_AT);

        if ($seleksiId > 0) {
            $builder->where('h.seleksi_id', $seleksiId);
        }
        if ($tilokId > 0) {
            $builder->where('h.tilok_id', $tilokId);
        }
        if ($instansiId !== '') {
            $builder->where('h.instansi_id', $instansiId);
        }

        $rows = $builder->orderBy('h.period_date', 'DESC')->orderBy('h.sesi', 'ASC')->get()->getResultArray();

        $sessions = [];
        $totalHadir = 0;
        $totalTidakHadir = 0;
        $totalReschedule = 0;
        $minScore = null;
        $maxScore = null;
        $byTilok = [];
        $byDate  = [];

        foreach ($rows as $r) {
            $hadir      = (int) ($r['hadir'] ?? 0);
            $tidakHadir = (int) ($r['tidak_hadir'] ?? 0);
            $reschedule = (int) ($r['reschedule'] ?? 0);
            $nMin       = (int) ($r['nilai_min'] ?? 0);
            $nMax       = (int) ($r['nilai_max'] ?? 0);
            $tilokName  = $r['nama_tilok'] ?: ('Tilok #' . $r['tilok_id']);
            $instName   = $r['instansi_nama'] ?: ($r['instansi_id'] ?: '-');
            $dateStr    = $r['period_date'] ?: '';

            $totalHadir      += $hadir;
            $totalTidakHadir += $tidakHadir;
            $totalReschedule += $reschedule;
            if ($nMin > 0) {
                $minScore = $minScore === null ? $nMin : min($minScore, $nMin);
            }
            if ($nMax > 0) {
                $maxScore = $maxScore === null ? $nMax : max($maxScore, $nMax);
            }

            if (!isset($byTilok[$tilokName])) {
                $byTilok[$tilokName] = ['min' => $nMin, 'max' => $nMax];
            } else {
                if ($nMin > 0) {
                    $byTilok[$tilokName]['min'] = min($byTilok[$tilokName]['min'] ?: $nMin, $nMin);
                }
                $byTilok[$tilokName]['max'] = max($byTilok[$tilokName]['max'], $nMax);
            }

            if ($dateStr !== '') {
                if (!isset($byDate[$dateStr])) {
                    $byDate[$dateStr] = ['hadir' => 0, 'tidak_hadir' => 0];
                }
                $byDate[$dateStr]['hadir']       += $hadir;
                $byDate[$dateStr]['tidak_hadir'] += $tidakHadir;
            }

            $sessions[] = [
                'id'            => (int) $r['id'],
                'tilok_id'      => (int) $r['tilok_id'],
                'tilok_nama'    => $tilokName,
                'instansi_id'   => $r['instansi_id'],
                'instansi_nama' => $instName,
                'period_date'   => $dateStr,
                'sesi'          => (int) ($r['sesi'] ?? 1),
                'hadir'         => $hadir,
                'tidak_hadir'   => $tidakHadir,
                'reschedule'    => $reschedule,
                'total'         => $hadir + $tidakHadir + $reschedule,
                'nilai_min'     => $nMin,
                'nilai_max'     => $nMax,
                'created_by'    => $r['created_by'] ?: 'Petugas CAT',
            ];
        }

        $totalPeserta = $totalHadir + $totalTidakHadir + $totalReschedule;
        $persenHadir  = $totalPeserta > 0 ? round(($totalHadir / $totalPeserta) * 100, 1) : 0;

        ksort($byDate);

        return [
            'sessions' => $sessions,
            'summary'  => [
                'total_sesi'        => count($sessions),
                'total_hadir'       => $totalHadir,
                'total_tidak_hadir' => $totalTidakHadir,
                'total_reschedule'  => $totalReschedule,
                'total_peserta'     => $totalPeserta,
                'persen_hadir'      => $persenHadir,
                'nilai_min'         => $minScore ?? 0,
                'nilai_max'         => $maxScore ?? 0,
            ],
            'charts' => [
                'scoreByTilok' => [
                    'categories' => array_keys($byTilok),
                    'min'        => array_column($byTilok, 'min'),
                    'max'        => array_column($byTilok, 'max'),
                ],
                'trendByDate' => [
                    'categories'  => array_keys($byDate),
                    'hadir'       => array_column($byDate, 'hadir'),
                    'tidak_hadir' => array_column($byDate, 'tidak_hadir'),
                ],
            ],
        ];
    }

    /**
     * Detail rekap harian untuk popup CatMappingTilokRekapModal per Tilok.
     */
    public function getRekapitulasiTilok(int $tilokId, ?int $seleksiId = null): array
    {
        return $this->getRekapitulasi([
            'tilok_id'   => $tilokId,
            'seleksi_id' => $seleksiId,
        ]);
    }

    private function generateUuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
        $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
}
