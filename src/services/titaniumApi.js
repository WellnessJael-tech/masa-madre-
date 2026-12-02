// src/services/titaniumApi.js
const API_BASE = 'http://localhost:4000/api';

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
  }
};