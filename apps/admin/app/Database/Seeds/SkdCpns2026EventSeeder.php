<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class SkdCpns2026EventSeeder extends Seeder
{
    private function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
        $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }

    public function run()
    {
        $now = date('Y-m-d H:i:s');
        $startDate = '2027-02-04';
        $endDate   = '2027-02-21';

        // 1. Pastikan periode 2027 untuk jenis_tes_id = 1 (SKD CPNS)
        $periodeRow = $this->db->table('txn_cat_jenis_periode')
            ->where('jenis_tes_id', 1)
            ->where('periode', 2027)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$periodeRow) {
            $this->db->table('txn_cat_jenis_periode')->insert([
                'uid'          => $this->uuid(),
                'jenis_tes_id' => 1,
                'periode'      => 2027,
                'created_by'   => '199707252024211004',
                'created_at'   => $now,
                'updated_at'   => $now,
            ]);
            $jenisPeriodeId = (int) $this->db->insertID();
        } else {
            $jenisPeriodeId = (int) $periodeRow['id'];
        }

        // 2. Pastikan event SKD CPNS Tahun Anggaran 2026 ada (>= cutoff 2026-12-25)
        $seleksiRow = $this->db->table('txn_cat_seleksi')
            ->where('nama_seleksi', 'SKD CPNS Tahun Anggaran 2026')
            ->where('periode', 2027)
            ->limit(1)
            ->get()
            ->getRowArray();

        if (!$seleksiRow) {
            $this->db->table('txn_cat_seleksi')->insert([
                'uid'          => $this->uuid(),
                'jenis_tes_id' => 1,
                'nama_seleksi' => 'SKD CPNS Tahun Anggaran 2026',
                'periode'      => 2027,
                'created_by'   => '199707252024211004',
                'created_at'   => $now,
                'updated_at'   => $now,
            ]);
            $seleksiId = (int) $this->db->insertID();
        } else {
            $seleksiId = (int) $seleksiRow['id'];
        }

        // 3. Pastikan 15 Titik Lokasi (4-21 Feb 2027, 18 hari) & Tim 1 per Tilok
        $tiloks = [
            ['Kantor Regional III BKN Bandung', 'Kota Bandung', 200, 'Dalam Kota'],
            ['UPT BKN Bandung', 'Kota Bandung', 200, 'Dalam Kota'],
            ['Lokasi Mandiri Bandung 1', 'Kota Bandung', 500, 'Dalam Kota'],
            ['Lokasi Mandiri Bandung 2', 'Kota Bandung', 400, 'Dalam Kota'],
            ['Lokasi Mandiri Bandung 3', 'Kota Bandung', 400, 'Dalam Kota'],
            ['Lokasi Mandiri Bandung 4', 'Kota Bandung', 500, 'Dalam Kota'],
            ['Lokasi Mandiri Bandung 5', 'Kota Bandung', 500, 'Dalam Kota'],
            ['Lokasi Mandiri Bandung 6', 'Kota Bandung', 100, 'Dalam Kota'],
            ['Lokasi BKN Tasikmalaya 1', 'Kota Tasikmalaya', 500, 'Luar Kota'],
            ['Lokasi BKN Tasikmalaya 2', 'Kota Tasikmalaya', 100, 'Luar Kota'],
            ['Lokasi BKN Cirebon 1', 'Kota Cirebon', 400, 'Luar Kota'],
            ['Lokasi BKN Cirebon 2', 'Kota Cirebon', 300, 'Luar Kota'],
            ['UPT BKN Serang', 'Kota Serang', 50, 'Luar Kota'],
            ['Lokasi Mandiri Serang 1', 'Kota Serang', 400, 'Luar Kota'],
            ['Lokasi Mandiri Serang 2', 'Kota Serang', 500, 'Luar Kota'],
        ];

        foreach ($tiloks as [$namaTilok, $kota, $kapasitas, $kategori]) {
            $existingTilok = $this->db->table('txn_cat_tilok')
                ->where('seleksi_id', $seleksiId)
                ->where('nama_tilok', $namaTilok)
                ->limit(1)
                ->get()
                ->getRowArray();

            if (!$existingTilok) {
                $this->db->table('txn_cat_tilok')->insert([
                    'uid'                => $this->uuid(),
                    'seleksi_id'         => $seleksiId,
                    'jenis_periode_id'   => $jenisPeriodeId,
                    'jenis_tes_id'       => 1,
                    'period'             => '2027',
                    'period_start_date'  => $startDate,
                    'period_end_date'    => $endDate,
                    'tanggal_mulai'      => $startDate,
                    'tanggal_selesai'    => $endDate,
                    'nama_tilok'         => $namaTilok,
                    'kota'               => $kota,
                    'kapasitas'          => $kapasitas,
                    'lokasi_kategori'    => $kategori,
                    'status_pelaksanaan' => 'akan_datang',
                    'created_by'         => '199707252024211004',
                    'created_at'         => $now,
                    'updated_at'         => $now,
                ]);
                $tilokId = (int) $this->db->insertID();
            } else {
                $tilokId = (int) $existingTilok['id'];
            }

            $existingTim = $this->db->table('txn_cat_jadwal')
                ->where('seleksi_id', $seleksiId)
                ->where('tilok_id', $tilokId)
                ->where('tim_urutan', 1)
                ->limit(1)
                ->get()
                ->getRowArray();

            if (!$existingTim) {
                $isLuarKota = $kategori === 'Luar Kota';
                $this->db->table('txn_cat_jadwal')->insert([
                    'uid'              => $this->uuid(),
                    'jenis_periode_id' => $jenisPeriodeId,
                    'jenis_tes_id'     => 1,
                    'seleksi_id'       => $seleksiId,
                    'tilok_id'         => $tilokId,
                    'nama_jadwal'      => 'Tim 1 - ' . $namaTilok,
                    'tim_label'        => 'Tim 1',
                    'tim_urutan'       => 1,
                    'tanggal_mulai'    => $startDate,
                    'tanggal_selesai'  => $endDate,
                    'buffer_sebelum'   => $isLuarKota ? 2 : 0,
                    'buffer_sesudah'   => $isLuarKota ? 1 : 0,
                    'st_status'        => 'menunggu',
                    'status'           => 'aktif',
                    'created_by'       => '199707252024211004',
                    'created_at'       => $now,
                    'updated_at'       => $now,
                ]);
            }
        }

        // 4. Sinkronkan jabatan Koordinator / IT / Pengawas & jabatan_aktual dari SDM
        $this->call(SyncSdmJabatanSeeder::class);
    }
}
