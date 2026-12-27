<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class EnhanceCatTimMappingSchema extends Migration
{
    public function up()
    {
        // 1. ALTER data_support_jenis_tes
        if ($this->db->tableExists('data_support_jenis_tes') && !$this->db->fieldExists('mode_penjadwalan', 'data_support_jenis_tes')) {
            $this->forge->addColumn('data_support_jenis_tes', [
                'mode_penjadwalan' => [
                    'type'       => 'ENUM',
                    'constraint' => ['PER_TILOK', 'PER_SESI_INSTANSI'],
                    'null'       => false,
                    'default'    => 'PER_TILOK',
                    'after'      => 'nama',
                ],
            ]);
        }

        // 2. ALTER txn_cat_tilok
        if ($this->db->tableExists('txn_cat_tilok')) {
            $tilokCols = [];
            if (!$this->db->fieldExists('kota', 'txn_cat_tilok')) {
                $tilokCols['kota'] = [
                    'type'       => 'VARCHAR',
                    'constraint' => 100,
                    'null'       => true,
                    'after'      => 'nama_tilok',
                ];
            }
            if (!$this->db->fieldExists('lokasi_kategori', 'txn_cat_tilok')) {
                $tilokCols['lokasi_kategori'] = [
                    'type'       => 'ENUM',
                    'constraint' => ['Dalam Kota', 'Luar Kota'],
                    'null'       => false,
                    'default'    => 'Dalam Kota',
                    'after'      => 'kapasitas',
                ];
            }
            if (!$this->db->fieldExists('tanggal_mulai', 'txn_cat_tilok')) {
                $tilokCols['tanggal_mulai'] = [
                    'type'  => 'DATE',
                    'null'  => true,
                    'after' => 'period_end_date',
                ];
            }
            if (!$this->db->fieldExists('tanggal_selesai', 'txn_cat_tilok')) {
                $tilokCols['tanggal_selesai'] = [
                    'type'  => 'DATE',
                    'null'  => true,
                    'after' => 'tanggal_mulai',
                ];
            }
            if (!$this->db->fieldExists('status_pelaksanaan', 'txn_cat_tilok')) {
                $tilokCols['status_pelaksanaan'] = [
                    'type'       => 'ENUM',
                    'constraint' => ['persiapan', 'berjalan', 'selesai'],
                    'null'       => false,
                    'default'    => 'persiapan',
                    'after'      => 'lokasi_kategori',
                ];
            }
            if (!empty($tilokCols)) {
                $this->forge->addColumn('txn_cat_tilok', $tilokCols);
            }
        }

        // 3. ALTER txn_cat_jadwal
        if ($this->db->tableExists('txn_cat_jadwal')) {
            $jadwalCols = [];
            if (!$this->db->fieldExists('tim_label', 'txn_cat_jadwal')) {
                $jadwalCols['tim_label'] = [
                    'type'       => 'VARCHAR',
                    'constraint' => 50,
                    'null'       => true,
                    'default'    => 'Tim 1',
                    'after'      => 'nama_jadwal',
                ];
            }
            if (!$this->db->fieldExists('tim_urutan', 'txn_cat_jadwal')) {
                $jadwalCols['tim_urutan'] = [
                    'type'       => 'TINYINT',
                    'unsigned'   => true,
                    'null'       => false,
                    'default'    => 1,
                    'after'      => 'tim_label',
                ];
            }
            if (!$this->db->fieldExists('sesi', 'txn_cat_jadwal')) {
                $jadwalCols['sesi'] = [
                    'type'     => 'TINYINT',
                    'unsigned' => true,
                    'null'     => true,
                    'after'    => 'tim_urutan',
                ];
            }
            if (!$this->db->fieldExists('jam_mulai', 'txn_cat_jadwal')) {
                $jadwalCols['jam_mulai'] = [
                    'type'  => 'TIME',
                    'null'  => true,
                    'after' => 'tanggal_selesai',
                ];
            }
            if (!$this->db->fieldExists('jam_selesai', 'txn_cat_jadwal')) {
                $jadwalCols['jam_selesai'] = [
                    'type'  => 'TIME',
                    'null'  => true,
                    'after' => 'jam_mulai',
                ];
            }
            if (!$this->db->fieldExists('buffer_sebelum', 'txn_cat_jadwal')) {
                $jadwalCols['buffer_sebelum'] = [
                    'type'     => 'TINYINT',
                    'unsigned' => true,
                    'null'     => false,
                    'default'  => 0,
                    'after'    => 'jam_selesai',
                ];
            }
            if (!$this->db->fieldExists('buffer_sesudah', 'txn_cat_jadwal')) {
                $jadwalCols['buffer_sesudah'] = [
                    'type'     => 'TINYINT',
                    'unsigned' => true,
                    'null'     => false,
                    'default'  => 0,
                    'after'    => 'buffer_sebelum',
                ];
            }
            if (!empty($jadwalCols)) {
                $this->forge->addColumn('txn_cat_jadwal', $jadwalCols);
            }
        }

        // 4. ALTER txn_cat_tim
        if ($this->db->tableExists('txn_cat_tim')) {
            $timCols = [];
            if (!$this->db->fieldExists('sesi', 'txn_cat_tim')) {
                $timCols['sesi'] = [
                    'type'     => 'TINYINT',
                    'unsigned' => true,
                    'null'     => true,
                    'after'    => 'peran',
                ];
            }
            if (!$this->db->fieldExists('jam_mulai', 'txn_cat_tim')) {
                $timCols['jam_mulai'] = [
                    'type'  => 'TIME',
                    'null'  => true,
                    'after' => 'tanggal_selesai',
                ];
            }
            if (!$this->db->fieldExists('jam_selesai', 'txn_cat_tim')) {
                $timCols['jam_selesai'] = [
                    'type'  => 'TIME',
                    'null'  => true,
                    'after' => 'jam_mulai',
                ];
            }
            if (!$this->db->fieldExists('buffer_sebelum', 'txn_cat_tim')) {
                $timCols['buffer_sebelum'] = [
                    'type'     => 'TINYINT',
                    'unsigned' => true,
                    'null'     => false,
                    'default'  => 0,
                    'after'    => 'jam_selesai',
                ];
            }
            if (!$this->db->fieldExists('buffer_sesudah', 'txn_cat_tim')) {
                $timCols['buffer_sesudah'] = [
                    'type'     => 'TINYINT',
                    'unsigned' => true,
                    'null'     => false,
                    'default'  => 0,
                    'after'    => 'buffer_sebelum',
                ];
            }
            if (!$this->db->fieldExists('status_penugasan', 'txn_cat_tim')) {
                $timCols['status_penugasan'] = [
                    'type'       => 'ENUM',
                    'constraint' => ['aktif', 'digantikan', 'dimutasi', 'dibatalkan'],
                    'null'       => false,
                    'default'    => 'aktif',
                    'after'      => 'buffer_sesudah',
                ];
            }
            if (!$this->db->fieldExists('replaced_from_tim_id', 'txn_cat_tim')) {
                $timCols['replaced_from_tim_id'] = [
                    'type'       => 'BIGINT',
                    'constraint' => 20,
                    'unsigned'   => true,
                    'null'       => true,
                    'after'      => 'status_penugasan',
                ];
            }
            if (!$this->db->fieldExists('st_status', 'txn_cat_tim')) {
                $timCols['st_status'] = [
                    'type'       => 'ENUM',
                    'constraint' => ['draft', 'terbit_st', 'perlu_revisi'],
                    'null'       => false,
                    'default'    => 'draft',
                    'after'      => 'replaced_from_tim_id',
                ];
            }
            if (!empty($timCols)) {
                $this->forge->addColumn('txn_cat_tim', $timCols);
            }
        }

        // 5. CREATE TABLE cfg_cat_petugas
        if (!$this->db->tableExists('cfg_cat_petugas')) {
            $this->forge->addField([
                'id' => [
                    'type'           => 'BIGINT',
                    'constraint'     => 20,
                    'unsigned'       => true,
                    'auto_increment' => true,
                ],
                'nip' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 30,
                    'null'       => false,
                ],
                'nama' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => false,
                ],
                'tim_kerja' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 150,
                    'null'       => true,
                ],
                'domisili_kecamatan' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 100,
                    'null'       => true,
                ],
                'domisili_kota' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 100,
                    'null'       => true,
                ],
                'jabatan_usulan' => [
                    'type'       => 'ENUM',
                    'constraint' => ['Koordinator', 'IT', 'Pengawas'],
                    'null'       => true,
                ],
                'jabatan_final' => [
                    'type'       => 'ENUM',
                    'constraint' => ['Koordinator', 'IT', 'Pengawas'],
                    'null'       => true,
                ],
                'bisa_bertugas' => [
                    'type'       => 'ENUM',
                    'constraint' => ['Ya', 'Tidak'],
                    'null'       => false,
                    'default'    => 'Ya',
                ],
                'status_tugas' => [
                    'type'       => 'ENUM',
                    'constraint' => ['Hanya Dalam Kota', 'Bisa Luar Kota'],
                    'null'       => false,
                    'default'    => 'Hanya Dalam Kota',
                ],
                'status_verifikasi' => [
                    'type'       => 'ENUM',
                    'constraint' => ['pending', 'approved', 'rejected'],
                    'null'       => false,
                    'default'    => 'approved',
                ],
                'catatan' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => true,
                ],
                'updated_by' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 100,
                    'null'       => true,
                ],
                'created_at' => [
                    'type' => 'DATETIME',
                    'null' => true,
                ],
                'updated_at' => [
                    'type' => 'DATETIME',
                    'null' => true,
                ],
            ]);
            $this->forge->addKey('id', true);
            $this->forge->addUniqueKey('nip', 'uk_cfg_cat_petugas_nip');
            $this->forge->addKey('bisa_bertugas', false, false, 'idx_cfg_cat_petugas_avail');
            $this->forge->createTable('cfg_cat_petugas', true);
        }

        // 6. CREATE TABLE txn_cat_tim_mutasi_log
        if (!$this->db->tableExists('txn_cat_tim_mutasi_log')) {
            $this->forge->addField([
                'id' => [
                    'type'           => 'BIGINT',
                    'constraint'     => 20,
                    'unsigned'       => true,
                    'auto_increment' => true,
                ],
                'seleksi_id' => [
                    'type'       => 'INT',
                    'constraint' => 11,
                    'unsigned'   => true,
                    'null'       => false,
                ],
                'jenis_mutasi' => [
                    'type'       => 'ENUM',
                    'constraint' => ['ganti_petugas', 'pindah_tilok', 'geser_tanggal'],
                    'null'       => false,
                ],
                'tim_id_lama' => [
                    'type'       => 'BIGINT',
                    'constraint' => 20,
                    'unsigned'   => true,
                    'null'       => true,
                ],
                'tim_id_baru' => [
                    'type'       => 'BIGINT',
                    'constraint' => 20,
                    'unsigned'   => true,
                    'null'       => true,
                ],
                'nip_lama' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 30,
                    'null'       => true,
                ],
                'nama_lama' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => true,
                ],
                'nip_baru' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 30,
                    'null'       => true,
                ],
                'nama_baru' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => true,
                ],
                'tilok_asal' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => true,
                ],
                'tilok_tujuan' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => true,
                ],
                'tanggal_efektif' => [
                    'type' => 'DATE',
                    'null' => false,
                ],
                'alasan' => [
                    'type' => 'TEXT',
                    'null' => true,
                ],
                'dampak_st' => [
                    'type'       => 'ENUM',
                    'constraint' => ['belum_st', 'perlu_revisi_st'],
                    'null'       => false,
                    'default'    => 'belum_st',
                ],
                'created_by' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 100,
                    'null'       => true,
                ],
                'created_at' => [
                    'type' => 'DATETIME',
                    'null' => true,
                ],
            ]);
            $this->forge->addKey('id', true);
            $this->forge->addKey('seleksi_id', false, false, 'idx_mutasi_log_seleksi');
            $this->forge->addKey('jenis_mutasi', false, false, 'idx_mutasi_log_jenis');
            $this->forge->createTable('txn_cat_tim_mutasi_log', true);
        }

        // 7. CREATE TABLE txn_cat_presence
        if (!$this->db->tableExists('txn_cat_presence')) {
            $this->forge->addField([
                'nip' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 30,
                    'null'       => false,
                ],
                'nama' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 255,
                    'null'       => false,
                ],
                'peran' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 50,
                    'null'       => true,
                ],
                'active_tab' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 30,
                    'null'       => true,
                ],
                'last_seen_at' => [
                    'type' => 'DATETIME',
                    'null' => false,
                ],
            ]);
            $this->forge->addKey('nip', true);
            $this->forge->addKey('last_seen_at', false, false, 'idx_cat_presence_last_seen');
            $this->forge->createTable('txn_cat_presence', true);
        }
    }

    public function down()
    {
        $this->forge->dropTable('txn_cat_presence', true);
        $this->forge->dropTable('txn_cat_tim_mutasi_log', true);
        $this->forge->dropTable('cfg_cat_petugas', true);

        if ($this->db->tableExists('txn_cat_tim')) {
            foreach (['st_status', 'replaced_from_tim_id', 'status_penugasan', 'buffer_sesudah', 'buffer_sebelum', 'jam_selesai', 'jam_mulai', 'sesi'] as $col) {
                if ($this->db->fieldExists($col, 'txn_cat_tim')) {
                    $this->forge->dropColumn('txn_cat_tim', $col);
                }
            }
        }

        if ($this->db->tableExists('txn_cat_jadwal')) {
            foreach (['buffer_sesudah', 'buffer_sebelum', 'jam_selesai', 'jam_mulai', 'sesi', 'tim_urutan', 'tim_label'] as $col) {
                if ($this->db->fieldExists($col, 'txn_cat_jadwal')) {
                    $this->forge->dropColumn('txn_cat_jadwal', $col);
                }
            }
        }

        if ($this->db->tableExists('txn_cat_tilok')) {
            foreach (['status_pelaksanaan', 'tanggal_selesai', 'tanggal_mulai', 'lokasi_kategori', 'kota'] as $col) {
                if ($this->db->fieldExists($col, 'txn_cat_tilok')) {
                    $this->forge->dropColumn('txn_cat_tilok', $col);
                }
            }
        }

        if ($this->db->tableExists('data_support_jenis_tes') && $this->db->fieldExists('mode_penjadwalan', 'data_support_jenis_tes')) {
            $this->forge->dropColumn('data_support_jenis_tes', 'mode_penjadwalan');
        }
    }
}
