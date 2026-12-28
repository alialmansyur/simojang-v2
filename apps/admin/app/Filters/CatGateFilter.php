<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class CatGateFilter implements FilterInterface
{
    public static function resolveSecret(): string
    {
        $jwtSecret = trim((string) (env('JWT_TOKEN_SECRET') ?: (getenv('JWT_TOKEN_SECRET') ?: ($_ENV['JWT_TOKEN_SECRET'] ?? ''))));
        if ($jwtSecret !== '') {
            return $jwtSecret;
        }
        $encKey = trim((string) (env('encryption.key') ?: (getenv('encryption.key') ?: '')));
        return $encKey !== '' ? hash('sha256', 'cat_gate_' . $encKey) : '';
    }

    public function before(RequestInterface $request, $arguments = null)
    {
        $secret = self::resolveSecret();
        if ($secret === '') {
            return $this->jsonError($request, 500, 'Konfigurasi keamanan server belum lengkap.');
        }

        // 1. Cek X-Cat-Gate-Token (diterbitkan oleh /gate/verify)
        $gateToken = trim((string) ($request->getHeaderLine('X-Cat-Gate-Token') ?: ($request->getServer('HTTP_X_CAT_GATE_TOKEN') ?? '')));
        if ($gateToken !== '') {
            try {
                $decoded = JWT::decode($gateToken, new Key($secret, 'HS256'));
                if (($decoded->scope ?? '') !== 'cat_tim_mapping_gate') {
                    return $this->jsonError($request, 401, 'Token akses Tim CAT tidak valid.');
                }

                $nip = preg_replace('/\D+/', '', trim((string) ($decoded->nip ?? '')));
                if ($nip === '') {
                    return $this->jsonError($request, 401, 'Identitas NIP pada token tidak valid.');
                }

                $pengelola = db_connect()->table('cfg_cat_pengelola')
                    ->select('nip, nama, is_active')
                    ->where('nip', $nip)
                    ->where('is_active', 1)
                    ->limit(1)
                    ->get()
                    ->getRowArray();

                if (!$pengelola) {
                    return $this->jsonError($request, 403, 'Akses pengelola CAT telah dicabut atau tidak aktif.');
                }

                $_SERVER['HTTP_X_CAT_VERIFIED_NIP']  = $nip;
                $_SERVER['HTTP_X_CAT_VERIFIED_NAMA'] = trim((string) ($decoded->nama ?? ($pengelola['nama'] ?? $nip)));
                return null;
            } catch (ExpiredException $e) {
                return $this->jsonError($request, 401, 'Sesi gate Tim CAT telah berakhir. Silakan verifikasi ulang NIP & kode akses.');
            } catch (\Throwable $e) {
                return $this->jsonError($request, 401, 'Token akses Tim CAT tidak valid.');
            }
        }

        // 2. Fallback: izinkan jika user sudah login SIMOJANG via JWT utama (Authorization: Bearer / session)
        $authHeader = $request->getServer('HTTP_AUTHORIZATION')
            ?? $request->getServer('REDIRECT_HTTP_AUTHORIZATION')
            ?? $request->getHeaderLine('Authorization');

        $jwtToken = null;
        if (!empty($authHeader) && preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
            $jwtToken = $matches[1];
        } elseif (session()->get('jwt_auth_token')) {
            $jwtToken = session()->get('jwt_auth_token');
        }

        if (!empty($jwtToken)) {
            try {
                $decoded = JWT::decode($jwtToken, new Key($secret, 'HS256'));
                $userId  = (int) ($decoded->user_id ?? 0);
                if ($userId > 0) {
                    $userRow = db_connect()->table('auth_users')
                        ->select('id, username, fullname, role, is_active')
                        ->where('id', $userId)
                        ->where('is_active', 1)
                        ->limit(1)
                        ->get()
                        ->getRowArray();
                    if ($userRow) {
                        $role = strtoupper(trim((string) ($userRow['role'] ?? '')));
                        $nip  = preg_replace('/\D+/', '', trim((string) ($userRow['username'] ?? '')));
                        $isWhitelisted = $nip !== '' && (bool) db_connect()->table('cfg_cat_pengelola')
                            ->where('nip', $nip)
                            ->where('is_active', 1)
                            ->limit(1)
                            ->get()
                            ->getRowArray();
                        if (in_array($role, ['ADM', 'KDL'], true) || $isWhitelisted) {
                            $_SERVER['HTTP_X_CAT_VERIFIED_NIP']  = $nip !== '' ? $nip : (string) $userRow['username'];
                            $_SERVER['HTTP_X_CAT_VERIFIED_NAMA'] = trim((string) ($userRow['fullname'] ?? $userRow['username']));
                            return null;
                        }
                        return $this->jsonError($request, 403, 'Akun Anda tidak memiliki akses ke Pemetaan Petugas CAT.');
                    }
                }
            } catch (\Throwable $e) {
                // Fall through ke 401
            }
        }

        return $this->jsonError($request, 401, 'Akses ditolak. Silakan verifikasi NIP & kode akses Tim CAT terlebih dahulu.');
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }

    private function jsonError(RequestInterface $request, int $code, string $message): ResponseInterface
    {
        $response = service('response')
            ->setStatusCode($code)
            ->setJSON([
                'status'  => 'error',
                'code'    => $code,
                'message' => $message,
            ]);

        return Cors::applyAllowedHeadersToResponse($request, $response);
    }
}
