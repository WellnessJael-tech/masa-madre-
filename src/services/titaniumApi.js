// src/services/titaniumApi.js
// En producción (Amplify) define VITE_API_URL con la URL pública del backend, sin "/api" final.
const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

async function requestText(path, token) {
  const res = await fetch(`${API_BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const text = await res.text();
  if (!res.ok) { let m = 'No se pudo completar la solicitud.'; try { m = JSON.parse(text).error || m; } catch { /* html */ } throw new Error(m); }
  return text;
}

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

  // ── Cotizaciones (EWB /cotizar) y facturación del portal ────────────────
  createQuote: (token, data) => request('/quotes', { method: 'POST', body: data, token }),
  portalQuotes: (token) => request('/portal/quotes', { token }),
  portalBilling: (token) => request('/portal/billing', { token }),
  portalBillingQuote: (token, months) => request(`/portal/billing/quote?months=${months}`, { token }),
  portalPayCard: (token, months) => request('/portal/pay/card', { method: 'POST', body: { months }, token }),
  portalPayTransfer: (token, data) => request('/portal/pay/transfer', { method: 'POST', body: data, token }),
  portalReceiptHtml: (token, id) => requestText(`/portal/payments/${id}/receipt`, token),

  // ── CRM de cotizaciones (Titanium) ──────────────────────────────────────
  quotesList: (token) => request('/quotes', { token }),
  quoteDetail: (token, id) => request(`/quotes/${id}`, { token }),
  quoteSetStatus: (token, id, status) => request(`/quotes/${id}/status`, { method: 'PATCH', body: { status }, token }),
  quoteSaveProposals: (token, id, proposals) => request(`/quotes/${id}/proposals`, { method: 'PUT', body: { proposals }, token }),
  quoteProposalHtml: (token, id) => requestText(`/quotes/${id}/proposal.html`, token),
  quoteDriveSync: (token, id) => request(`/quotes/${id}/drive-sync`, { method: 'POST', token }),
  quoteAssignPlan: (token, id, data) => request(`/quotes/${id}/assign-plan`, { method: 'POST', body: data, token }),

  // ── Storefront EWB + Campaña + Cuentas Bancarias (Teseo) ────────────────
  publicStorefrontPlans: () => request('/storefront/plans'),
  publicStorefrontCampaign: () => request('/storefront/campaign'),
  adminStorefrontPlans: (token) => request('/admin/storefront/plans', { token }),
  createStorefrontPlan: (token, data) => request('/admin/storefront/plans', { method: 'POST', body: data, token }),
  updateStorefrontPlan: (token, id, data) => request(`/admin/storefront/plans/${id}`, { method: 'PUT', body: data, token }),
  deleteStorefrontPlan: (token, id) => request(`/admin/storefront/plans/${id}`, { method: 'DELETE', token }),
  adminStorefrontCampaign: (token) => request('/admin/storefront/campaign', { token }),
  saveStorefrontCampaign: (token, data) => request('/admin/storefront/campaign', { method: 'PUT', body: data, token }),
  adminBanks: (token) => request('/admin/banks', { token }),
  createBank: (token, data) => request('/admin/banks', { method: 'POST', body: data, token }),
  updateBank: (token, id, data) => request(`/admin/banks/${id}`, { method: 'PUT', body: data, token }),
  deleteBank: (token, id) => request(`/admin/banks/${id}`, { method: 'DELETE', token }),
  updateClientBillingPolicy: (token, id, data) => request(`/admin/clients/${id}/billing-policy`, { method: 'PATCH', body: data, token }),
  bankTransactions: (token, bankId) => request(`/admin/banks/${bankId}/transactions`, { token }),
  createBankTransaction: (token, bankId, data) => request(`/admin/banks/${bankId}/transactions`, { method: 'POST', body: data, token }),
  deleteBankTransaction: (token, bankId, txId) => request(`/admin/banks/${bankId}/transactions/${txId}`, { method: 'DELETE', token }),
  transferBetweenBanks: (token, data) => request('/admin/banks/transfer', { method: 'POST', body: data, token }),
  verifyPaymentLookup: (token, q = '') => request(`/admin/payments/verify?q=${encodeURIComponent(q)}`, { token }),
};
