<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class ExpandCatPetugasRoles extends Migration
{
    public function up()
    {
        $enumList = "'Koordinator','IT','Pengawas','Petugas registrasi','Pemeriksa berkas','Petugas body checking','Petugas keamanan internal','Petugas penitipan barang','Petugas kebersihan'";

        if ($this->db->tableExists('cfg_cat_petugas')) {
            $col = $this->db->query("SHOW COLUMNS FROM cfg_cat_petugas WHERE Field = 'jabatan_final'")->getRowArray();
            if ($col && stripos((string) ($col['Type'] ?? ''), 'enum') === 0) {
                $this->db->query("ALTER TABLE cfg_cat_petugas MODIFY COLUMN jabatan_final ENUM({$enumList}) NULL DEFAULT NULL");
            }

            if ($this->db->fieldExists('jabatan_aktual', 'cfg_cat_petugas')) {
                $this->db->query("UPDATE cfg_cat_petugas SET jabatan_aktual = 'Koordinator', jabatan_final = 'Koordinator' WHERE jabatan_aktual = 'Penanggung Jawab'");

                $supportRoles = [
                    'Petugas registrasi',
                    'Pemeriksa berkas',
                    'Petugas body checking',
                    'Petugas keamanan internal',
                    'Petugas penitipan barang',
                    'Petugas kebersihan',
                ];
                $inList = implode("','", $supportRoles);
                $this->db->query("UPDATE cfg_cat_petugas SET jabatan_final = jabatan_aktual WHERE jabatan_aktual IN ('{$inList}')");
            }
        }

        if ($this->db->tableExists('txn_cat_tim')) {
            $col = $this->db->query("SHOW COLUMNS FROM txn_cat_tim WHERE Field = 'peran'")->getRowArray();
            if ($col && stripos((string) ($col['Type'] ?? ''), 'enum') === 0) {
                $this->db->query("ALTER TABLE txn_cat_tim MODIFY COLUMN peran ENUM({$enumList}) NOT NULL DEFAULT 'Pengawas'");
            }
        }
    }

    public function down()
    {
        // Keep expanded role schema safely on rollback
    }
}
