<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddJabatanAktualToCfgCatPetugas extends Migration
{
    public function up()
    {
        if (!$this->db->tableExists('cfg_cat_petugas')) {
            return;
        }

        if (!$this->db->fieldExists('jabatan_aktual', 'cfg_cat_petugas')) {
            $this->forge->addColumn('cfg_cat_petugas', [
                'jabatan_aktual' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 100,
                    'null'       => true,
                    'default'    => null,
                    'after'      => 'jabatan_final',
                ],
            ]);
        }
    }

    public function down()
    {
        if ($this->db->tableExists('cfg_cat_petugas') && $this->db->fieldExists('jabatan_aktual', 'cfg_cat_petugas')) {
            $this->forge->dropColumn('cfg_cat_petugas', 'jabatan_aktual');
        }
    }
}
