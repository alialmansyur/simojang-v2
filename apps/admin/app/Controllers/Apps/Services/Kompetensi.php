<?php

namespace App\Controllers\Apps\Services;

use App\Controllers\BaseController;
use App\Models\Apps\Services\KompetensiModel;
use App\Models\Apps\AppsModel;
use App\Libraries\ExcelUploader;
use App\Libraries\DataTablesLib;

class Kompetensi extends BaseController
{
    protected $kompetensimodel;
    protected $apps;
    protected $uploader;
    protected $dataTables;

    public function __construct()
    {
        $this->kompetensimodel = new KompetensiModel();
        $this->apps = new AppsModel();
        $this->uploader = new ExcelUploader();
        $this->dataTables = new DataTablesLib();
    }

    public function getOptions()
    {
        return $this->response->setJSON([
            'status' => true,
            'jabatan_options' => $this->kompetensimodel->getJabatanOptions(),
            'years' => $this->kompetensimodel->getYearOptions(),
            'sumber_options' => ['CACT', 'Integrasi Data', 'ProASN'],
        ]);
    }

    public function getData()
    {
        $bulan = $this->request->getPost('bulan');
        $category = trim((string) ($this->request->getPost('category') ?? ''));
        $jenisJabatan = trim((string) ($this->request->getPost('jenis_jabatan') ?? ''));
        $periodYear = (int) ($this->request->getPost('period_year') ?? 0);

        if (!is_array($bulan)) {
            $bulan = [];
        }

        $bulan = array_values(array_filter(array_map('intval', $bulan), static function ($item) {
            return $item >= 1 && $item <= 12;
        }));

        $builder = $this->kompetensimodel->getBuilder('recap-kompetensi', [
            'bulan'         => $bulan,
            'category'      => $category,
            'jenis_jabatan' => $jenisJabatan,
            'period_year'   => $periodYear,
        ]);

        $columns = [
            ['data' => 'id', 'search' => false, 'order' => 'a.id'],
            ['data' => 'uid', 'search' => false, 'order' => false],
            ['data' => 'instansi_nama', 'search' => 'd.nama', 'order' => 'd.nama'],
            ['data' => 'instansi_id', 'search' => false, 'order' => false],
            ['data' => 'wilayah', 'search' => false, 'order' => false],
            ['data' => 'kanreg', 'search' => false, 'order' => false],
            ['data' => 'logo', 'search' => false, 'order' => false],
            ['data' => 'tahun', 'search' => 'a.tahun', 'order' => 'a.tahun'],
            ['data' => 'jabatan_id', 'search' => false, 'order' => false],
            ['data' => 'jenis_jabatan_nama', 'search' => 'j.jenis_jabatan_nama', 'order' => 'j.jenis_jabatan_nama'],
            ['data' => 'jenis_kelompok_jabatan', 'search' => 'j.jenis_kelompok_jabatan', 'order' => 'j.jenis_kelompok_jabatan'],
            ['data' => 'jenjang_jf', 'search' => 'j.jenjang_jf', 'order' => 'j.jenjang_jf'],
            ['data' => 'tanggal', 'search' => 'a.tanggal', 'order' => 'a.tanggal'],
            ['data' => 'metode', 'search' => 'a.metode', 'order' => 'a.metode'],
            ['data' => 'total_peserta', 'search' => false, 'order' => 'a.total_peserta'],
            ['data' => 'created_by', 'search' => 'a.created_by', 'order' => 'a.created_by'],
            ['data' => 'updated_by', 'search' => false, 'order' => false],
            ['data' => 'created_at', 'search' => 'a.created_at', 'order' => 'a.created_at'],
            ['data' => 'updated_at', 'search' => false, 'order' => 'a.updated_at'],
        ];

        $result = $this->dataTables->render($builder, $columns);
        return $this->response->setJSON($result);
    }

    public function getSummary()
    {
        $bulan = $this->request->getPost('bulan');
        $category = trim((string) ($this->request->getPost('category') ?? ''));
        $jenisJabatan = trim((string) ($this->request->getPost('jenis_jabatan') ?? ''));
        $periodYear = (int) ($this->request->getPost('period_year') ?? 0);

        if (!is_array($bulan)) {
            $bulan = [];
        }

        $bulan = array_values(array_filter(array_map('intval', $bulan), static function ($item) {
            return $item >= 1 && $item <= 12;
        }));

        return $this->response->setJSON([
            'status' => true,
            'summary' => $this->kompetensimodel->getSummary($bulan, [
                'category'      => $category,
                'jenis_jabatan' => $jenisJabatan,
                'period_year'   => $periodYear,
            ]),
        ]);
    }

