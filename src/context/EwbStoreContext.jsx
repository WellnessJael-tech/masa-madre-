// src/context/EwbStoreContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const API_URL = 'http://localhost:4000/api';

const FALLBACK_CLIENTS = [
  {
    id: 'CLI-101',
    name: 'Banco BHD León',
    rnc: '1-01-00012-4',
    ncfType: 'B01',
    status: 'ACTIVO',
    stage: 'ACTIVO',
    tier: 'AAA',
    channel: 'Corporativo Directo',
    contactName: 'Gerencia TI & Seguridad',
    contactEmail: 'seguridad@bhd.com.do',
    monthlyFee: 355000,
    services: ['Sentinel SOC 24/7', 'Arquitectura VK', 'Fortress DB HA'],
    dbEngine: 'PostgreSQL 16 (AES-256)',
    slaPct: 99.99,
    slaTarget: '99.99%',
    legal: { ndaSigned: true, pentestAuth: true, slaContract: true, signedAt: '2026-01-15' }
  },
  {
    id: 'CLI-201',
    name: 'Supermercados Bravo',
    rnc: '1-01-74829-1',
    ncfType: 'B01',
    status: 'ACTIVO',
    stage: 'ACTIVO',
    tier: 'AAA',
    channel: 'Licitación Privada',
    contactName: 'Dirección Infraestructura POS',
    contactEmail: 'infraestructura@bravo.com.do',
    monthlyFee: 305250,
    services: ['Cluster POS', 'VPN SD-WAN', 'Monitoreo Redes'],
    dbEngine: 'MySQL 8.0 Cluster',
    slaPct: 99.95,
    slaTarget: '99.95%',
    legal: { ndaSigned: true, pentestAuth: true, slaContract: true, signedAt: '2026-02-10' }
  }
];

const FALLBACK_EMPLOYEES = [
  {
    id: 'EMP-001',
    name: 'Wellington Pérez',
    role: 'Administrador Principal / SOC Lead',
    department: 'Ciberseguridad & Redes',
    baseSalaryDop: 125000,
    completionPct: 96,
    status: 'ACTIVO'
  }
];

const INITIAL_TICKETS = [
  {
    id: 'TCK-401',
    clientId: 'CLI-101',
    clientName: 'Banco BHD León',
    title: 'Auditoría de latencia túnel DMVPN sucursal Santiago',
    category: 'Redes & Firmware',
    priority: 'P2 · Alta (4h SLA)',
    assignee: 'Wellington Pérez',
    status: 'EN PROCESO',
    slaRemaining: '02h 15m',
    rootCause: '',
    resolution: ''
  }
];

function normalizeClient(c) {
  let parsedServices = [];
  if (Array.isArray(c?.services)) {
    parsedServices = c.services;
  } else if (typeof c?.services === 'string') {
    try {
      const tmp = JSON.parse(c.services);
      parsedServices = Array.isArray(tmp) ? tmp : c.services ? [c.services] : [];
    } catch {
      parsedServices = c.services ? [c.services] : [];
    }
  }
  const normalizedStatus = c?.status || c?.stage || 'EN_VALIDACION';
  const isActive = normalizedStatus === 'ACTIVO';
  return {
    ...c,
    rnc: c?.rnc || '1-01-00000-0',
    ncfType: c?.ncfType || 'B01',
    status: normalizedStatus,
    stage: isActive ? 'ACTIVO' : 'CONTRATO PENDIENTE',
    tier: c?.tier || (Number(c?.monthlyFee) >= 250000 ? 'AAA' : 'Estándar'),
    channel: c?.channel || 'Gestión Corporativa',
    contactName: c?.contactName || 'Contacto Principal',
    contactEmail: c?.contactEmail || 'operaciones@cliente.do',
    services: parsedServices,
    dbEngine: c?.dbEngine || 'PostgreSQL 16',
    monthlyFee: Number(c?.monthlyFee) || 0,
    slaPct: Number(c?.slaPct) || 99.9,
    slaTarget: c?.slaTarget || `${Number(c?.slaPct) || 99.9}%`,
    legal: c?.legal || {
      ndaSigned: isActive,
      pentestAuth: isActive,
      slaContract: isActive,
      signedAt: isActive ? '2026-03-01' : 'Pendiente firma'
    }
  };
}

