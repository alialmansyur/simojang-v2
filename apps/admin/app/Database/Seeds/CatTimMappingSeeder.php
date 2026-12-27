<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class CatTimMappingSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        // 1. Update mode_penjadwalan on data_support_jenis_tes
        if ($this->db->tableExists('data_support_jenis_tes') && $this->db->fieldExists('mode_penjadwalan', 'data_support_jenis_tes')) {
            $perSesiCodes = ['UDIN/UPKP', 'UDIN', 'CACT', 'PROASN', 'SIMULASI', 'UJIKOM', 'AC'];
            $rows = $this->db->table('data_support_jenis_tes')->get()->getResultArray();
            foreach ($rows as $row) {
                $kode = strtoupper(trim((string) ($row['kode'] ?? '')));
                $nama = strtoupper(trim((string) ($row['nama'] ?? '')));
                $isPerSesi = in_array($kode, $perSesiCodes, true)
                    || str_contains($kode, 'UDIN')
                    || str_contains($kode, 'CACT')
                    || str_contains($nama, 'PROFIL');

                $this->db->table('data_support_jenis_tes')
                    ->where('id', $row['id'])
                    ->update([
                        'mode_penjadwalan' => $isPerSesi ? 'PER_SESI_INSTANSI' : 'PER_TILOK',
                    ]);
            }
        }

        // 2. Seed cfg_cat_petugas from data_pegawai (safe fallback if empty)
        if ($this->db->tableExists('cfg_cat_petugas')) {
            $pegawaiRows = [];
            if ($this->db->tableExists('data_pegawai')) {
                $pegawaiRows = $this->db->table('data_pegawai p')
                    ->select('p.nip, p.nama, p.jabatan, uk.nama AS unit_kerja_nama')
                    ->join('data_pegawai_unit_kerja uk', 'uk.id = p.unit_kerja_id', 'left')
                    ->where('p.nip IS NOT NULL')
                    ->where('p.nip !=', '')
                    ->where('p.is_status', 1)
                    ->orderBy('p.nama', 'ASC')
                    ->get()
                    ->getResultArray();
            }

            if (!empty($pegawaiRows)) {
                foreach ($pegawaiRows as $row) {
                    $nip = trim((string) $row['nip']);
                    if ($nip === '') {
                        continue;
                    }
                    $exists = $this->db->table('cfg_cat_petugas')
                        ->where('nip', $nip)
                        ->limit(1)
                        ->get()
                        ->getRowArray();

                    if ($exists) {
                        continue;
                    }

                    $jabatan = strtolower((string) ($row['jabatan'] ?? ''));
                    $unitKerja = trim((string) ($row['unit_kerja_nama'] ?? 'Kantor Regional III BKN'));
                    $role = 'Pengawas';
                    if (str_contains($jabatan, 'kepala') || str_contains($jabatan, 'koordinator') || str_contains($jabatan, 'madya')) {
                        $role = 'Koordinator';
                    } elseif (str_contains($jabatan, 'pranata komputer') || str_contains($jabatan, 'sistem informasi') || str_contains($jabatan, 'it')) {
                        $role = 'IT';
                    }

                    $this->db->table('cfg_cat_petugas')->insert([
                        'nip'                => $nip,
                        'nama'               => trim((string) $row['nama']),
                        'tim_kerja'          => $unitKerja !== '' ? $unitKerja : 'Kantor Regional III BKN',
                        'domisili_kecamatan' => 'Bandung Wetan',
                        'domisili_kota'      => 'Kota Bandung',
                        'jabatan_usulan'     => $role,
                        'jabatan_final'      => $role,
                        'bisa_bertugas'      => 'Ya',
                        'status_tugas'       => 'Bisa Luar Kota',
                        'status_verifikasi'  => 'approved',
                        'catatan'            => 'Seeded otomatis dari data_pegawai',
                        'updated_by'         => 'seeder',
                        'created_at'         => $now,
                        'updated_at'         => $now,
                    ]);
                }
            } else {
                // Safe fallback if data_pegawai is empty
                $fallbacks = [
                    ['nip' => '198504122010011011', 'nama' => 'Rudi Hartono', 'tim_kerja' => 'Tim Kerja Sistem Informasi', 'jabatan' => 'Koordinator', 'status_tugas' => 'Bisa Luar Kota'],
                    ['nip' => '199707252024211004', 'nama' => 'Ali Al Mansyur', 'tim_kerja' => 'Tim Kerja Sistem Informasi', 'jabatan' => 'IT', 'status_tugas' => 'Bisa Luar Kota'],
                    ['nip' => '198811032014031002', 'nama' => 'Budi Santoso', 'tim_kerja' => 'Tim Kerja Pengawasan', 'jabatan' => 'IT', 'status_tugas' => 'Bisa Luar Kota'],
                    ['nip' => '199008172015022003', 'nama' => 'Dewi Sartika', 'tim_kerja' => 'Bagian Tata Usaha', 'jabatan' => 'Pengawas', 'status_tugas' => 'Hanya Dalam Kota'],
                    ['nip' => '199203212018012005', 'nama' => 'Siti Aminah', 'tim_kerja' => 'Subbagian Umum', 'jabatan' => 'Pengawas', 'status_tugas' => 'Hanya Dalam Kota'],
                ];

                foreach ($fallbacks as $fb) {
                    $exists = $this->db->table('cfg_cat_petugas')->where('nip', $fb['nip'])->limit(1)->get()->getRowArray();
                    if ($exists) {
                        continue;
                    }
                    $this->db->table('cfg_cat_petugas')->insert([
                        'nip'                => $fb['nip'],
                        'nama'               => $fb['nama'],
                        'tim_kerja'          => $fb['tim_kerja'],
                        'domisili_kecamatan' => 'Bandung Wetan',
                        'domisili_kota'      => 'Kota Bandung',
                        'jabatan_usulan'     => $fb['jabatan'],
                        'jabatan_final'      => $fb['jabatan'],
                        'bisa_bertugas'      => 'Ya',
                        'status_tugas'       => $fb['status_tugas'],
                        'status_verifikasi'  => 'approved',
                        'catatan'            => 'Fallback seeder awal',
                        'updated_by'         => 'seeder',
                        'created_at'         => $now,
                        'updated_at'         => $now,
                    ]);
                }
            }
        }
    }
}
