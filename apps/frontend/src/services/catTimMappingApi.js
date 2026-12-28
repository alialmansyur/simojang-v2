import { API_BASE_URL, ApiError } from './api'
import { getAuthSession } from './auth'

const BASE_PATH = `${API_BASE_URL}/api/apps-cat/tim-mapping`
const PUBLIC_ACCESS_KEY = 'simojang_cat_mapping_actor'

function getGateHeaders() {
  const headers = {}
  try {
    const authSession = getAuthSession()
    if (authSession?.token) {
      headers.Authorization = `Bearer ${authSession.token}`
    }
    const rawActor = sessionStorage.getItem(PUBLIC_ACCESS_KEY)
    if (rawActor) {
      const parsed = JSON.parse(rawActor)
      if (parsed?.token) {
        headers['X-Cat-Gate-Token'] = parsed.token
      }
    }
  } catch {
    // ignore storage access errors
  }
  return headers
}

async function request(path, { method = 'GET', body, params } = {}) {
  let url = `${BASE_PATH}${path}`
  if (params && typeof params === 'object') {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v))
      }
    })
    const query = qs.toString()
    if (query) {
      url += `?${query}`
    }
  }

  const options = {
    method,
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...(path !== '/gate/verify' ? getGateHeaders() : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  }

  const res = await fetch(url, options)
  let json
  try {
    json = await res.json()
  } catch {
    json = null
  }

  if ((res.status === 401 || res.status === 403) && path !== '/gate/verify') {
    try {
      sessionStorage.removeItem(PUBLIC_ACCESS_KEY)
      window.dispatchEvent(
        new CustomEvent('cat-gate-unauthorized', {
          detail: { status: res.status, message: json?.message },
        })
      )
    } catch {
      // ignore
    }
  }

  if (!res.ok || (json && json.status === 'error')) {
    throw new ApiError(json?.message || `Permintaan gagal (${res.status})`, {
      status: res.status,
      details: json,
    })
  }

  return json
}

export const catTimMappingApi = {
  verifyGate(nip, pin) {
    return request('/gate/verify', { method: 'POST', body: { nip, pin } })
  },
  getBootstrap(seleksiId) {
    return request('/bootstrap', {
      params: seleksiId ? { seleksi_id: seleksiId } : undefined,
    })
  },
  heartbeatPresence(payload) {
    return request('/presence/heartbeat', { method: 'POST', body: payload })
  },
  leavePresenceKeepalive() {
    try {
      const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...getGateHeaders(),
      }
      if (!headers.Authorization && !headers['X-Cat-Gate-Token']) return
      fetch(`${BASE_PATH}/presence/leave`, {
        method: 'POST',
        headers,
        body: '{}',
        keepalive: true,
      }).catch(() => {})
    } catch {
      // ignore unload errors
    }
  },
  getActivePresence() {
    return request('/presence/active')
  },
  createTilok(payload) {
    return request('/tilok', { method: 'POST', body: payload })
  },
  updateTilok(payload) {
    return request('/tilok/update', { method: 'POST', body: payload })
  },
  deleteTilok(id) {
    return request('/tilok/delete', { method: 'POST', body: { id } })
  },
  updateTilokStatus(id, status_pelaksanaan) {
    return request('/tilok/status', {
      method: 'POST',
      body: { id, status_pelaksanaan },
    })
  },
  createTeam(payload) {
    return request('/team', { method: 'POST', body: payload })
  },
  updateTeam(payload) {
    return request('/team/update', { method: 'POST', body: payload })
  },
  deleteTeam(id) {
    return request('/team/delete', { method: 'POST', body: { id } })
  },
  saveUdinSlot(payload) {
    return request('/udin-slot', { method: 'POST', body: payload })
  },
  assignPegawai(payload) {
    return request('/assignment', { method: 'POST', body: payload })
  },
  moveAssignment(payload) {
    return request('/assignment/move', { method: 'POST', body: payload })
  },
  updateAssignmentDates(payload) {
    return request('/assignment/dates', { method: 'POST', body: payload })
  },
  deleteAssignment(id) {
    return request('/assignment/delete', { method: 'POST', body: { id } })
  },
  mutateAssignment(payload) {
    return request('/assignment/mutate', { method: 'POST', body: payload })
  },
  getMutationLogs(params) {
    return request('/mutation-logs', { params })
  },
  updatePegawai(payload) {
    return request('/pegawai/update', { method: 'POST', body: payload })
  },
  syncPengelola(seleksi_id) {
    return request('/sync-pengelola', { method: 'POST', body: { seleksi_id } })
  },
  getRekapitulasi(params) {
    return request('/rekapitulasi', { params })
  },
  getRekapitulasiTilok(tilokId, params) {
    return request(`/rekapitulasi/tilok/${tilokId}`, { params })
  },
}