    public function storeData()
    {
        $sess = session()->get();
        $key = trim((string) ($this->request->getPost('key') ?? ''));
        $instansi = (int) ($this->request->getPost('instansi') ?? 0);
        $tahun = (int) ($this->request->getPost('tahun') ?? 0);
        $tanggal = trim((string) ($this->request->getPost('tanggal') ?? ''));
        $metode = trim((string) ($this->request->getPost('metode') ?? $this->request->getPost('sumber') ?? ''));
        $totalPeserta = (int) ($this->request->getPost('total_peserta') ?? $this->request->getPost('jumlah_pns') ?? 0);

        $jabatanId = (int) ($this->request->getPost('jabatan_id') ?? 0);
        $jenisJabatan = trim((string) ($this->request->getPost('jenis_jabatan_nama') ?? ''));
        $kelompokJabatan = trim((string) ($this->request->getPost('jenis_kelompok_jabatan') ?? ''));
        $jenjangJf = trim((string) ($this->request->getPost('jenjang_jf') ?? ''));

        if ($tahun < 2000 && $tanggal !== '') {
            $tahun = (int) substr($tanggal, 0, 4);
        }
        if ($tanggal === '' && $tahun > 2000) {
            $tanggal = sprintf('%04d-01-01', $tahun);
        }

        if ($instansi <= 0 || $tahun < 2000 || $metode === '') {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Instansi, tahun, dan sumber data wajib diisi.',
            ]);
        }

        if ($jabatanId <= 0 && $jenisJabatan !== '' && $kelompokJabatan !== '') {
            $jabatanId = (int) ($this->kompetensimodel->resolveJabatanId($jenisJabatan, $kelompokJabatan, $jenjangJf) ?? 0);
        }
        if ($jabatanId <= 0) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Jenis jabatan, kelompok jabatan, dan jenjang JF wajib dipilih dari referensi yang valid.',
            ]);
        }

        $normalizedSumber = strtolower(str_replace(' ', '', $metode));
        if ($normalizedSumber === 'proasn') {
            $metode = 'ProASN';
            $targetRow = $this->kompetensimodel->getProasnTargetForInstansiYear($tahun, $instansi);
            if (!$targetRow || (int) ($targetRow['target_pns'] ?? 0) <= 0) {
                return $this->response->setStatusCode(422)->setJSON([
                    'status'  => 'error',
                    'message' => "Target ProASN tahun {$tahun} untuk instansi ini wajib ditetapkan terlebih dahulu pada tab Target ProASN.",
                ]);
            }
        }

        if ($key !== '') {
            $updateData = [
                'instansi_id'   => $instansi,
                'tahun'         => $tahun,
                'jabatan_id'    => $jabatanId,
                'tanggal'       => $tanggal,
                'metode'        => $metode,
                'total_peserta' => $totalPeserta,
                'updated_by'    => $sess['username'] ?? 'system',
                'updated_at'    => date('Y-m-d H:i:s'),
            ];

            if (is_numeric($key)) {
                $this->apps->updateData($updateData, $key, 'txn_kompetensi');
            } else {
                $this->apps->updateDataByField('uid', $key, $updateData, 'txn_kompetensi');
            }

            return $this->response->setJSON([
                'status'  => 'success',
                'message' => 'Data penilaian kompetensi berhasil diperbarui.',
            ]);
        }

        $this->apps->insertBatchData([[
            'uid'           => bin2hex(random_bytes(16)),
            'instansi_id'   => $instansi,
            'tahun'         => $tahun,
            'jabatan_id'    => $jabatanId,
            'tanggal'       => $tanggal,
            'metode'        => $metode,
            'total_peserta' => $totalPeserta,
            'created_by'    => $sess['username'] ?? 'system',
        ]], 'txn_kompetensi');

        $this->apps->storeData([
            'layanan_id' => 39,
            'tanggal'    => date('Y-m-d'),
            'created_by' => $sess['username'] ?? 'system',
        ], 'activity_daily_logs');

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Data penilaian kompetensi berhasil disimpan.',
        ]);
    }

    public function removeData()
    {
        $key = trim((string) $this->request->getPost('key'));
        if ($key === '') {
            return $this->response->setStatusCode(400)->setJSON([
                'status'  => false,
                'message' => 'Kunci data tidak valid',
            ]);
        }

        if (is_numeric($key)) {
            $this->apps->removeData((int) $key, 'txn_kompetensi');
        } else {
            $this->apps->removeDataByField('uid', $key, 'txn_kompetensi');
        }
        return $this->response->setJSON([
            'status'  => true,
            'message' => 'Data Berhasil di hapus',
        ]);
    }

    public function importData()
    {
        $session = session()->get();
        $file    = $this->request->getFile('file');

        try {
            $this->uploader->validateFile($file);
            $localPath = $file->getTempName();
            $rows      = $this->uploader->parseExcel($localPath);
        } catch (\Throwable $e) {
            return $this->apiException($e, $e instanceof \RuntimeException ? $e->getMessage() : 'Berkas Excel tidak valid atau gagal dibaca.', 422, 'Kompetensi::importData');
        }

        if (!is_array($rows) || count($rows) < 2) {
            return $this->apiError('Data kosong atau format salah.', 422);
        }

        $dataBatch = [];

        foreach (array_slice($rows, 1) as $index => $row) {
            if (empty($row[0])) {
                continue;
            }

            if (count($row) >= 7 && is_numeric($row[4])) {
                $instansiID = $this->apps->getInstansiID($row[0]);
                $jabatanId = $this->kompetensimodel->resolveJabatanId(
                    (string) ($row[1] ?? ''),
                    (string) ($row[2] ?? ''),
                    (string) ($row[3] ?? '')
                );
                $tahun = (int) $row[4];
                $sumber = trim((string) ($row[5] ?? ''));
                $jumlahPns = (int) ($row[6] ?? 0);

                if (!$instansiID || !$jabatanId || $tahun < 2000 || $sumber === '') {
                    continue;
                }

                $dataBatch[] = [
                    'uid'           => bin2hex(random_bytes(16)),
                    'instansi_id'   => $instansiID,
                    'tahun'         => $tahun,
                    'jabatan_id'    => $jabatanId,
                    'tanggal'       => sprintf('%04d-01-01', $tahun),
                    'metode'        => $sumber,
                    'total_peserta' => $jumlahPns,
                    'created_by'    => $session['username'] ?? 'system',
                ];
            } else {
                $instansiID = $this->apps->getInstansiID($row[0]);
                $tanggal = ExcelUploader::excelDate($row[1]);
                $tahun = (int) substr((string) $tanggal, 0, 4);

                $dataBatch[] = [
                    'uid'           => bin2hex(random_bytes(16)),
                    'instansi_id'   => $instansiID,
                    'tahun'         => $tahun > 2000 ? $tahun : (int) date('Y'),
                    'jabatan_id'    => null,
                    'tanggal'       => $tanggal,
                    'metode'        => $row[2],
                    'total_peserta' => (int) ($row[3] ?? 0),
                    'created_by'    => $session['username'] ?? 'system',
                ];
            }
        }

        if (!empty($dataBatch)) {
            $this->apps->insertBatchData($dataBatch, 'txn_kompetensi');
            $this->apps->storeData([
                'layanan_id' => 39,
                'tanggal'    => date('Y-m-d'),
                'created_by' => $session['username'] ?? 'system',
            ], 'activity_daily_logs');
        }

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Upload dan import data berhasil (' . count($dataBatch) . ' baris).',
        ]);
    }

    public function getTargets()
    {
        $tahun = (int) ($this->request->getPost('tahun') ?: date('Y'));
        $search = trim((string) ($this->request->getPost('search') ?? ''));

        $rows = $this->kompetensimodel->getTargetList($tahun, $search);

        return $this->response->setJSON([
            'status' => true,
            'tahun'  => $tahun,
            'data'   => $rows,
        ]);
    }

    public function storeTarget()
    {
        $sess = session()->get();
        $username = $sess['username'] ?? 'system';
        $tahun = (int) ($this->request->getPost('tahun') ?? 0);
        $instansiId = (int) ($this->request->getPost('instansi_id') ?? 0);
        $targetPns = (int) ($this->request->getPost('target_pns') ?? 0);
        $rawPop = $this->request->getPost('populasi_pns_aktif');
        $populasiPns = ($rawPop !== null && $rawPop !== '') ? (int) $rawPop : null;
        $keterangan = trim((string) ($this->request->getPost('keterangan') ?? ''));

        if ($tahun < 2000 || $instansiId <= 0 || $targetPns < 0) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Tahun, instansi, dan target ProASN tidak boleh negatif.',
            ]);
        }

        $this->kompetensimodel->saveTarget($tahun, $instansiId, $targetPns, $populasiPns, $keterangan, $username);

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Target ProASN berhasil disimpan.',
        ]);
    }

    public function removeTarget()
    {
        $key = trim((string) $this->request->getPost('key'));
        if ($key === '') {
            return $this->response->setStatusCode(400)->setJSON([
                'status'  => false,
                'message' => 'Kunci target tidak valid.',
            ]);
        }

        $this->kompetensimodel->removeTarget($key);

        return $this->response->setJSON([
            'status'  => true,
            'message' => 'Target ProASN berhasil dihapus.',
        ]);
    }
}
