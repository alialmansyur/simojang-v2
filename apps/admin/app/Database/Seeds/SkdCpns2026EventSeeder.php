<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class SkdCpns2026EventSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');
        $uid1 = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex(random_bytes(16)), 4));
        $uid2 = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex(random_bytes(16)), 4));

        $p = $this->db->table('txn_cat_jenis_periode')
            ->where('jenis_tes_id', 1)
            ->where('periode', 2027)
            ->get()
            ->getRowArray();

        if (!$p) {
            $this->db->table('txn_cat_jenis_periode')->insert([
                'uid'          => $uid1,
                'jenis_tes_id' => 1,
                'periode'      => 2027,
                'created_by'   => '199707252024211004',
                'created_at'   => $now,
                'updated_at'   => $now,
            ]);
        }

        $s = $this->db->table('txn_cat_seleksi')
            ->where('nama_seleksi', 'SKD CPNS Tahun Anggaran 2026')
            ->where('periode', 2027)
            ->get()
            ->getRowArray();

        if (!$s) {
            $this->db->table('txn_cat_seleksi')->insert([
                'uid'          => $uid2,
                'jenis_tes_id' => 1,
                'nama_seleksi' => 'SKD CPNS Tahun Anggaran 2026',
                'periode'      => 2027,
                'created_by'   => '199707252024211004',
                'created_at'   => $now,
                'updated_at'   => $now,
            ]);
        }
    }
}