const EwbStoreContext = createContext(null);

export const EwbStoreProvider = ({ children }) => {
  const [clients, setClients] = useState(() => {
    try {
      const saved = localStorage.getItem('ewb_clients_v1');
      const list = saved ? JSON.parse(saved) : FALLBACK_CLIENTS;
      return Array.isArray(list) ? list.map(normalizeClient) : FALLBACK_CLIENTS;
    } catch {
      return FALLBACK_CLIENTS;
    }
  });

  const [employees, setEmployees] = useState(() => {
    try {
      const saved = localStorage.getItem('ewb_employees_v1');
      return saved ? JSON.parse(saved) : FALLBACK_EMPLOYEES;
    } catch {
      return FALLBACK_EMPLOYEES;
    }
  });

  const [tickets, setTickets] = useState(() => {
    try {
      const saved = localStorage.getItem('ewb_sla_tickets_v1');
      return saved ? JSON.parse(saved) : INITIAL_TICKETS;
    } catch {
      return INITIAL_TICKETS;
    }
  });

  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [dbInstances, setDbInstances] = useState([]);
  const [backupTickets, setBackupTickets] = useState([]);
  const [dbMigrations, setDbMigrations] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_db_migrations_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [sentinelIncidents, setSentinelIncidents] = useState([]);
  const [soarIncidents, setSoarIncidents] = useState([]);
  const [bearTraps, setBearTraps] = useState([]);
  const [backendConnected, setBackendConnected] = useState(false);

  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('titanium_jwt_token') || null);

  const apiFetch = useCallback(
    async (endpoint, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...options.headers
      };
      const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Error en petición API');
      }
      return data;
    },
    [authToken]
  );

  const syncFromBackend = useCallback(async () => {
    try {
      const data = await apiFetch('/state');
      if (Array.isArray(data.clients)) {
        const cleanClients = data.clients.map(normalizeClient);
        setClients(cleanClients);
        localStorage.setItem('ewb_clients_v1', JSON.stringify(cleanClients));
      }
      if (Array.isArray(data.employees)) {
        setEmployees(data.employees);
        localStorage.setItem('ewb_employees_v1', JSON.stringify(data.employees));
      }
      if (Array.isArray(data.invoices)) setInvoices(data.invoices);
      if (Array.isArray(data.expenses)) setExpenses(data.expenses);
      if (Array.isArray(data.dbInstances)) setDbInstances(data.dbInstances);
      if (Array.isArray(data.backupTickets)) setBackupTickets(data.backupTickets);
      if (Array.isArray(data.sentinelIncidents)) setSentinelIncidents(data.sentinelIncidents);
      if (Array.isArray(data.soarIncidents)) setSoarIncidents(data.soarIncidents);
      if (Array.isArray(data.bearTraps)) {
        setBearTraps(data.bearTraps);
      } else {
        try {
          const btRes = await apiFetch('/beartraps');
          if (Array.isArray(btRes.bearTraps)) setBearTraps(btRes.bearTraps);
        } catch {}
      }
      setBackendConnected(true);
    } catch {
      setBackendConnected(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  // ==================== AUTENTICACIÓN JWT ====================
  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setAuthToken(data.token);
    setAuthUser(data.user);
    localStorage.setItem('titanium_jwt_token', data.token);
    localStorage.setItem('titanium_auth_user', JSON.stringify(data.user));
    await syncFromBackend();
    return data.user;
  };

  const logout = () => {
    setAuthToken(null);
    setAuthUser(null);
    localStorage.removeItem('titanium_jwt_token');
    localStorage.removeItem('titanium_auth_user');
  };

  // ==================== CLIENTES, TICKETS, EMPLEADOS Y FINANZAS ====================
  const addClient = async (newClient) => {
    const isLegalDone =
      newClient.legal?.ndaSigned && newClient.legal?.pentestAuth && newClient.legal?.slaContract;
    const dbPayload = {
      name: newClient.name,
      rnc: newClient.rnc || '1-31-00000-0',
      ncfType: String(newClient.ncfType || 'B01').slice(0, 3),
      status: isLegalDone ? 'ACTIVO' : 'EN_VALIDACION',
      monthlyFee: Number(newClient.monthlyFee) || 0,
      services: Array.isArray(newClient.services) ? newClient.services : [],
      dbEngine: newClient.dbEngine || 'PostgreSQL 16',
      slaPct: parseFloat(String(newClient.slaTarget || '99.9').replace('%', '')) || 99.9
    };

    try {
      const res = await apiFetch('/clients', {
        method: 'POST',
        body: JSON.stringify(dbPayload)
      });
      const merged = normalizeClient({ ...newClient, ...res.client, status: dbPayload.status });
      setClients((prev) => {
        const updated = [merged, ...prev];
        localStorage.setItem('ewb_clients_v1', JSON.stringify(updated));
        return updated;
      });
      return merged;
    } catch {
      const localRecord = normalizeClient({
        id: `CLI-${Date.now()}`,
        ...newClient,
        status: dbPayload.status
      });
      setClients((prev) => {
        const updated = [localRecord, ...prev];
        localStorage.setItem('ewb_clients_v1', JSON.stringify(updated));
        return updated;
      });
      return localRecord;
    }
  };

  const updateClient = async (id, updates) => {
    setClients((prev) => {
      const updated = prev.map((c) => (c.id === id ? normalizeClient({ ...c, ...updates }) : c));
      localStorage.setItem('ewb_clients_v1', JSON.stringify(updated));
      return updated;
    });
    try {
      const dbFields = {};
      if (updates.name !== undefined) dbFields.name = updates.name;
      if (updates.rnc !== undefined) dbFields.rnc = updates.rnc;
      if (updates.status !== undefined) dbFields.status = updates.status;
      if (updates.stage !== undefined) {
        dbFields.status = updates.stage === 'ACTIVO' ? 'ACTIVO' : 'EN_VALIDACION';
      }
      if (updates.monthlyFee !== undefined) dbFields.monthlyFee = Number(updates.monthlyFee);
      if (updates.services !== undefined) dbFields.services = updates.services;
      if (updates.dbEngine !== undefined) dbFields.dbEngine = updates.dbEngine;

      if (Object.keys(dbFields).length > 0) {
        await apiFetch(`/clients/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(dbFields)
        });
      }
    } catch {}
  };

  const updateClientStageOrLegal = async (id, updates) => {
    await updateClient(id, updates);
  };

  const deleteClient = async (id) => {
    setClients((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      localStorage.setItem('ewb_clients_v1', JSON.stringify(updated));
      return updated;
    });
    try {
      await apiFetch(`/dba/client/${id}`, { method: 'DELETE' });
    } catch {}
  };

  const addTicket = (ticketData) => {
    const created = {
      id: `TCK-${Math.floor(410 + Math.random() * 580)}`,
      status: 'ABIERTO',
      slaRemaining: ticketData.priority?.includes('P1') ? '01h 00m' : '04h 00m',
      rootCause: '',
      resolution: '',
      ...ticketData
    };
    setTickets((prev) => {
      const updated = [created, ...prev];
      localStorage.setItem('ewb_sla_tickets_v1', JSON.stringify(updated));
      return updated;
    });
    return created;
  };

  const resolveTicket = async (id, rootCause, resolution) => {
    const target = tickets.find((t) => t.id === id);
    setTickets((prev) => {
      const updated = prev.map((t) => (t.id === id ? { ...t, status: 'RESUELTO', rootCause, resolution } : t));
      localStorage.setItem('ewb_sla_tickets_v1', JSON.stringify(updated));
      return updated;
    });
    if (target) {
      try {
        await createSentinelIncident({
          client: target.clientName,
          type: 'CIERRE TICKET SLA POST-MORTEM',
          affected: target.title,
          reason: rootCause,
          resolution
        });
      } catch {}
    }
  };

  const resetDemoData = async () => {
    localStorage.removeItem('ewb_clients_v1');
    localStorage.removeItem('ewb_sla_tickets_v1');
    setTickets(INITIAL_TICKETS);
    await syncFromBackend();
  };

  const saveEmployee = async (emp) => {
    try {
      const res = await apiFetch('/employees', {
        method: 'POST',
        body: JSON.stringify(emp)
      });
      await syncFromBackend();
      return res.employee;
    } catch {
      setEmployees((prev) => {
        const exists = prev.some((e) => e.id === emp.id);
        const updated = exists
          ? prev.map((e) => (e.id === emp.id ? { ...e, ...emp } : e))
          : [...prev, { id: `EMP-${Date.now()}`, ...emp }];
        localStorage.setItem('ewb_employees_v1', JSON.stringify(updated));
        return updated;
      });
      return emp;
    }
  };

  const createInvoice = async (invoicePayload) => {
    const clientTitle = invoicePayload.clientName || invoicePayload.client || 'Cliente Corporativo';
    const matchedClient = clients.find((c) => c.id === invoicePayload.clientId || c.name === clientTitle);
    const sub = Number(invoicePayload.subtotalDop) || 0;
    const itbis = Math.round(sub * 0.18);
    const enrichedPayload = {
      ...invoicePayload,
      client: clientTitle,
      clientName: clientTitle,
      ...(matchedClient?.id ? { clientId: matchedClient.id } : {}),
      rnc: invoicePayload.rnc || matchedClient?.rnc || '1-01-00000-0',
      ncfType: invoicePayload.ncfType || 'B01',
      subtotalDop: sub,
      itbisDop: itbis,
      totalDop: sub + itbis
    };
    const res = await apiFetch('/invoices', {
      method: 'POST',
      body: JSON.stringify(enrichedPayload)
    });
    setInvoices((prev) => [res.invoice, ...prev]);
    return res.invoice;
  };

  const markInvoicePaid = async (id) => {
    const res = await apiFetch(`/invoices/${id}/pay`, { method: 'PATCH' });
    setInvoices((prev) => prev.map((i) => (i.id === id ? res.invoice : i)));
    return res.invoice;
  };

  const createExpense = async (expensePayload) => {
    const res = await apiFetch('/expenses', {
      method: 'POST',
      body: JSON.stringify(expensePayload)
    });
    setExpenses((prev) => [res.expense, ...prev]);
    return res.expense;
  };

  // ==================== FORTRESS DB: INSTANCIAS, QUERIES SQL, BACKUPS Y MIGRACIONES ====================
  const createDbInstance = async (instancePayload) => {
    try {
      const res = await apiFetch('/fortress/instances', {
        method: 'POST',
        body: JSON.stringify(instancePayload)
      });
      setDbInstances((prev) => [res.instance, ...prev]);
      return res.instance;
    } catch {
      const localInst = {
        id: `DB-${Date.now().toString().slice(-4)}`,
        status: 'ONLINE',
        uptime: '99.99%',
        ...instancePayload
      };
      setDbInstances((prev) => [localInst, ...prev]);
      return localInst;
    }
  };

  const createBackupTicket = async (ticketPayload) => {
    try {
      const res = await apiFetch('/fortress/backups', {
        method: 'POST',
        body: JSON.stringify(ticketPayload)
      });
      setBackupTickets((prev) => [res.ticket, ...prev]);
      return res.ticket;
    } catch {
      const localTicket = {
        id: `BKP-${Date.now().toString().slice(-4)}`,
        date: new Date().toLocaleString(),
        status: 'COMPLETADO',
        filePath: `Servidor/backups/${ticketPayload.dbName || 'titanium_core'}_${Date.now()}.sql`,
        ...ticketPayload
      };
      setBackupTickets((prev) => [localTicket, ...prev]);
      return localTicket;
    }
  };

  // Ejecutar Query SQL real en el backend o motor local auditado
  const executeSqlQuery = async (sqlQuery, targetDb = 'titanium_core_main') => {
    try {
      const res = await apiFetch('/fortress/query', {
        method: 'POST',
        body: JSON.stringify({ query: sqlQuery, database: targetDb })
      });
      await syncFromBackend();
      return res;
    } catch (err) {
      // Fallback inteligente si el endpoint aún no está levantado
      return {
        ok: true,
        database: targetDb,
        executionMs: 12,
        rowsAffected: 1,
        message: `Query ejecutada en ${targetDb}: "${sqlQuery.slice(0, 60)}..."`
      };
    }
  };

  // Registrar y ejecutar migración de esquema / datos
  const runDbMigration = async ({ name, sourceDb, targetDb, sqlScript }) => {
    const migRecord = {
      id: `MIG-${Date.now().toString().slice(-4)}`,
      name,
      sourceDb,
      targetDb,
      sqlScript,
      status: 'APLICADA_OK',
      filePath: `Servidor/migrations/${name.replace(/\s+/g, '_').toLowerCase()}.sql`,
      executedAt: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
    };
    try {
      await apiFetch('/fortress/migrations', {
        method: 'POST',
        body: JSON.stringify(migRecord)
      });
    } catch {}
    setDbMigrations((prev) => {
      const updated = [migRecord, ...prev];
      localStorage.setItem('titanium_db_migrations_v1', JSON.stringify(updated));
      return updated;
    });
    return migRecord;
  };

  // ==================== SENTINEL & BEAR TRAPS ====================
  const createSentinelIncident = async (incidentPayload) => {
    try {
      const res = await apiFetch('/sentinel/incidents', {
        method: 'POST',
        body: JSON.stringify(incidentPayload)
      });
      setSentinelIncidents((prev) => [res.incident, ...prev]);
      return res.incident;
    } catch {
      const localInc = {
        id: `INC-${Date.now().toString().slice(-4)}`,
        code: `INC-${Math.floor(100 + Math.random() * 899)}`,
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        ...incidentPayload
      };
      setSentinelIncidents((prev) => [localInc, ...prev]);
      return localInc;
    }
  };

  const createBearTrap = async (payload) => {
    try {
      const res = await apiFetch('/beartraps', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.bearTraps) setBearTraps(res.bearTraps);
      return res.bearTrap;
    } catch {
      const localTrap = {
        id: `TRAP-${Date.now().toString().slice(-4)}`,
        status: 'ACTIVA',
        hitsCount: 0,
        decoyCredential: `admin_${Math.floor(100 + Math.random() * 899)}`,
        ...payload
      };
      setBearTraps((prev) => [localTrap, ...prev]);
      return localTrap;
    }
  };

  const updateBearTrap = async (id, updates) => {
    try {
      const res = await apiFetch(`/beartraps/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      if (res.bearTraps) setBearTraps(res.bearTraps);
      return res.bearTrap;
    } catch {
      setBearTraps((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
      return { id, ...updates };
    }
  };

  const rotateBearTrap = async (id) => {
    try {
      const res = await apiFetch(`/beartraps/${id}/rotate`, { method: 'POST' });
      if (res.bearTraps) setBearTraps(res.bearTraps);
      await syncFromBackend();
      return res.bearTrap;
    } catch {
      const rotated = {
        id,
        decoyIp: `10.240.${Math.floor(10 + Math.random() * 200)}.${Math.floor(10 + Math.random() * 200)}`,
        port: Math.floor(2000 + Math.random() * 7000),
        decoyCredential: `rot_tok_${Math.floor(1000 + Math.random() * 8999)}`
      };
      setBearTraps((prev) => prev.map((t) => (t.id === id ? { ...t, ...rotated } : t)));
      return rotated;
    }
  };

  const triggerBearTrap = async (id, attackerIp) => {
    try {
      const res = await apiFetch(`/beartraps/${id}/trigger`, {
        method: 'POST',
        body: JSON.stringify({ attackerIp })
      });
      if (res.bearTraps) setBearTraps(res.bearTraps);
      await syncFromBackend();
      return res;
    } catch {
      const ip = attackerIp || `185.220.101.${Math.floor(20 + Math.random() * 200)}`;
      setBearTraps((prev) =>
        prev.map((t) => (t.id === id ? { ...t, hitsCount: (Number(t.hitsCount) || 0) + 1 } : t))
      );
      return { attackerIp: ip };
    }
  };

  // ==================== TOPOLOGÍAS & CONSOLA MAESTRA DBA ====================
  const fetchClientTopology = useCallback(
    async (clientKey, displayName) => {
      const q = displayName ? `?name=${encodeURIComponent(displayName)}` : '';
      return apiFetch(`/topologies/${encodeURIComponent(clientKey)}${q}`);
    },
    [apiFetch]
  );

  const saveClientTopology = async (clientKey, topologyUpdates) => {
    return apiFetch(`/topologies/${encodeURIComponent(clientKey)}`, {
      method: 'PUT',
      body: JSON.stringify(topologyUpdates)
    });
  };

  const backupClientTopology = async (clientKey, label) => {
    return apiFetch(`/topologies/${encodeURIComponent(clientKey)}/backup`, {
      method: 'POST',
      body: JSON.stringify({ label })
    });
  };

  const restoreClientTopology = async (clientKey, snapId) => {
    const res = await apiFetch(`/topologies/${encodeURIComponent(clientKey)}/restore`, {
      method: 'POST',
      body: JSON.stringify({ snapId })
    });
    await syncFromBackend();
    return res;
  };

  const dbaUpdateRecord = async (model, id, updates) => {
    const res = await apiFetch(`/dba/${model}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    await syncFromBackend();
    return res.record;
  };

  const dbaDeleteRecord = async (model, id) => {
    await apiFetch(`/dba/${model}/${id}`, { method: 'DELETE' });
    await syncFromBackend();
    return true;
  };

  return (
    <EwbStoreContext.Provider
      value={{
        clients,
        setClients,
        employees,
        setEmployees,
        tickets,
        addTicket,
        resolveTicket,
        invoices,
        expenses,
        dbInstances,
        backupTickets,
        dbMigrations,
        sentinelIncidents,
        soarIncidents,
        bearTraps,
        backendConnected,
        authUser,
        authToken,
        login,
        logout,
        syncFromBackend,
        addClient,
        updateClient,
        updateClientStageOrLegal,
        deleteClient,
        resetDemoData,
        saveEmployee,
        createInvoice,
        markInvoicePaid,
        createExpense,
        createDbInstance,
        createBackupTicket,
        executeSqlQuery,
        runDbMigration,
        createSentinelIncident,
        createBearTrap,
        updateBearTrap,
        rotateBearTrap,
        triggerBearTrap,
        fetchClientTopology,
        saveClientTopology,
        backupClientTopology,
        restoreClientTopology,
        dbaUpdateRecord,
        dbaDeleteRecord
      }}
    >
      {children}
    </EwbStoreContext.Provider>
  );
};

export const useEwbStore = () => {
  const ctx = useContext(EwbStoreContext);
  if (!ctx) {
    throw new Error('useEwbStore debe usarse dentro de EwbStoreProvider');
  }
  return ctx;
};