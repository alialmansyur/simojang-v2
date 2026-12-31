<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class SyncSdmJabatanSeeder extends Seeder
{
    public function run()
    {
        if (!$this->db->tableExists('cfg_cat_petugas') || !$this->db->tableExists('data_pegawai')) {
            return;
        }

        $now = date('Y-m-d H:i:s');

        $koordinatorNips = [
            '197005131991031001', // WAHYU, S.Kom., M.A.P. (Penanggung Jawab)
            '198511082008011001', // DELPA NOPRI KASMI, S.H., M.Si.
            '197308181998031001', // AGUS ZAINI, S.Sos.
            '196912172002121001', // SUPRIYADI, S.A.P., M.A.P.
            '197408101998031001', // JUWARDI, S.Sos., M.A.P.
            '197411061999022001', // RIANTY NOVIASARI, S.Kom.
            '197705062009121001', // HERDIN SAGALA, S.Sos., M.Si.
            '197407241999021001', // FACHRURRUZI, S.T.
            '197810202008121001', // SONY BUDI ASMARA, S.IP.
            '197812241998032001', // DWI SUNDARI, S.Sos.
            '197104101991032001', // ARIES APRIANY, S.Sos.
            '197108221998032001', // ROSTINA ROTUA AGUSTINA SINAGA, S.H.
            '197202241992032001', // ENUNG NURDJANAH,S.Sos,MAP
            '198612062015031002', // HAMID MUHAMMAD GHAZALI, S.H.
        ];

        $itNips = [
            '198105152015031001', // HENDI JUHENDI, S.E., M.Tr.AP.
            '198410182024211003', // DIAR OKTORA FADELLA, A.Md.
            '199110102022031004', // AVIANTO PRIDAYUTAMA, S.M.
            '199610102024211018', // REGY PRATAMA, S.AP.
            '198707302008122001', // WALETTA DINDA MARINA, S.T.
            '197510301995111001', // AKHMAD JUNAEDI, S.Kom.
            '197401101999021001', // ARMANSYAH MANURUNG, S.T.
            '198103122008121001', // AWALUDDIN, S.Kom.
            '198110012008121002', // AGUNG AMIARSA RAHAYU, S.T.
            '199011092022032007', // NOVA LASTRIANA, S.Kom.
            '199406092022031004', // FAUZAN GHIFARI IMRON, S.IP.
            '199311232019021009', // MUHAMAD LUTHFI REYZA, S.T.
            '198206082008121003', // JUNAEDI SIRAIT, A.Md.
            '199604282024211009', // IQBAL MUHAMMAD FAJAR NURALAM, S.T.
            '198708102024211011', // SAFITRA KARYALIGA SP, Amd.
            '199202092024211007', // YADI KURNIADI, A.Md.T.
            '199612052024211008', // RIJAL FADILAH, A.Md.Kom.
            '199707252024211004', // ALI AL MANSYUR, A.Md.
            '199912222025061002', // MUHAMMAD FIKRI FADILLAH, S.T.
            '200102102025061002', // PRAMBUDHI WIBOWO PANDJI, S.Kom.
            '198910242015031001', // SIGIT PRASTOMO, S.Pd.
            '198907232024211006', // AZAM JAMALUDIN, A.Md.
            '198806222015031002', // HARTONO UTORO, S.Kom.
            '199109032015032002', // SITI ZULAIKHA, S.Kom.
            '199509202025061001', // MUHAMAD ASEP ROHANDI, S.T.
        ];

        // Jabatan aktual dari sheet SDM (selain Pengawas yang menjadi default)
        $jabatanAktualMap = [
            // Koordinator
            '197005131991031001' => 'Koordinator',
            '198511082008011001' => 'Koordinator',
            '197308181998031001' => 'Koordinator',
            '196912172002121001' => 'Koordinator',
            '197408101998031001' => 'Koordinator',
            '197411061999022001' => 'Koordinator',
            '197705062009121001' => 'Koordinator',
            '197407241999021001' => 'Koordinator',
            '197810202008121001' => 'Koordinator',
            '197812241998032001' => 'Koordinator',
            '197104101991032001' => 'Koordinator',
            '197108221998032001' => 'Koordinator',
            '197202241992032001' => 'Koordinator',
            '198612062015031002' => 'Koordinator',
            // Petugas IT
            '198105152015031001' => 'Petugas IT',
            '198410182024211003' => 'Petugas IT',
            '199110102022031004' => 'Petugas IT',
            '199610102024211018' => 'Petugas IT',
            '198707302008122001' => 'Petugas IT',
            '197510301995111001' => 'Petugas IT',
            '197401101999021001' => 'Petugas IT',
            '198103122008121001' => 'Petugas IT',
            '198110012008121002' => 'Petugas IT',
            '199011092022032007' => 'Petugas IT',
            '199406092022031004' => 'Petugas IT',
            '199311232019021009' => 'Petugas IT',
            '198206082008121003' => 'Petugas IT',
            '199604282024211009' => 'Petugas IT',
            '198708102024211011' => 'Petugas IT',
            '199202092024211007' => 'Petugas IT',
            '199612052024211008' => 'Petugas IT',
            '199707252024211004' => 'Petugas IT',
            '199912222025061002' => 'Petugas IT',
            '200102102025061002' => 'Petugas IT',
            '198910242015031001' => 'Petugas IT',
            '198907232024211006' => 'Petugas IT',
            '198806222015031002' => 'Petugas IT',
            '199109032015032002' => 'Petugas IT',
            '199509202025061001' => 'Petugas IT',
            // Petugas registrasi
            '199007152015032003' => 'Petugas registrasi',
            '199710242024212025' => 'Petugas registrasi',
            '199908312025212011' => 'Petugas registrasi',
            '199401182025211023' => 'Petugas registrasi',
            '198010292025211036' => 'Petugas registrasi',
            '199608242025062002' => 'Petugas registrasi',
            '199205122025061002' => 'Petugas registrasi',
            '199004192025061001' => 'Petugas registrasi',
            '199502132025061001' => 'Petugas registrasi',
            '200004142025062006' => 'Petugas registrasi',
            '200101132025061003' => 'Petugas registrasi',
            '199402122025211036' => 'Petugas registrasi',
            // Pemeriksa berkas
            '196901221992032001' => 'Pemeriksa berkas',
            '199407172025212045' => 'Pemeriksa berkas',
            '199501282025212040' => 'Pemeriksa berkas',
            '200304122025212001' => 'Pemeriksa berkas',
            // Petugas penitipan barang
            '197808252025211031' => 'Petugas penitipan barang',
            '197908082025211061' => 'Petugas penitipan barang',
            '198002012025211044' => 'Petugas penitipan barang',
            '198505152025211112' => 'Petugas penitipan barang',
            '197301122025211026' => 'Petugas penitipan barang',
            '197512062025212010' => 'Petugas penitipan barang',
            '198206032025211059' => 'Petugas penitipan barang',
            '199012062025211063' => 'Petugas penitipan barang',
            '197511142025211034' => 'Petugas penitipan barang',
            '197205052025211039' => 'Petugas penitipan barang',
            '199108092025211057' => 'Petugas penitipan barang',
            // Petugas keamanan internal
            '197904182025211036' => 'Petugas keamanan internal',
            '198103072025211068' => 'Petugas keamanan internal',
            '198311272025211045' => 'Petugas keamanan internal',
            '198212272025211056' => 'Petugas keamanan internal',
            '197102132025211015' => 'Petugas keamanan internal',
            '197702202025211017' => 'Petugas keamanan internal',
            '198208022025211068' => 'Petugas keamanan internal',
            '198804082025211077' => 'Petugas keamanan internal',
            '198908062025211071' => 'Petugas keamanan internal',
            // Petugas body checking
            '197604222025212014' => 'Petugas body checking',
            '198308282025211071' => 'Petugas body checking',
            '198812132025212047' => 'Petugas body checking',
            '197903092025211038' => 'Petugas body checking',
            '198709282025212056' => 'Petugas body checking',
            '199509042025211048' => 'Petugas body checking',
            // Petugas kebersihan
            '197305152025211052' => 'Petugas kebersihan',
            '199304122025211075' => 'Petugas kebersihan',
            '198204222025211061' => 'Petugas kebersihan',
        ];

        $tidakSiapMap = [
            '197005131991031001' => 'Kepala Kantor Regional III BKN Bandung',
            '198511082008011001' => 'Kepala Bagian Tata Usaha',
            '199110102022031004' => 'SEKRETARIS KAKANREG',
            '197808252025211031' => 'DRIVER TIDAK BERTUGAS',
            '197908082025211061' => 'DRIVER TIDAK BERTUGAS',
            '198002012025211044' => 'DRIVER TIDAK BERTUGAS',
            '198505152025211112' => 'DRIVER TIDAK BERTUGAS',
            '197301122025211026' => 'DRIVER TIDAK BERTUGAS',
            '197408101998031001' => 'Koordinator (Tidak Siap Bertugas)',
            '199509302024212031' => 'Sakit (Hamil)',
            '198108112015032002' => 'Kurang sehat',
            '197302191998032001' => 'ADA MASALAH DILUTUT',
            '199207272018012003' => 'suami ada tugas keluar kota, jadi anak tidak ada yg menjaga',
            '199606042022032005' => 'CUTI MELAHIRKAN',
            '196909241991032001' => 'Masalah Kesehatan',
            '199006082014022007' => 'Mohon tidak dijadwalkan weekend',
            '197601282002121001' => 'istri dalam proses penyembuhan dikarenakan sakit kronis',
            '199702202020122004' => 'Cuti Melahirkan sampai Juli',
        ];

        $pegawaiList = $this->db->table('data_pegawai p')
            ->select('p.nip, p.nama, uk.nama AS tim_kerja')
            ->join('data_pegawai_unit_kerja uk', 'uk.id = p.unit_kerja_id', 'left')
            ->where('p.is_status', 1)
            ->where('p.nip IS NOT NULL')
            ->where('p.nip !=', '')
            ->get()
            ->getResultArray();

        $hasJabatanAktual = $this->db->fieldExists('jabatan_aktual', 'cfg_cat_petugas');

        foreach ($pegawaiList as $peg) {
            $nip = trim((string) $peg['nip']);
            if ($nip === '') {
                continue;
            }

            $role = 'Pengawas';
            if (in_array($nip, $koordinatorNips, true)) {
                $role = 'Koordinator';
            } elseif (in_array($nip, $itNips, true)) {
                $role = 'IT';
            }

            $jabatanAktual = $jabatanAktualMap[$nip] ?? 'Pengawas';
            $supportRoles = [
                'Petugas registrasi',
                'Pemeriksa berkas',
                'Petugas body checking',
                'Petugas keamanan internal',
                'Petugas penitipan barang',
                'Petugas kebersihan',
            ];
            if (in_array($jabatanAktual, $supportRoles, true)) {
                $role = $jabatanAktual;
            }
            $bisaBertugas  = isset($tidakSiapMap[$nip]) ? 'Tidak' : 'Ya';
            $catatan       = $tidakSiapMap[$nip] ?? null;

            $existing = $this->db->table('cfg_cat_petugas')->where('nip', $nip)->limit(1)->get()->getRowArray();
            $payload = [
                'nama'              => trim((string) $peg['nama']),
                'tim_kerja'         => $peg['tim_kerja'] ?: 'Kantor Regional III BKN',
                'jabatan_usulan'    => $role,
                'jabatan_final'     => $role,
                'bisa_bertugas'     => $bisaBertugas,
                'catatan'           => $catatan,
                'status_verifikasi' => 'approved',
                'updated_by'        => 'sync_sdm_sheet',
                'updated_at'        => $now,
            ];

            if ($hasJabatanAktual) {
                $payload['jabatan_aktual'] = $jabatanAktual;
            }

            if ($existing) {
                $this->db->table('cfg_cat_petugas')->where('id', $existing['id'])->update($payload);
            } else {
                $payload['nip']          = $nip;
                $payload['status_tugas'] = 'Hanya Dalam Kota';
                $payload['created_at']   = $now;
                $this->db->table('cfg_cat_petugas')->insert($payload);
            }
        }
    }
}
