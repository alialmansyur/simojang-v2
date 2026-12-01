<?php

namespace App\Models\Apps\Services;

use CodeIgniter\Model;

class KompetensiModel extends Model
{
    protected $table            = 'txn_kompetensi';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = false;
    protected $protectFields    = true;
    protected $allowedFields    = [];

    protected bool $allowEmptyInserts = false;
    protected bool $updateOnlyChanged = true;

    protected array $casts = [];
    protected array $castHandlers = [];

    protected $useTimestamps = false;
    protected $dateFormat    = 'datetime';
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
    protected $deletedField  = 'deleted_at';

    public function getBuilder($type, $param = null)
    {
        switch ($type) {
            case 'recap-kompetensi':
                return $this->getDataRecap($param);
            default:
                throw new \Exception("Unknown builder type: $type");
        }
    }

    private function applySumberFilter($builder, string $category): void
    {
        $cat = strtolower(str_replace(' ', '', trim($category)));
        if ($cat === 'cact') {
            $builder->where("LOWER(REPLACE(a.metode, ' ', '')) LIKE 'cact%'", null, false);
        } elseif ($cat === 'proasn') {
            $builder->where("LOWER(REPLACE(a.metode, ' ', '')) LIKE 'proasn%'", null, false);
        } elseif ($cat === 'integrasi' || $cat === 'integrasidata') {
            $builder->where("LOWER(REPLACE(a.metode, ' ', '')) LIKE 'integrasi%'", null, false);
        }
    }

