// src/services/titaniumApi.js
// En producción (Amplify) define VITE_API_URL con la URL pública del backend, sin "/api" final.
const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

async function request(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data;
}

export const titaniumApi = {
  async getSystemState() {
    const res = await fetch(`${API_BASE}/state`);
    if (!res.ok) throw new Error('Error conectando con Titanium Backend');
    return res.json();
  },

  async saveEmployee(employeeData) {
    const res = await fetch(`${API_BASE}/employees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(employeeData)
    });
    const data = await res.json();
    if (!res.ok) throw data;
    return data;
  },

  async createInvoice(invoiceData) {
    const res = await fetch(`${API_BASE}/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(invoiceData)
    });
    const data = await res.json();
    if (!res.ok) throw data;
    return data;
  },

  async resolveSoarIncident(incidentId, actionChosen, operatorNote) {
    const res = await fetch(`${API_BASE}/soar/${incidentId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionChosen, operatorNote })
    });
    return res.json();
  },

  async verifyDevice(host) {
    const res = await fetch(`${API_BASE}/devices/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host })
    });
    return res.json();
  },

  // ── Sitio público EWB + Portal del Cliente ──────────────────────────────
  submitLead: (lead) => request('/leads/audit', { method: 'POST', body: lead }),
  portalRegister: (data) => request('/auth/register', { method: 'POST', body: data }),
  portalLogin: (data) => request('/auth/login', { method: 'POST', body: data }),
  portalGoogle: (credential) => request('/portal/google', { method: 'POST', body: { credential } }),
  portalMe: (token) => request('/portal/me', { token }),
  portalTransfer: (token, data) => request('/portal/transfers', { method: 'POST', body: data, token }),
  portalUpgrade: (token, data) => request('/portal/upgrades', { method: 'POST', body: data, token }),
  portalSendMessage: (token, data) => request('/messages', { method: 'POST', body: data, token }),
  staffPortalInbox: (token) => request('/messages', { token }),

  // ── Administración (vista única) ────────────────────────────────────────
  adminSummary: (token) => request('/admin/summary', { token }),
  adminClients: (token) => request('/clients', { token }),
  createClientQuick: (token, data) => request('/clients', { method: 'POST', body: data, token }),
  confirmPayment: (token, data) => request('/payments/confirm', { method: 'POST', body: data, token }),
  replyMessage: (token, data) => request('/messages', { method: 'POST', body: data, token }),
  markMessageHandled: (token, id) => request(`/messages/${id}/handled`, { method: 'PATCH', token }),
  runTeseoCycle: (token) => request('/teseo/run', { method: 'POST', token }),
  verifyLedger: (token) => request('/ledger/verify', { token }),
  backupLogs: (token) => request('/fortress/backup-logs', { token }),
};
