<?php

namespace App\Controllers\Apps\Services;

use App\Controllers\BaseController;
use App\Models\Apps\Services\CatTimMappingModel;
use CodeIgniter\HTTP\ResponseInterface;

class CatTimMappingController extends BaseController
{
    protected CatTimMappingModel $model;

    public function __construct()
    {
        $this->model = new CatTimMappingModel();
    }

    private function payload(): array
    {
        $json = $this->request->getJSON(true);
        $data = (is_array($json) && !empty($json)) ? $json : ($this->request->getPost() ?: []);
        if (!is_array($data)) {
            $data = [];
        }

        // Pastikan identitas aktor berasal dari token terverifikasi, bukan spoofed payload
        $verifiedNip  = trim((string) ($_SERVER['HTTP_X_CAT_VERIFIED_NIP'] ?? ''));
        $verifiedNama = trim((string) ($_SERVER['HTTP_X_CAT_VERIFIED_NAMA'] ?? ''));
        if ($verifiedNip !== '') {
            $data['actor_nip']  = $verifiedNip;
            $data['updated_by'] = $verifiedNip;
            if (str_contains((string) $this->request->getUri()->getPath(), 'presence/heartbeat')) {
                $data['nip']  = $verifiedNip;
                $data['nama'] = $verifiedNama !== '' ? $verifiedNama : ($data['nama'] ?? $verifiedNip);
            }
        }

        return $data;
    }

    private function respondFromResult(array $result): ResponseInterface
    {
        if (empty($result['ok'])) {
            return $this->response
                ->setStatusCode((int) ($result['code'] ?? 400))
                ->setJSON([
                    'status'  => 'error',
                    'message' => $result['message'] ?? 'Terjadi kesalahan.',
                ]);
        }

        return $this->response->setJSON(array_merge(['status' => 'success'], $result));
    }

    public function verifyGate(): ResponseInterface
    {
        $data = $this->payload();
        $nip  = (string) ($data['nip'] ?? '');
        $pin  = (string) ($data['pin'] ?? $data['kode_akses'] ?? '');

        return $this->respondFromResult($this->model->verifyGateAccess($nip, $pin));
    }

    public function bootstrap(): ResponseInterface
    {
        $seleksiId = $this->request->getGet('seleksi_id');
        $data = $this->model->getBootstrap($seleksiId !== null ? (int) $seleksiId : null);

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $data,
        ]);
    }

    public function heartbeatPresence(): ResponseInterface
    {
        $users = $this->model->heartbeatPresence($this->payload());
        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $users,
        ]);
    }

    public function leavePresence(): ResponseInterface
    {
        $data = $this->payload();
        $nip  = (string) ($data['actor_nip'] ?? $data['nip'] ?? '');
        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $this->model->leavePresence($nip),
        ]);
    }

    public function activePresence(): ResponseInterface
    {
        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $this->model->getActivePresence(),
        ]);
    }

    public function createTilok(): ResponseInterface
    {
        return $this->respondFromResult($this->model->createTilok($this->payload()));
    }

    public function updateTilok(): ResponseInterface
    {
        return $this->respondFromResult($this->model->updateTilok($this->payload()));
    }

    public function deleteTilok(): ResponseInterface
    {
        $data    = $this->payload();
        $tilokId = (int) ($data['id'] ?? $data['tilok_id'] ?? 0);
        return $this->respondFromResult($this->model->deleteTilok($tilokId));
    }

    public function updateTilokStatus(): ResponseInterface
    {
        $data    = $this->payload();
        $tilokId = (int) ($data['id'] ?? $data['tilok_id'] ?? 0);
        $status  = (string) ($data['status_pelaksanaan'] ?? $data['status'] ?? '');
        return $this->respondFromResult($this->model->updateTilokStatus($tilokId, $status));
    }

    public function createTeam(): ResponseInterface
    {
        return $this->respondFromResult($this->model->createTeam($this->payload()));
    }

    public function updateTeam(): ResponseInterface
    {
        return $this->respondFromResult($this->model->updateTeam($this->payload()));
    }

    public function deleteTeam(): ResponseInterface
    {
        $data   = $this->payload();
        $teamId = (int) ($data['id'] ?? $data['tim_id'] ?? 0);
        return $this->respondFromResult($this->model->deleteTeam($teamId));
    }

    public function saveUdinSlot(): ResponseInterface
    {
        return $this->respondFromResult($this->model->saveUdinSlot($this->payload()));
    }

    public function assignPegawai(): ResponseInterface
    {
        return $this->respondFromResult($this->model->assignPegawai($this->payload()));
    }

    public function moveAssignment(): ResponseInterface
    {
        return $this->respondFromResult($this->model->moveAssignment($this->payload()));
    }

    public function updateAssignmentDates(): ResponseInterface
    {
        return $this->respondFromResult($this->model->updateAssignmentDates($this->payload()));
    }

    public function deleteAssignment(): ResponseInterface
    {
        $data  = $this->payload();
        $timId = (int) ($data['id'] ?? $data['assign_id'] ?? 0);
        return $this->respondFromResult($this->model->deleteAssignment($timId));
    }

    public function mutateAssignment(): ResponseInterface
    {
        return $this->respondFromResult($this->model->mutateAssignment($this->payload()));
    }

    public function getMutationLogs(): ResponseInterface
    {
        $filters = [
            'seleksi_id'   => $this->request->getGet('seleksi_id'),
            'jenis_mutasi' => $this->request->getGet('jenis_mutasi'),
            'search'       => $this->request->getGet('search'),
        ];

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $this->model->getMutationLogs($filters),
        ]);
    }

    public function updatePegawai(): ResponseInterface
    {
        return $this->respondFromResult($this->model->updatePegawaiMaster($this->payload()));
    }

    public function syncPengelola(): ResponseInterface
    {
        $data      = $this->payload();
        $seleksiId = (int) ($data['seleksi_id'] ?? 0);
        return $this->respondFromResult($this->model->syncToPengelola($seleksiId));
    }

    public function getRekapitulasi(): ResponseInterface
    {
        $filters = [
            'seleksi_id'  => $this->request->getGet('seleksi_id'),
            'tilok_id'    => $this->request->getGet('tilok_id'),
            'instansi_id' => $this->request->getGet('instansi_id'),
        ];

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $this->model->getRekapitulasi($filters),
        ]);
    }

    public function getRekapitulasiTilok(int $tilokId): ResponseInterface
    {
        $seleksiId = $this->request->getGet('seleksi_id');

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $this->model->getRekapitulasiTilok($tilokId, $seleksiId !== null ? (int) $seleksiId : null),
        ]);
    }
}