    public function getDataRecap($params = [])
    {
        $bulan = $params['bulan'] ?? [];
        $instansi_id = $params['instansi_id'] ?? [];
        $category = trim((string) ($params['category'] ?? ''));
        $jenisJabatan = trim((string) ($params['jenis_jabatan'] ?? ''));
        $periodYear = (int) ($params['period_year'] ?? 0);

        $builder = $this->db->table('txn_kompetensi a')
            ->select('
                a.*,
                d.nama AS instansi_nama,
                d.wilayah,
                d.kanreg,
                d.logo,
                j.jenis_jabatan_nama,
                j.jenis_kelompok_jabatan,
                j.jenjang_jf
            ')
            ->join('data_instansi d', 'd.kodeins = a.instansi_id', 'left')
            ->join('data_support_kompetensi_jabatan j', 'j.id = a.jabatan_id', 'left')
            ->orderBy('a.tahun', 'DESC')
            ->orderBy('d.nama', 'ASC')
            ->orderBy('j.urutan', 'ASC')
            ->orderBy('a.id', 'DESC');

        if ($periodYear > 2000) {
            $builder->where('a.tahun', $periodYear);
        }

        if (!empty($bulan)) {
            $builder->whereIn("MONTH(IF(a.tanggal IS NULL OR CAST(a.tanggal AS CHAR) = '0000-00-00', a.created_at, a.tanggal))", $bulan, false);
        }
        if (!empty($instansi_id)) {
            $builder->whereIn('a.instansi_id', $instansi_id);
        }
        if ($category !== '' && strtolower($category) !== 'all') {
            $this->applySumberFilter($builder, $category);
        }
        if ($jenisJabatan !== '' && strtolower($jenisJabatan) !== 'all') {
            $builder->where('j.jenis_jabatan_nama', $jenisJabatan);
        }

        return $builder;
    }

    public function getSummary($bulan = [], array $params = [])
    {
        $periodYear = (int) ($params['period_year'] ?? 0);
        $category = trim((string) ($params['category'] ?? ''));
        $jenisJabatan = trim((string) ($params['jenis_jabatan'] ?? ''));

        $builder = $this->db->table('txn_kompetensi a')
            ->join('data_support_kompetensi_jabatan j', 'j.id = a.jabatan_id', 'left');

        $builder->select("
            COUNT(a.id) AS total_rekap,
            COUNT(DISTINCT a.instansi_id) AS total_instansi,
            SUM(COALESCE(a.total_peserta, 0)) AS total_peserta,
            SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'cact%' THEN 1 ELSE 0 END) AS cact_metode,
            SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'cact%' THEN COALESCE(a.total_peserta, 0) ELSE 0 END) AS total_peserta_cact,
            SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'proasn%' THEN COALESCE(a.total_peserta, 0) ELSE 0 END) AS total_peserta_proasn,
            SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'integrasi%' THEN COALESCE(a.total_peserta, 0) ELSE 0 END) AS total_peserta_integrasi,
            SUM(CASE WHEN j.jenis_jabatan_nama = 'Struktural' THEN COALESCE(a.total_peserta, 0) ELSE 0 END) AS total_struktural,
            SUM(CASE WHEN j.jenis_jabatan_nama = 'Fungsional' THEN COALESCE(a.total_peserta, 0) ELSE 0 END) AS total_fungsional,
            SUM(CASE WHEN j.jenis_jabatan_nama = 'Pelaksana' THEN COALESCE(a.total_peserta, 0) ELSE 0 END) AS total_pelaksana,
            MAX(COALESCE(a.updated_at, a.created_at)) AS last_update
        ", false);

        if ($periodYear > 2000) {
            $builder->where('a.tahun', $periodYear);
        }

        if (!empty($bulan)) {
            $builder->whereIn("MONTH(IF(a.tanggal IS NULL OR CAST(a.tanggal AS CHAR) = '0000-00-00', a.created_at, a.tanggal))", $bulan, false);
        }

        if ($category !== '' && strtolower($category) !== 'all') {
            $this->applySumberFilter($builder, $category);
        }

        if ($jenisJabatan !== '' && strtolower($jenisJabatan) !== 'all') {
            $builder->where('j.jenis_jabatan_nama', $jenisJabatan);
        }

        $row = $builder->get()->getRowArray() ?: [];

        // Tab counts (filtered by year/bulan/jenis_jabatan, NOT by category/sumber so all tab badges stay accurate)
        $tabBuilder = $this->db->table('txn_kompetensi a')
            ->join('data_support_kompetensi_jabatan j', 'j.id = a.jabatan_id', 'left')
            ->select("
                COUNT(a.id) AS tab_total_all,
                SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'cact%' THEN 1 ELSE 0 END) AS tab_total_cact,
                SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'integrasi%' THEN 1 ELSE 0 END) AS tab_total_integrasi,
                SUM(CASE WHEN LOWER(REPLACE(a.metode, ' ', '')) LIKE 'proasn%' THEN 1 ELSE 0 END) AS tab_total_proasn
            ", false);
        if ($periodYear > 2000) {
            $tabBuilder->where('a.tahun', $periodYear);
        }
        if (!empty($bulan)) {
            $tabBuilder->whereIn("MONTH(IF(a.tanggal IS NULL OR CAST(a.tanggal AS CHAR) = '0000-00-00', a.created_at, a.tanggal))", $bulan, false);
        }
        if ($jenisJabatan !== '' && strtolower($jenisJabatan) !== 'all') {
            $tabBuilder->where('j.jenis_jabatan_nama', $jenisJabatan);
        }
        $tabRow = $tabBuilder->get()->getRowArray() ?: [];

        $targetBuilder = $this->db->table('txn_kompetensi_target')
            ->select('
                SUM(COALESCE(target_pns, 0)) AS total_target_proasn,
                SUM(COALESCE(populasi_pns_aktif, 0)) AS total_populasi_pns,
                SUM(CASE WHEN COALESCE(target_pns, 0) > 0 THEN 1 ELSE 0 END) AS instansi_bertahap_target
            ', false)
            ->where('sumber', 'ProASN');

        if ($periodYear > 2000) {
            $targetBuilder->where('tahun', $periodYear);
        }

        $targetRow = $targetBuilder->get()->getRowArray() ?: [];

        $totalPopulasi = (int) ($targetRow['total_populasi_pns'] ?? 0);
        if ($periodYear <= 2000) {
            $latestPopRow = $this->db->table('txn_kompetensi_target')
                ->select('SUM(COALESCE(populasi_pns_aktif, 0)) AS pop')
                ->where('sumber', 'ProASN')
                ->where('tahun', 2026)
                ->get()
                ->getRowArray();
            $totalPopulasi = (int) ($latestPopRow['pop'] ?? $totalPopulasi);
        }

        $totalTargetProasn = (int) ($targetRow['total_target_proasn'] ?? 0);
        $totalProasn = (int) ($row['total_peserta_proasn'] ?? 0);
        $capaianProasn = $totalTargetProasn > 0
            ? round(($totalProasn / $totalTargetProasn) * 100, 2)
            : 0;

        return [
            'total_rekap' => (int) ($row['total_rekap'] ?? 0),
            'total_instansi' => (int) ($row['total_instansi'] ?? 0),
            'total_peserta' => (int) ($row['total_peserta'] ?? 0),
            'cact_metode' => (int) ($row['cact_metode'] ?? 0),
            'total_peserta_cact' => (int) ($row['total_peserta_cact'] ?? 0),
            'total_peserta_proasn' => $totalProasn,
            'total_peserta_integrasi' => (int) ($row['total_peserta_integrasi'] ?? 0),
            'total_struktural' => (int) ($row['total_struktural'] ?? 0),
            'total_fungsional' => (int) ($row['total_fungsional'] ?? 0),
            'total_pelaksana' => (int) ($row['total_pelaksana'] ?? 0),
            'total_target_proasn' => $totalTargetProasn,
            'total_populasi_pns' => $totalPopulasi,
            'instansi_bertahap_target' => (int) ($targetRow['instansi_bertahap_target'] ?? 0),
            'capaian_proasn_persen' => $capaianProasn,
            'tab_total_all' => (int) ($tabRow['tab_total_all'] ?? 0),
            'tab_total_cact' => (int) ($tabRow['tab_total_cact'] ?? 0),
            'tab_total_integrasi' => (int) ($tabRow['tab_total_integrasi'] ?? 0),
            'tab_total_proasn' => (int) ($tabRow['tab_total_proasn'] ?? 0),
            'last_update' => $row['last_update'] ?? null,
        ];
    }

    public function getJabatanOptions(): array
    {
        return $this->db->table('data_support_kompetensi_jabatan')
            ->select('id, jenis_jabatan_nama, jenis_kelompok_jabatan, jenjang_jf, urutan')
            ->where('is_active', 1)
            ->orderBy('urutan', 'ASC')
            ->orderBy('id', 'ASC')
            ->get()
            ->getResultArray();
    }

    public function getYearOptions(): array
    {
        $rows = $this->db->query("
            SELECT DISTINCT tahun FROM txn_kompetensi WHERE tahun > 2000
            UNION
            SELECT DISTINCT tahun FROM txn_kompetensi_target WHERE tahun > 2000
            ORDER BY tahun DESC
        ")->getResultArray();

        $years = array_map(static fn($r) => (string) $r['tahun'], $rows);
        if (empty($years)) {
            $years = ['2026', '2025', '2024', '2023'];
        }
        return $years;
    }

    public function resolveJabatanId(string $jenisJabatan, string $kelompokJabatan, string $jenjangJf = ''): ?int
    {
        $row = $this->db->table('data_support_kompetensi_jabatan')
            ->select('id')
            ->where('LOWER(jenis_jabatan_nama)', strtolower(trim($jenisJabatan)))
            ->where('LOWER(jenis_kelompok_jabatan)', strtolower(trim($kelompokJabatan)))
            ->where('LOWER(jenjang_jf)', strtolower(trim($jenjangJf)))
            ->get()
            ->getRowArray();

        return $row ? (int) $row['id'] : null;
    }

    public function getProasnTargetForInstansiYear(int $tahun, int $instansiId): ?array
    {
        $row = $this->db->table('txn_kompetensi_target')
            ->where('tahun', $tahun)
            ->where('instansi_id', $instansiId)
            ->where('sumber', 'ProASN')
            ->get()
            ->getRowArray();

        return $row ?: null;
    }

    public function getTargetList(int $tahun = 2026, string $search = ''): array
    {
        $builder = $this->db->table('data_instansi d')
            ->select("
                d.kodeins AS instansi_id,
                d.nama AS instansi_nama,
                d.wilayah,
                d.kanreg,
                t.id AS target_id,
                t.uid AS target_uid,
                COALESCE(t.tahun, {$tahun}) AS tahun,
                COALESCE(t.target_pns, 0) AS target_pns,
                COALESCE(t.populasi_pns_aktif, 0) AS populasi_pns_aktif,
                t.keterangan,
                t.updated_at,
                COALESCE(r.realisasi_proasn, 0) AS realisasi_proasn,
                COALESCE(r.realisasi_cact, 0) AS realisasi_cact,
                COALESCE(r.realisasi_integrasi, 0) AS realisasi_integrasi,
                COALESCE(r.realisasi_total, 0) AS realisasi_total
            ", false)
            ->join(
                'txn_kompetensi_target t',
                "t.instansi_id = d.kodeins AND t.tahun = {$tahun} AND t.sumber = 'ProASN'",
                'left',
                false
            )
            ->join(
                "(
                    SELECT
                        instansi_id,
                        SUM(CASE WHEN LOWER(REPLACE(metode, ' ', '')) LIKE 'proasn%' THEN COALESCE(total_peserta, 0) ELSE 0 END) AS realisasi_proasn,
                        SUM(CASE WHEN LOWER(REPLACE(metode, ' ', '')) LIKE 'cact%' THEN COALESCE(total_peserta, 0) ELSE 0 END) AS realisasi_cact,
                        SUM(CASE WHEN LOWER(REPLACE(metode, ' ', '')) LIKE 'integrasi%' THEN COALESCE(total_peserta, 0) ELSE 0 END) AS realisasi_integrasi,
                        SUM(COALESCE(total_peserta, 0)) AS realisasi_total
                    FROM txn_kompetensi
                    WHERE tahun = {$tahun}
                    GROUP BY instansi_id
                ) r",
                'r.instansi_id = d.kodeins',
                'left',
                false
            )
            ->whereIn('d.wilayah', ['jabar', 'banten'])
            ->orderBy('d.nama', 'ASC');

        if ($search !== '') {
            $builder->groupStart()
                ->like('d.nama', $search)
                ->orLike('d.kodeins', $search)
                ->groupEnd();
        }

        $rows = $builder->get()->getResultArray();
        foreach ($rows as &$row) {
            $target = (int) ($row['target_pns'] ?? 0);
            $realisasi = (int) ($row['realisasi_proasn'] ?? 0);
            $row['target_pns'] = $target;
            $row['realisasi_proasn'] = $realisasi;
            $row['populasi_pns_aktif'] = (int) ($row['populasi_pns_aktif'] ?? 0);
            $row['realisasi_cact'] = (int) ($row['realisasi_cact'] ?? 0);
            $row['realisasi_integrasi'] = (int) ($row['realisasi_integrasi'] ?? 0);
            $row['realisasi_total'] = (int) ($row['realisasi_total'] ?? 0);
            $row['sisa_target'] = max(0, $target - $realisasi);
            $row['capaian_persen'] = $target > 0 ? round(($realisasi / $target) * 100, 2) : 0;
        }

        return $rows;
    }

    public function saveTarget(
        int $tahun,
        int $instansiId,
        int $targetPns,
        ?int $populasiPns = null,
        string $keterangan = '',
        string $username = 'system'
    ): bool {
        $existing = $this->getProasnTargetForInstansiYear($tahun, $instansiId);
        if ($existing) {
            $updateData = [
                'target_pns' => $targetPns,
                'keterangan' => $keterangan !== '' ? $keterangan : null,
                'updated_by' => $username,
                'updated_at' => date('Y-m-d H:i:s'),
            ];
            if ($populasiPns !== null) {
                $updateData['populasi_pns_aktif'] = $populasiPns;
            }
            return $this->db->table('txn_kompetensi_target')
                ->where('id', (int) $existing['id'])
                ->update($updateData);
        }

        return $this->db->table('txn_kompetensi_target')->insert([
            'uid' => bin2hex(random_bytes(16)),
            'tahun' => $tahun,
            'instansi_id' => $instansiId,
            'sumber' => 'ProASN',
            'target_pns' => $targetPns,
            'populasi_pns_aktif' => $populasiPns,
            'keterangan' => $keterangan !== '' ? $keterangan : null,
            'created_by' => $username,
        ]);
    }

    public function removeTarget(string $key): bool
    {
        $builder = $this->db->table('txn_kompetensi_target');
        if (is_numeric($key)) {
            return $builder->where('id', (int) $key)->delete();
        }
        return $builder->where('uid', $key)->delete();
    }
}
