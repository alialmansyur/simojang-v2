<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddAkanDatangToTxnCatTilokStatus extends Migration
{
    public function up()
    {
        if (!$this->db->tableExists('txn_cat_tilok')) {
            return;
        }

        $this->db->query(
            "ALTER TABLE `txn_cat_tilok` MODIFY COLUMN `status_pelaksanaan` ENUM('persiapan','berjalan','selesai','akan_datang') NULL DEFAULT NULL"
        );
    }

    public function down()
    {
        if (!$this->db->tableExists('txn_cat_tilok')) {
            return;
        }

        $this->db->table('txn_cat_tilok')
            ->where('status_pelaksanaan', 'akan_datang')
            ->update(['status_pelaksanaan' => 'persiapan']);

        $this->forge->modifyColumn('txn_cat_tilok', [
            'status_pelaksanaan' => [
                'type'       => 'ENUM',
                'constraint' => ['persiapan', 'berjalan', 'selesai'],
                'null'       => true,
                'default'    => null,
            ],
        ]);
    }
}
