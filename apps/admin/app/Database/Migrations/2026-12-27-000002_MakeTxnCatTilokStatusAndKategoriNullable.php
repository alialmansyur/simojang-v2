<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class MakeTxnCatTilokStatusAndKategoriNullable extends Migration
{
    public function up()
    {
        if (!$this->db->tableExists('txn_cat_tilok')) {
            return;
        }

        $this->forge->modifyColumn('txn_cat_tilok', [
            'lokasi_kategori' => [
                'type'       => 'ENUM',
                'constraint' => ['Dalam Kota', 'Luar Kota'],
                'null'       => true,
                'default'    => null,
            ],
            'status_pelaksanaan' => [
                'type'       => 'ENUM',
                'constraint' => ['persiapan', 'berjalan', 'selesai'],
                'null'       => true,
                'default'    => null,
            ],
        ]);

        // Reset legacy rows (before cutoff 2026-12-25) back to NULL so only new data is populated
        $this->db->table('txn_cat_tilok')
            ->groupStart()
                ->where('created_at <', '2026-12-25 00:00:00')
                ->orWhere('created_at IS NULL')
            ->groupEnd()
            ->update([
                'lokasi_kategori'    => null,
                'status_pelaksanaan' => null,
            ]);
    }

    public function down()
    {
        if (!$this->db->tableExists('txn_cat_tilok')) {
            return;
        }

        $this->db->table('txn_cat_tilok')
            ->where('lokasi_kategori IS NULL')
            ->update(['lokasi_kategori' => 'Dalam Kota']);

        $this->db->table('txn_cat_tilok')
            ->where('status_pelaksanaan IS NULL')
            ->update(['status_pelaksanaan' => 'persiapan']);

        $this->forge->modifyColumn('txn_cat_tilok', [
            'lokasi_kategori' => [
                'type'       => 'ENUM',
                'constraint' => ['Dalam Kota', 'Luar Kota'],
                'null'       => false,
                'default'    => 'Dalam Kota',
            ],
            'status_pelaksanaan' => [
                'type'       => 'ENUM',
                'constraint' => ['persiapan', 'berjalan', 'selesai'],
                'null'       => false,
                'default'    => 'persiapan',
            ],
        ]);
    }
}
