<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddPerformanceIndexesToCatMappingTables extends Migration
{
    private function hasIndex(string $table, string $indexName): bool
    {
        $rows = $this->db->query("SHOW INDEX FROM `{$table}` WHERE Key_name = ?", [$indexName])->getResultArray();
        return !empty($rows);
    }

    public function up()
    {
        if ($this->db->tableExists('txn_cat_tim')) {
            if (!$this->hasIndex('txn_cat_tim', 'idx_cat_tim_conflict')) {
                $this->db->query('ALTER TABLE `txn_cat_tim` ADD INDEX `idx_cat_tim_conflict` (`nip`, `status_penugasan`, `tanggal_mulai`, `tanggal_selesai`)');
            }
            if (!$this->hasIndex('txn_cat_tim', 'idx_cat_tim_jadwal_status')) {
                $this->db->query('ALTER TABLE `txn_cat_tim` ADD INDEX `idx_cat_tim_jadwal_status` (`jadwal_id`, `status_penugasan`)');
            }
        }

        if ($this->db->tableExists('txn_cat_jadwal') && !$this->hasIndex('txn_cat_jadwal', 'idx_cat_jadwal_seleksi_tilok')) {
            $this->db->query('ALTER TABLE `txn_cat_jadwal` ADD INDEX `idx_cat_jadwal_seleksi_tilok` (`seleksi_id`, `tilok_id`, `tim_urutan`)');
        }

        if ($this->db->tableExists('txn_cat_hasil') && !$this->hasIndex('txn_cat_hasil', 'idx_cat_hasil_seleksi_date')) {
            $this->db->query('ALTER TABLE `txn_cat_hasil` ADD INDEX `idx_cat_hasil_seleksi_date` (`seleksi_id`, `period_date`, `sesi`)');
        }
    }

    public function down()
    {
        if ($this->db->tableExists('txn_cat_tim')) {
            if ($this->hasIndex('txn_cat_tim', 'idx_cat_tim_conflict')) {
                $this->db->query('ALTER TABLE `txn_cat_tim` DROP INDEX `idx_cat_tim_conflict`');
            }
            if ($this->hasIndex('txn_cat_tim', 'idx_cat_tim_jadwal_status')) {
                $this->db->query('ALTER TABLE `txn_cat_tim` DROP INDEX `idx_cat_tim_jadwal_status`');
            }
        }

        if ($this->db->tableExists('txn_cat_jadwal') && $this->hasIndex('txn_cat_jadwal', 'idx_cat_jadwal_seleksi_tilok')) {
            $this->db->query('ALTER TABLE `txn_cat_jadwal` DROP INDEX `idx_cat_jadwal_seleksi_tilok`');
        }

        if ($this->db->tableExists('txn_cat_hasil') && $this->hasIndex('txn_cat_hasil', 'idx_cat_hasil_seleksi_date')) {
            $this->db->query('ALTER TABLE `txn_cat_hasil` DROP INDEX `idx_cat_hasil_seleksi_date`');
        }
    }
}
