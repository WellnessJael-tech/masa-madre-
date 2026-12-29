// Servidor/index.js
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { exec, spawn } from 'child_process';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import mysql from 'mysql2/promise';
import { MongoClient } from 'mongodb';
import { PrismaClient } from '@prisma/client';
import { addMonths, monthOf } from '../src/utils/teseoEngine.js';
import { registerPortalRoutes } from './portalRoutes.js';
import { registerQuoteRoutes } from './quotesRoutes.js';
import { registerBillingRoutes } from './billingRoutes.js';
import { registerPayPalRoutes, ensurePaymentMethods } from './paypalRoutes.js';
import { registerCloudRoutes } from './cloudRoutes.js';
import { registerStorefrontRoutes, ensureStorefrontSeed } from './storefrontRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Secretos en .env.local (ignorado por git); .env solo trae selectores públicos.
dotenv.config({ path: [path.join(__dirname, '..', '.env.local'), path.join(__dirname, '..', '.env')] });
const prisma = new PrismaClient();
const app = express();

const PORT = process.env.PORT || 4000;
// JWT_SECRET debe venir del entorno: un valor distinto en cada reinicio invalidaría todas las sesiones.
const JWT_SECRET = process.env.JWT_SECRET || 'titanium_core_sentinel_jwt_secret_2026';
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET es obligatorio en producción.');
  console.warn('[auth] JWT_SECRET no definido: usando valor de desarrollo. NO usar en producción.');
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
// Clasifica el fallo de jwt.verify → código estable para el frontend.
const jwtFailure = (err) => (err?.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID');

app.use(cors());
// rawBody solo para el webhook de pagos: la firma se verifica sobre los bytes exactos.
app.use(express.json({ limit: '25mb', verify: (req, res, buf) => { if (req.originalUrl.startsWith('/api/webhooks/stripe')) req.rawBody = buf; } }));

// DIRECTORIOS DE PERSISTENCIA FORENSE, BEAR TRAPS, TOPOLOGÍAS, BACKUPS Y MIGRACIONES
const DATA_DIR = path.join(__dirname, 'data');
const SOAR_FILE = path.join(DATA_DIR, 'soar_forensics.json');
const BEARTRAPS_FILE = path.join(DATA_DIR, 'beartraps.json');
const TOPOLOGIES_DIR = path.join(DATA_DIR, 'topologies');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const MIGRATIONS_DIR = path.join(DATA_DIR, 'migrations');
const QUERY_HISTORY_FILE = path.join(DATA_DIR, 'query_history.json');

[DATA_DIR, TOPOLOGIES_DIR, BACKUPS_DIR, MIGRATIONS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function sanitizeClientSlug(clientKey) {
  return (
    String(clientKey || 'default')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/(^_|_$)/g, '') || 'default'
  );
}

function readQueryHistory() {
  if (!fs.existsSync(QUERY_HISTORY_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(QUERY_HISTORY_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function appendQueryHistory(entry) {
  const list = readQueryHistory();
  list.unshift(entry);
  const trimmed = list.slice(0, 60);
  fs.writeFileSync(QUERY_HISTORY_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
  return trimmed;
}

function readSoarLog() {
  if (!fs.existsSync(SOAR_FILE)) {
    const initial = [
      {
        id: 'INC-9001',
        timestamp: new Date().toISOString(),
        source: 'Nodo-WISP-Norte (192.168.10.44)',
        vector: 'Ejecución de comando no auditado en interfaz SSH',
        lawReference: 'Ley 53-07 · NIST SP 800-61',
        status: 'AISLADO EN RED',
        automatedActions: [
          'Puerto aislado en VLAN de cuarentena',
          'Sesión SSH revocada y hash forense capturado'
        ],
        pendingOptions: [
          'DEPURAR_Y_RECERTIFICAR',
          'CONFIRMAR_MANTENIMIENTO_2FA',
          'BLOQUEAR_MAC_PERMANENTE'
        ],
        resolution: null
      }
    ];
    fs.writeFileSync(SOAR_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(SOAR_FILE, 'utf-8'));
}

function writeSoarLog(list) {
  fs.writeFileSync(SOAR_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

// ==================== MOTOR DE BEAR TRAPS (HONEYPOTS ACTIVOS) ====================
function readBearTraps() {
  if (!fs.existsSync(BEARTRAPS_FILE)) {
    const initial = [
      {
        id: 'BT-01',
        name: 'Señuelo SSH Core-BHD',
        client: 'Banco BHD León',
        decoyIp: '10.240.12.99',
        port: 2222,
        protocol: 'SSH / OpenSSH 8.9 Decoy',
        decoyCredential: 'bt_ssh_9f8a2c41e7b0',
        status: 'ACTIVA',
        hitsCount: 14,
        lastRotatedAt: new Date().toISOString(),
        autoRotateHours: 12
      },
      {
        id: 'BT-02',
        name: 'Canary API Pagos POS',
        client: 'Supermercados Bravo',
        decoyIp: '172.18.40.250',
        port: 8443,
        protocol: 'HTTPS / Fake Admin Endpoint',
        decoyCredential: 'bt_tok_44d190a8c3f2',
        status: 'ACTIVA',
        hitsCount: 6,
        lastRotatedAt: new Date().toISOString(),
        autoRotateHours: 6
      },
      {
        id: 'BT-03',
        name: 'Honeypot PostgreSQL Shadow',
        client: 'Clínica Abreu',
        decoyIp: '10.50.8.201',
        port: 5433,
        protocol: 'PostgreSQL Wire Decoy',
        decoyCredential: 'bt_pg_71e009bc21d4',
        status: 'ACTIVA',
        hitsCount: 2,
        lastRotatedAt: new Date().toISOString(),
        autoRotateHours: 24
      }
    ];
    fs.writeFileSync(BEARTRAPS_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(BEARTRAPS_FILE, 'utf-8'));
}

function writeBearTraps(list) {
  fs.writeFileSync(BEARTRAPS_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

// ==================== MOTOR DE TOPOLOGÍAS & GOLDEN CONFIG SNAPSHOTS EN DISCO ====================
function getClientTopologyPaths(clientKey) {
  const slug = sanitizeClientSlug(clientKey);
  const clientDir = path.join(TOPOLOGIES_DIR, slug);
  if (!fs.existsSync(clientDir)) fs.mkdirSync(clientDir, { recursive: true });
  return {
    slug,
    clientDir,
    currentFile: path.join(clientDir, 'current_topology.json'),
    snapshotsDir: path.join(clientDir, 'snapshots')
  };
}

function readOrInitTopology(clientKey, displayName) {
  const { currentFile, snapshotsDir } = getClientTopologyPaths(clientKey);
  if (!fs.existsSync(snapshotsDir)) fs.mkdirSync(snapshotsDir, { recursive: true });
  if (!fs.existsSync(currentFile)) {
    const defaultTopology = {
      clientKey: sanitizeClientSlug(clientKey),
      clientName: displayName || clientKey,
      architecturePlan: 'Arquitectura Redundante Dual-Core SD-WAN + Zero-Trust VLAN Segmentation',
      stabilityStatus: 'ESTABLE',
      slaTarget: 99.99,
      updatedAt: new Date().toISOString(),
      nodes: [
        { id: 'GW-CORE-01', label: 'Firewall Perimeter FortiGate HA', ip: '10.10.0.1', vlan: 'VLAN-10-WAN', status: 'ONLINE', latencyMs: 4 },
        { id: 'SW-DIST-01', label: 'Core Switch L3 Fiber', ip: '10.10.1.1', vlan: 'VLAN-20-CORE', status: 'ONLINE', latencyMs: 1 },
        { id: 'DB-PRIV-01', label: 'Cluster Fortress DB Cifrado', ip: '10.10.50.10', vlan: 'VLAN-50-DATA', status: 'ONLINE', latencyMs: 2 },
        { id: 'SOC-TRAP-01', label: 'Sensor BearTrap Honeypot', ip: '10.10.99.250', vlan: 'VLAN-99-TRAP', status: 'ARMED', latencyMs: 1 }
      ],
      firewallRules: [
        { id: 'FW-101', action: 'ALLOW', src: 'VLAN-20-CORE', dst: 'VLAN-50-DATA:5432', protocol: 'TLS 1.3' },
        { id: 'FW-102', action: 'DENY ALL', src: 'ANY', dst: 'VLAN-50-DATA', protocol: 'ANY' },
        { id: 'FW-103', action: 'REDIRECT TRAP', src: 'UNTRUSTED', dst: 'VLAN-99-TRAP', protocol: 'SSH/HTTPS' }
      ]
    };
    fs.writeFileSync(currentFile, JSON.stringify(defaultTopology, null, 2), 'utf-8');
    createTopologySnapshot(clientKey, defaultTopology, 'Golden Config Base Certificado (Inicial)', 'SYSTEM INIT');
    return defaultTopology;
  }
  return JSON.parse(fs.readFileSync(currentFile, 'utf-8'));
}

function createTopologySnapshot(clientKey, topologyObj, label, authorEmail) {
  const { snapshotsDir } = getClientTopologyPaths(clientKey);
  if (!fs.existsSync(snapshotsDir)) fs.mkdirSync(snapshotsDir, { recursive: true });
  const timestamp = new Date().toISOString();
  const snapId = `SNAP-${Date.now()}`;
  const contentStr = JSON.stringify(topologyObj);
  const sha256 = crypto.createHash('sha256').update(contentStr).digest('hex');
  const snapshotRecord = {
    snapId,
    label: label || `Backup Configuración ${timestamp.slice(0, 16)}`,
    createdAt: timestamp,
    createdBy: authorEmail || 'DBA SYSTEM',
    sha256,
    nodeCount: Array.isArray(topologyObj.nodes) ? topologyObj.nodes.length : 0,
    topology: topologyObj
  };
  fs.writeFileSync(path.join(snapshotsDir, `${snapId}.json`), JSON.stringify(snapshotRecord, null, 2), 'utf-8');
  return snapshotRecord;
}

function listTopologySnapshots(clientKey) {
  const { snapshotsDir } = getClientTopologyPaths(clientKey);
  if (!fs.existsSync(snapshotsDir)) return [];
  return fs
    .readdirSync(snapshotsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(snapshotsDir, f), 'utf-8'));
        return {
          snapId: parsed.snapId,
          label: parsed.label,
          createdAt: parsed.createdAt,
          createdBy: parsed.createdBy,
          sha256: parsed.sha256,
          nodeCount: parsed.nodeCount
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// Clientes de demostración históricos: se eliminan de Prisma (fuente de verdad) en cada arranque.
const FAKE_CLIENT_NAMES = ['clínica abreu', 'clinica abreu', 'banco bhd león', 'banco bhd leon', 'supermercados bravo', 'sirena'];
const FAKE_SLUGS = ['clinica-abreu', 'clinica_abreu', 'banco-bhd-leon', 'banco-bhd-le-n', 'banco_bhd_leon', 'supermercados-bravo', 'supermercados_bravo', 'sirena'];
async function purgeFakeClients() {
  const isFake = (n) => FAKE_CLIENT_NAMES.includes(String(n || '').toLowerCase());
  const clients = (await prisma.client.findMany()).filter((c) => isFake(c.name) || c.name === 'LeadTest SRL');
  const names = clients.map((c) => c.name);
  if (clients.length === 0 && (await prisma.dbInstance.count({ where: { client: { in: ['Banco BHD León', 'Supermercados Bravo', 'Clínica Abreu'] } } })) === 0) return;
  const ids = clients.map((c) => c.id);
  await prisma.$transaction([
    prisma.serviceSubscription.deleteMany({ where: { clientId: { in: ids } } }),
    prisma.supportMessage.deleteMany({ where: { clientId: { in: ids } } }),
    prisma.backupLog.deleteMany({ where: { clientId: { in: ids } } }),
    prisma.client.deleteMany({ where: { id: { in: ids } } }),
    prisma.dbInstance.deleteMany({ where: { OR: [{ client: { in: names } }, { client: { in: ['Banco BHD León', 'Supermercados Bravo', 'Clínica Abreu'] } }] } }),
    prisma.backupTicket.deleteMany({ where: { client: { in: names } } }),
    prisma.invoice.deleteMany({ where: { clientName: { in: names } } }),
    prisma.sentinelIncident.deleteMany({ where: { client: { in: names } } })
  ]);
  for (const slug of FAKE_SLUGS) fs.rmSync(path.join(TOPOLOGIES_DIR, slug), { recursive: true, force: true });
  console.log('[purga] Clientes de demostración eliminados:', names.join(', '));
}

// ==================== SEED INICIAL DE BASE DE DATOS REAL (SQLITE + PRISMA) ====================
async function seedDatabaseIfEmpty() {
  // Admin permanente desde variables de entorno (sin contraseñas en git). Upsert: no toca otros datos.
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = String(process.env.ADMIN_PASSWORD || '');
  if (adminEmail && adminPassword) {
    const password = await bcrypt.hash(adminPassword, 10);
    const name = String(process.env.ADMIN_NAME || '').trim() || 'Administrador';
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: { password, role: 'ADMIN', name },
      create: { email: adminEmail, name, password, role: 'ADMIN' }
    });
    console.log('[admin] Cuenta administradora sincronizada:', adminEmail);
  } else if ((await prisma.user.count()) === 0) {
    console.warn('[admin] No hay usuarios. Define ADMIN_EMAIL y ADMIN_PASSWORD para crear el administrador.');
  }

  await purgeFakeClients();

  // Tablas SQLite de demostración (solo con ENABLE_DEMO_TABLES=1; no existen en PostgreSQL).
  if (process.env.ENABLE_DEMO_TABLES === '1') {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS bhd_transacciones_pg (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referencia_tx TEXT NOT NULL,
      cuenta_origen TEXT NOT NULL,
      monto_dop REAL NOT NULL,
      estado TEXT DEFAULT 'APROBADA',
      fecha TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS bravo_inventario_mysql (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL,
      sucursal TEXT NOT NULL,
      stock_unidades INTEGER NOT NULL,
      precio_dop REAL NOT NULL
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS abreu_expedientes_mongo (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      paciente_hash TEXT NOT NULL,
      departamento TEXT NOT NULL,
      diagnostico_cifrado TEXT NOT NULL,
      fecha_ingreso TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  }
  const empCount = await prisma.employee.count();
  if (empCount === 0) {
    await prisma.employee.createMany({
      data: [
        {
          name: 'Wellington Pérez',
          role: 'Administrador Principal / SOC Lead',
          department: 'Ciberseguridad & Redes',
          baseSalaryDop: 125000,
          completionPct: 96,
          status: 'ACTIVO'
        },
        {
          name: 'Carlos Méndez',
          role: 'Arquitecto Cloud & DBA Senior',
          department: 'Infraestructura & Datos',
          baseSalaryDop: 110000,
          completionPct: 91,
          status: 'ACTIVO'
        },
        {
          name: 'María Rodríguez',
          role: 'Ingeniera DevSecOps & Redes',
          department: 'Operaciones SOC',
          baseSalaryDop: 95000,
          completionPct: 84,
          status: 'ACTIVO'
        }
      ]
    });
  }

  readBearTraps();
}

// ==================== MIDDLEWARE DE SEGURIDAD OWASP TOP 10 ====================
const owaspShieldMiddleware = (req, res, next) => {
  if (/^\/api\/(fortress|webhooks|backups)/.test(req.originalUrl)) {
    return next();
  }

  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
    const rawString = JSON.stringify(req.body);
    // Sin '&&' / '||' / 'powershell': aparecen en textos legítimos (condiciones de planes, URLs con parámetros) y no son vectores contra Prisma.
    const threatRegex = /(<script|<\/script|javascript:|onerror=|onload=|DROP\s+TABLE|UNION\s+SELECT|\/bin\/sh)/i;
    if (threatRegex.test(rawString)) {
      const soarList = readSoarLog();
      const forensicHash = crypto.createHash('sha256').update(rawString + Date.now()).digest('hex');
      const incident = {
        id: `INC-${Math.floor(1000 + Math.random() * 9000)}`,
        timestamp: new Date().toISOString(),
        source: req.ip || 'Cliente Web Interno',
        vector: `Payload malicioso bloqueado en ${req.originalUrl}`,
        lawReference: 'OWASP Top 10 · Ley 53-07 Art. 6',
        status: 'ESPERANDO_CONFIRMACION',
        forensicHash,
        automatedActions: [
          'Petición HTTP 403 bloqueada antes de escribir en DB',
          'Evidencia cifrada con SHA-256'
        ],
        pendingOptions: ['DEPURAR_SESION_USUARIO', 'CONFIRMAR_FALSO_POSITIVO', 'SUSPENDER_CREDENCIAL'],
        resolution: null
      };
      soarList.unshift(incident);
      writeSoarLog(soarList);
      return res.status(403).json({
        blocked: true,
        protocol: 'PROT-OWASP-403',
        message: 'BLOQUEO DE INTEGRIDAD: Se detectó código o comando no autorizado. Incidente registrado en SOAR.',
        incident
      });
    }
  }
  next();
};

app.use(owaspShieldMiddleware);

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token de acceso requerido', code: 'TOKEN_MISSING' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) { const code = jwtFailure(err); return res.status(401).json({ error: code === 'TOKEN_EXPIRED' ? 'Sesión expirada' : 'Token inválido', code }); }
    req.user = user;
    next();
  });
};

function requireDbaRole(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      error: 'Acceso denegado: Operación reservada exclusivamente para DBA / SuperAdmin.'
    });
  }
  next();
}

// ==================== 1. AUTENTICACIÓN & ROLES (RBAC) ====================
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ ok: true, user: req.user });
});

// ==================== 2. ESTADO GLOBAL CONSOLIDADO ====================
app.get('/api/state', async (req, res) => {
  try {
    const [clients, employees, invoices, expenses, dbInstances, backupTickets, sentinelIncidents] =
      await Promise.all([
        prisma.client.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.employee.findMany({ orderBy: { createdAt: 'asc' } }),
        prisma.invoice.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.expense.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.dbInstance.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.backupTicket.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.sentinelIncident.findMany({ orderBy: { createdAt: 'desc' } })
      ]);

    const parsedClients = clients.map((c) => ({
      ...c,
      services: (() => {
        try {
          return JSON.parse(c.services);
        } catch {
          return [];
        }
      })()
    }));

    res.json({
      clients: parsedClients,
      employees,
      invoices,
      expenses,
      dbInstances,
      backupTickets,
      sentinelIncidents,
      soarIncidents: readSoarLog(),
      bearTraps: readBearTraps()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 3. CLIENTES ENTERPRISE ====================
app.post('/api/clients', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const name = String(data.name || '').trim().slice(0, 160);
    if (!name) return res.status(400).json({ error: 'El nombre del cliente es requerido.' });
    const services = Array.isArray(data.services) ? data.services : [];
    const now = new Date();
    const billingDay = Math.min(31, Math.max(1, Number(data.billingDay) || 30));
    const monthlyFee = Number(data.monthlyFee) || 0;
    // Primer corte: si el día de corte ya pasó este mes, el mes en curso se considera cubierto.
    const paidThroughMonth = now.getUTCDate() > billingDay ? monthOf(now) : addMonths(monthOf(now), -1);
    const client = await prisma.client.create({
      data: {
        name,
        rnc: data.rnc || '1-31-00000-0',
        ncfType: data.ncfType || 'B01',
        status: data.status || 'ACTIVO',
        monthlyFee,
        services: JSON.stringify(services.map((s) => (typeof s === 'string' ? s : s.name))),
        dbEngine: data.dbEngine || 'PostgreSQL 16',
        slaPct: Number(data.slaPct) || 99.9,
        url: data.url ? String(data.url).trim().slice(0, 300) : null,
        planName: String(data.planName || 'Plan Fundador').slice(0, 80),
        planColor: ['success', 'primary', 'neutral', 'accent'].includes(data.planColor) ? data.planColor : 'success',
        billingDay,
        paidThroughMonth
      }
    });
    for (const s of services) {
      await prisma.serviceSubscription.create({ data: { clientId: client.id, name: typeof s === 'string' ? s : s.name, monthlyDop: Number(s.monthlyDop) || 0 } });
    }
    if (data.accountEmail) {
      const acc = await prisma.userAccount.findUnique({ where: { email: String(data.accountEmail).toLowerCase() } });
      if (acc) await prisma.userAccount.update({ where: { id: acc.id }, data: { clientId: client.id } });
    }
    readOrInitTopology(client.name, client.name);
    res.json({ ok: true, client: { ...client, services: JSON.parse(client.services) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/clients/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (Array.isArray(updates.services)) updates.services = JSON.stringify(updates.services);
    const client = await prisma.client.update({ where: { id }, data: updates });
    res.json({ ok: true, client });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/clients/:id', authenticateToken, async (req, res) => {
  try {
    const { id, createdAt, updatedAt, ...data } = req.body;
    if (Array.isArray(data.services)) data.services = JSON.stringify(data.services);
    const updated = await prisma.client.update({ where: { id: req.params.id }, data });
    res.json({ ok: true, client: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== 4. EMPLEADOS & RRHH ====================
app.post('/api/employees', async (req, res) => {
  try {
    const emp = req.body;
    if (emp.id && !emp.id.startsWith('EMP-')) {
      const updated = await prisma.employee.update({
        where: { id: emp.id },
        data: {
          name: emp.name,
          role: emp.role,
          department: emp.department,
          baseSalaryDop: Number(emp.baseSalaryDop || emp.visibleSalaryDop || 85000),
          completionPct: Number(emp.completionPct ?? 85),
          status: emp.status || 'ACTIVO'
        }
      });
      return res.json({ ok: true, employee: updated });
    }
    const created = await prisma.employee.create({
      data: {
        name: emp.name,
        role: emp.role || 'Especialista Técnico',
        department: emp.department || 'Operaciones',
        baseSalaryDop: Number(emp.baseSalaryDop || emp.visibleSalaryDop || 85000),
        completionPct: Number(emp.completionPct ?? 85),
        status: emp.status || 'ACTIVO'
      }
    });
    res.json({ ok: true, employee: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 5. FACTURACIÓN DGII ====================
app.post('/api/invoices', async (req, res) => {
  try {
    const body = req.body;
    const count = await prisma.invoice.count();
    const ncfType = body.ncfType || 'B01';
    const seq = String(155 + count).padStart(8, '0');
    const ncfNumber = body.ncfNumber || `${ncfType}${seq}`;
    const subtotalDop = Number(body.subtotalDop) || 0;
    const itbisDop = body.itbisDop !== undefined ? Number(body.itbisDop) : Math.round(subtotalDop * 0.18);
    const totalDop = body.totalDop !== undefined ? Number(body.totalDop) : subtotalDop + itbisDop;

    const invoice = await prisma.invoice.create({
      data: {
        code: body.code || `FAC-2026-${String(900 + count).padStart(4, '0')}`,
        clientName: body.clientName,
        rnc: body.rnc || '1-01-00000-0',
        ncfType,
        ncfNumber,
        concept: body.concept || 'Servicios Tecnológicos Empresariales',
        subtotalDop,
        itbisDop,
        totalDop,
        issueDate: body.issueDate || new Date().toISOString().slice(0, 10),
        dueDate: body.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        status: body.status || 'PENDIENTE',
        hash: crypto.createHash('sha256').update(JSON.stringify({ n: ncfNumber, c: body.clientName, t: totalDop, d: new Date().toISOString() })).digest('hex')
      }
    });
    res.json({ ok: true, invoice });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/invoices/:id/pay', async (req, res) => {
  try {
    const invoice = await prisma.invoice.update({
      where: { id: req.params.id },
      data: { status: 'PAGADA' }
    });
    res.json({ ok: true, invoice });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 6. GASTOS DEDUCIBLES (CXP) ====================
app.post('/api/expenses', async (req, res) => {
  try {
    const body = req.body;
    const count = await prisma.expense.count();
    const expense = await prisma.expense.create({
      data: {
        code: body.code || `GAS-2026-${String(310 + count).padStart(3, '0')}`,
        vendor: body.vendor,
        category: body.category || 'Infraestructura Cloud',
        ncfRef: body.ncfRef || 'B0100000001',
        amountDop: Number(body.amountDop) || 0,
        deductible: body.deductible !== false,
        dueDate: body.dueDate || new Date().toISOString().slice(0, 10),
        status: body.status || 'PENDIENTE'
      }
    });
    res.json({ ok: true, expense });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 7. FORTRESS DB STUDIO (PRISMA STUDIO, ESQUEMA, SQL QUERIES, BACKUPS Y MIGRACIONES) ====================
let prismaStudioProcess = null;
app.post('/api/fortress/prisma-studio', (req, res) => {
  try {
    if (!prismaStudioProcess || prismaStudioProcess.killed) {
      const isWin = process.platform === 'win32';
      prismaStudioProcess = spawn(
        isWin ? 'npx.cmd' : 'npx',
        ['prisma', 'studio', '--port', '5555', '--browser', 'none'],
        { cwd: __dirname, stdio: 'ignore', detached: false }
      );
    }
    setTimeout(() => {
      res.json({ ok: true, url: 'http://localhost:5555' });
    }, 1500);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fortress/instances', async (req, res) => {
  try {
    const body = req.body;
    const count = await prisma.dbInstance.count();
    const instance = await prisma.dbInstance.create({
      data: {
        code: body.code || `DB-${String(104 + count)}`,
        client: body.client,
        engine: body.engine || 'PostgreSQL 16.4 HA',
        engineKey: body.engineKey || 'POSTGRES',
        host: body.host || 'localhost:5432 · titanium_db',
        healthPct: Number(body.healthPct) || 99.8,
        encryptionDefault: body.encryptionDefault || 'AES-256-GCM'
      }
    });
    res.json({ ok: true, instance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fortress/backups', async (req, res) => {
  try {
    const body = req.body;
    const count = await prisma.backupTicket.count();
    const code = body.code || `TKT-BCK-${91 + count}`;
    const engineFolder = sanitizeClientSlug(body.engine || body.instance || 'sqlite_prisma');
    const safeClient = sanitizeClientSlug(body.client || 'titanium_core');
    const targetDir = path.join(BACKUPS_DIR, engineFolder);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${code}_${safeClient}_${timestamp}.json`;
    const fullFilePath = path.join(targetDir, fileName);

    const [clients, employees, invoices, expenses, dbInstances, sentinelIncidents] = await Promise.all([
      prisma.client.findMany(),
      prisma.employee.findMany(),
      prisma.invoice.findMany(),
      prisma.expense.findMany(),
      prisma.dbInstance.findMany(),
      prisma.sentinelIncident.findMany()
    ]);

    const dumpPayload = {
      backupCode: code,
      client: body.client || 'Titanium Core Master',
      engine: body.engine || body.instance || 'SQLite / Prisma Core',
      type: body.type || 'Snapshot Completo Cifrado',
      createdAt: new Date().toISOString(),
      tables: { clients, employees, invoices, expenses, dbInstances, sentinelIncidents }
    };

    const rawDump = JSON.stringify(dumpPayload, null, 2);
    const sha256 = crypto.createHash('sha256').update(rawDump).digest('hex');
    fs.writeFileSync(fullFilePath, rawDump, 'utf-8');

    const ticket = await prisma.backupTicket.create({
      data: {
        code,
        client: body.client || 'Titanium Core Master',
        instance: `${body.engine || body.instance || 'Core DB'} (${engineFolder}/${fileName})`,
        type: body.type || 'Snapshot Completo Cifrado',
        schedule: `SHA256:${sha256.slice(0, 12)} · ${engineFolder}/${fileName}`,
        priority: body.priority || 'Alta',
        status: 'COMPLETADO'
      }
    });

    res.json({ ok: true, ticket, filePath: fullFilePath, fileName: `${engineFolder}/${fileName}`, sha256 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fortress/query', async (req, res) => {
  const start = Date.now();
  try {
    const { query, database, engine } = req.body;
    const sql = String(query || '').trim();
    if (!sql) return res.status(400).json({ ok: false, error: 'Escribe una consulta o script válido.' });

    const lowerEng = String(engine || '').toLowerCase();
    let rows = [];
    let rowsAffected = 0;
    let executedTarget = 'SQLite / Prisma Core';

    // 1) INTENTAR CONEXIÓN REAL A MONGODB SI EL CLIENTE USA MONGO
    if (lowerEng.includes('mongo') && sql.startsWith('{')) {
      try {
        const mongoClient = new MongoClient('mongodb://titanium_dba:TitaniumMG2026!@127.0.0.1:27017/?authSource=admin', {
          serverSelectionTimeoutMS: 1200
        });
        await mongoClient.connect();
        const db = mongoClient.db('titanium_clients_mongo');
        const cmd = JSON.parse(sql);
        const colName = cmd.collection || 'expedientes_clientes';
        if (cmd.insert) {
          const ins = await db.collection(colName).insertOne({ ...cmd.insert, createdAt: new Date() });
          rowsAffected = ins.acknowledged ? 1 : 0;
        } else {
          rows = await db.collection(colName).find(cmd.find || {}).limit(100).toArray();
          rowsAffected = rows.length;
        }
        await mongoClient.close();
        executedTarget = 'MongoDB 7.0 Real (:27017)';
      } catch {
        // Si Docker Mongo no está encendido aún, registrar en tabla Mongo de Prisma SQLite
        const cleanDoc = sql.replace(/'/g, "''");
        await prisma.$executeRawUnsafe(
          `INSERT INTO abreu_expedientes_mongo (paciente_hash, departamento, diagnostico_cifrado) VALUES ('MONGO-DOC-${Date.now().toString().slice(-4)}', '${database || 'Cliente Mongo'}', '${cleanDoc}');`
        );
        rows = await prisma.$queryRawUnsafe(`SELECT * FROM abreu_expedientes_mongo ORDER BY _id DESC LIMIT 20;`);
        rowsAffected = 1;
        executedTarget = 'MongoDB Emulado en Prisma DB (Docker offline)';
      }
    }
    // 2) INTENTAR CONEXIÓN REAL A POSTGRESQL SI EL CLIENTE USA POSTGRES
    else if (lowerEng.includes('postgres')) {
      try {
        const client = new pg.Client({
          connectionString: 'postgresql://titanium_dba:TitaniumPG2026!@127.0.0.1:5432/titanium_clients_pg',
          connectionTimeoutMillis: 1200
        });
        await client.connect();
        const pgRes = await client.query(sql);
        rows = pgRes.rows || [];
        rowsAffected = pgRes.rowCount || rows.length;
        await client.end();
        executedTarget = 'PostgreSQL 16.4 Real (:5432)';
      } catch {
        // Fallback transparente a SQLite/Prisma si Docker PG no está arriba
        const isSelect = /^(SELECT|PRAGMA|EXPLAIN)/i.test(sql);
        if (isSelect) {
          const raw = await prisma.$queryRawUnsafe(sql);
          rows = JSON.parse(JSON.stringify(raw, (_, v) => (typeof v === 'bigint' ? Number(v) : v)));
          rowsAffected = rows.length;
        } else {
          for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
            rowsAffected += Number(await prisma.$executeRawUnsafe(stmt)) || 0;
          }
        }
        executedTarget = 'PostgreSQL Pool en Prisma DB (Docker offline)';
      }
    }
    // 3) INTENTAR CONEXIÓN REAL A MYSQL SI EL CLIENTE USA MYSQL
    else if (lowerEng.includes('mysql')) {
      try {
        const conn = await mysql.createConnection({
          host: '127.0.0.1',
          port: 3306,
          user: 'titanium_dba',
          password: 'TitaniumMY2026!',
          database: 'titanium_clients_mysql',
          connectTimeout: 1200
        });
        const [result] = await conn.query(sql);
        if (Array.isArray(result)) {
          rows = result;
          rowsAffected = result.length;
        } else {
          rowsAffected = result.affectedRows || 0;
        }
        await conn.end();
        executedTarget = 'MySQL 8.0 Real (:3306)';
      } catch {
        const isSelect = /^(SELECT|PRAGMA|EXPLAIN)/i.test(sql);
        if (isSelect) {
          const raw = await prisma.$queryRawUnsafe(sql);
          rows = JSON.parse(JSON.stringify(raw, (_, v) => (typeof v === 'bigint' ? Number(v) : v)));
          rowsAffected = rows.length;
        } else {
          for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
            rowsAffected += Number(await prisma.$executeRawUnsafe(stmt)) || 0;
          }
        }
        executedTarget = 'MySQL Pool en Prisma DB (Docker offline)';
      }
    }
    // 4) MOTOR PRINCIPAL SQLITE / PRISMA
    else {
      const isSelect = /^(SELECT|PRAGMA|EXPLAIN)/i.test(sql);
      if (isSelect) {
        const raw = await prisma.$queryRawUnsafe(sql);
        rows = JSON.parse(JSON.stringify(raw, (_, v) => (typeof v === 'bigint' ? Number(v) : v)));
        rowsAffected = rows.length;
      } else {
        for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
          rowsAffected += Number(await prisma.$executeRawUnsafe(stmt)) || 0;
        }
      }
    }

    const message = `✓ Ejecutado en ${executedTarget} (${rows.length > 0 ? `${rows.length} fila(s)` : `${rowsAffected} afectadas`}).`;
    const history = appendQueryHistory({
      id: `QRY-${Date.now()}`,
      query: sql,
      database: database || 'EMPRESA-CORE',
      engine: executedTarget,
      status: 'OK',
      executionMs: Date.now() - start,
      timestamp: new Date().toISOString()
    });

    return res.json({
      ok: true,
      database: database || 'prisma_sqlite_dev.db',
      executionMs: Date.now() - start,
      rows,
      rowsAffected,
      message,
      history
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message, executionMs: Date.now() - start });
  }
});

app.post('/api/fortress/migrations', async (req, res) => {
  try {
    const { name, sourceDb, targetDb, sqlScript } = req.body;
    const engineFolder = sanitizeClientSlug(targetDb || 'sqlite_prisma');
    const targetDir = path.join(MIGRATIONS_DIR, engineFolder);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    const slug = sanitizeClientSlug(name || 'migration');
    const fileName = `${Date.now()}_${slug}.sql`;
    const fullFilePath = path.join(targetDir, fileName);

    const fileHeader = `-- TITANIUM CORE DB MIGRATION\n-- Nombre: ${name}\n-- Origen: ${sourceDb} -> Destino: ${targetDb}\n-- Fecha: ${new Date().toISOString()}\n\n${sqlScript || 'SELECT 1;'}\n`;
    fs.writeFileSync(fullFilePath, fileHeader, 'utf-8');

    const statements = String(sqlScript || '')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));
    for (const stmt of statements) {
      try {
        await prisma.$executeRawUnsafe(stmt);
      } catch {}
    }

    res.json({ ok: true, fileName: `${engineFolder}/${fileName}`, filePath: fullFilePath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/fortress/files', (req, res) => {
  const walkFiles = (baseDir) => {
    if (!fs.existsSync(baseDir)) return [];
    const results = [];
    for (const item of fs.readdirSync(baseDir)) {
      const full = path.join(baseDir, item);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        for (const sub of fs.readdirSync(full)) {
          const subFull = path.join(full, sub);
          const subStat = fs.statSync(subFull);
          results.push({
            name: `${item}/${sub}`,
            motor: item,
            fullPath: subFull,
            sizeKb: (subStat.size / 1024).toFixed(2),
            createdAt: subStat.mtime.toISOString()
          });
        }
      } else {
        results.push({
          name: item,
          motor: 'general',
          fullPath: full,
          sizeKb: (stat.size / 1024).toFixed(2),
          createdAt: stat.mtime.toISOString()
        });
      }
    }
    return results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  res.json({
    ok: true,
    backupsDir: BACKUPS_DIR,
    migrationsDir: MIGRATIONS_DIR,
    backups: walkFiles(BACKUPS_DIR),
    migrations: walkFiles(MIGRATIONS_DIR)
  });
});

app.get('/api/fortress/schema', async (req, res) => {
  try {
    const tablesRaw = await prisma.$queryRawUnsafe(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_%' ORDER BY name;"
    );

    const dbFilePath = path.join(__dirname, 'prisma', 'dev.db');
    const dbSizeKb = fs.existsSync(dbFilePath)
      ? (fs.statSync(dbFilePath).size / 1024).toFixed(1)
      : '148.0';

    const backupFiles = fs.existsSync(BACKUPS_DIR) ? fs.readdirSync(BACKUPS_DIR) : [];
    const lastBackup = backupFiles.length > 0 ? backupFiles[backupFiles.length - 1] : null;

    const tables = [];
    for (const row of tablesRaw) {
      const tableName = row.name;
      const countRes = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as total FROM "${tableName}";`);
      const colsRes = await prisma.$queryRawUnsafe(`PRAGMA table_info("${tableName}");`);
      const fkRes = await prisma.$queryRawUnsafe(`PRAGMA foreign_key_list("${tableName}");`);
      const rowCount = Number(countRes?.[0]?.total || 0);

      tables.push({
        name: tableName,
        rowCount,
        estimatedKb: Math.max(8, Math.round(rowCount * 1.4 + colsRes.length * 2)),
        columns: colsRes.map((c) => {
          const fkMatch = fkRes.find((f) => f.from === c.name);
          return {
            name: c.name,
            type: c.type || 'TEXT',
            pk: Number(c.pk) === 1,
            fk: fkMatch ? `${fkMatch.table}.${fkMatch.to}` : null,
            notnull: Number(c.notnull) === 1
          };
        })
      });
    }

    res.json({
      ok: true,
      dbSizeKb,
      lastBackup,
      hasBackup: Boolean(lastBackup),
      tables,
      queryHistory: readQueryHistory()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 8. SENTINEL INCIDENTS, SOAR, NÓMINA Y PING ====================
app.post('/api/sentinel/incidents', async (req, res) => {
  try {
    const body = req.body;
    const count = await prisma.sentinelIncident.count();
    const incident = await prisma.sentinelIncident.create({
      data: {
        code: body.code || `INC-2026-${115 + count}`,
        date: body.date || new Date().toISOString().replace('T', ' ').slice(0, 16),
        client: body.client,
        type: body.type || 'CORTE PREVENTIVO (EQUIPO SOC)',
        engine: body.engine || 'Operador SOC + Clara AI',
        affected: body.affected,
        reason: body.reason,
        resolution: body.resolution || 'Mitigación aplicada y verificada.',
        status: 'RESUELTO'
      }
    });
    res.json({ ok: true, incident });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/soar/:id/resolve', (req, res) => {
  const { id } = req.params;
  const { actionChosen, operatorNote } = req.body;
  const soarList = readSoarLog();
  const inc = soarList.find((i) => i.id === id);
  if (!inc) return res.status(404).json({ error: 'Incidente no encontrado' });
  inc.status = 'RESUELTO';
  inc.resolution = {
    actionChosen,
    operatorNote: operatorNote || 'Ejecutado desde Consola SOC',
    resolvedAt: new Date().toISOString()
  };
  writeSoarLog(soarList);
  res.json({ ok: true, incident: inc });
});

app.post('/api/payroll/process', async (req, res) => {
  try {
    const count = await prisma.invoice.count();
    const netAmount = Number(req.body.netAmount) || 0;
    const record = await prisma.invoice.create({
      data: {
        code: `NOM-${Date.now().toString().slice(-6)}`,
        clientName: `Nómina: ${req.body.empName || req.body.empId || 'Colaborador'}`,
        rnc: '001-0000000-0',
        ncfType: 'B11',
        ncfNumber: `B11${String(100 + count).padStart(8, '0')}`,
        concept: `Pago Nómina Mensual (${req.body.period || 'Diciembre 2026'})`,
        subtotalDop: netAmount,
        itbisDop: 0,
        totalDop: netAmount,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date().toISOString().slice(0, 10),
        status: 'PAGADA'
      }
    });
    res.json({ ok: true, invoice: record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/devices/verify', (req, res) => {
  const { host } = req.body;
  if (!host || !/^[a-zA-Z0-9.-]+$/.test(host)) {
    return res.status(400).json({ error: 'IP o dominio inválido' });
  }
  const isWin = process.platform === 'win32';
  const cmd = isWin ? `ping -n 1 -w 1500 ${host}` : `ping -c 1 -W 2 ${host}`;
  exec(cmd, (error, stdout) => {
    const online = !error;
    res.json({
      host,
      online,
      checkedAt: new Date().toISOString(),
      rawOutput: stdout.trim().split('\n').slice(0, 3).join(' | ')
    });
  });
});

// ==================== 9. MOTOR REAL DE BEAR TRAPS ====================
app.get('/api/beartraps', (req, res) => {
  res.json({ ok: true, bearTraps: readBearTraps() });
});

app.post('/api/beartraps', authenticateToken, (req, res) => {
  const list = readBearTraps();
  const body = req.body;
  const newTrap = {
    id: `BT-${String(list.length + 1).padStart(2, '0')}`,
    name: body.name || 'Señuelo Perimetral SOC',
    client: body.client || 'Banco BHD León',
    decoyIp: body.decoyIp || `10.240.${Math.floor(10 + Math.random() * 200)}.${Math.floor(2 + Math.random() * 250)}`,
    port: Number(body.port) || 8089,
    protocol: body.protocol || 'HTTPS / Canary Token',
    decoyCredential: `bt_live_${crypto.randomBytes(6).toString('hex')}`,
    status: body.status || 'ACTIVA',
    hitsCount: 0,
    lastRotatedAt: new Date().toISOString(),
    autoRotateHours: Number(body.autoRotateHours) || 12
  };
  list.unshift(newTrap);
  writeBearTraps(list);
  res.json({ ok: true, bearTrap: newTrap, bearTraps: list });
});

app.put('/api/beartraps/:id', authenticateToken, (req, res) => {
  const list = readBearTraps();
  const idx = list.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'BearTrap no encontrada' });
  list[idx] = {
    ...list[idx],
    ...req.body,
    id: list[idx].id,
    port: req.body.port !== undefined ? Number(req.body.port) : list[idx].port
  };
  writeBearTraps(list);
  res.json({ ok: true, bearTrap: list[idx], bearTraps: list });
});

app.post('/api/beartraps/:id/rotate', authenticateToken, async (req, res) => {
  try {
    const list = readBearTraps();
    const idx = list.findIndex((t) => t.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'BearTrap no encontrada' });
    const trap = list[idx];
    const oldPort = trap.port;
    const newPort = 2000 + Math.floor(Math.random() * 7500);
    const newCred = `bt_rot_${crypto.randomBytes(6).toString('hex')}`;
    const octets = trap.decoyIp.split('.');
    octets[3] = String(Math.floor(10 + Math.random() * 235));
    const newIp = octets.join('.');

    trap.port = newPort;
    trap.decoyIp = newIp;
    trap.decoyCredential = newCred;
    trap.lastRotatedAt = new Date().toISOString();
    trap.status = 'ACTIVA';
    list[idx] = trap;
    writeBearTraps(list);

    const count = await prisma.sentinelIncident.count();
    await prisma.sentinelIncident.create({
      data: {
        code: `BT-ROT-${200 + count}`,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        client: trap.client,
        type: `ROTACIÓN BEARTRAP [${trap.id}]`,
        engine: 'Sentinel Deception Engine',
        affected: `${trap.name} (${oldPort} -> ${newPort})`,
        reason: `Rotación ejecutada por ${req.user.email}`,
        resolution: `Nueva IP ${newIp}:${newPort} y token señuelo desplegados.`,
        status: 'RESUELTO'
      }
    });
    res.json({ ok: true, bearTrap: trap, bearTraps: list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/beartraps/:id/trigger', async (req, res) => {
  try {
    const list = readBearTraps();
    const idx = list.findIndex((t) => t.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'BearTrap no encontrada' });
    const trap = list[idx];
    trap.hitsCount = (trap.hitsCount || 0) + 1;
    trap.status = 'CAPTURANDO_INTRUSO';
    list[idx] = trap;
    writeBearTraps(list);

    const attackerIp = req.body.attackerIp || `185.220.101.${Math.floor(10 + Math.random() * 230)}`;
    const count = await prisma.sentinelIncident.count();
    const incident = await prisma.sentinelIncident.create({
      data: {
        code: `TRAP-HIT-${300 + count}`,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        client: trap.client,
        type: `INTRUSIÓN CAPTURADA EN BEARTRAP [${trap.id}]`,
        engine: 'Sentinel Honeypot Core',
        affected: `${trap.name} (${trap.decoyIp}:${trap.port})`,
        reason: `Conexión no autorizada desde IP externa ${attackerIp}`,
        resolution: 'Atacante encapsulado en sandbox y bloqueado en firewall perimetral.',
        status: 'RESUELTO'
      }
    });
    res.json({ ok: true, bearTrap: trap, bearTraps: list, incident, attackerIp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 10. TOPOLOGÍAS POR CLIENTE + GOLDEN CONFIG BACKUPS ====================
app.get('/api/topologies/:clientKey', (req, res) => {
  const topology = readOrInitTopology(req.params.clientKey, req.query.name || req.params.clientKey);
  const snapshots = listTopologySnapshots(req.params.clientKey);
  res.json({ ok: true, topology, snapshots });
});

app.put('/api/topologies/:clientKey', authenticateToken, (req, res) => {
  const { currentFile } = getClientTopologyPaths(req.params.clientKey);
  const existing = readOrInitTopology(req.params.clientKey);
  const updated = { ...existing, ...req.body, updatedAt: new Date().toISOString() };
  fs.writeFileSync(currentFile, JSON.stringify(updated, null, 2), 'utf-8');
  res.json({ ok: true, topology: updated, snapshots: listTopologySnapshots(req.params.clientKey) });
});

app.post('/api/topologies/:clientKey/backup', authenticateToken, (req, res) => {
  const topology = readOrInitTopology(req.params.clientKey);
  const label = req.body.label || `Golden Config Snapshot (${new Date().toLocaleTimeString()})`;
  const snapshot = createTopologySnapshot(req.params.clientKey, topology, label, req.user.email);
  res.json({ ok: true, snapshot, snapshots: listTopologySnapshots(req.params.clientKey) });
});

app.post('/api/topologies/:clientKey/restore', authenticateToken, async (req, res) => {
  try {
    const { snapId } = req.body;
    const { currentFile, snapshotsDir } = getClientTopologyPaths(req.params.clientKey);
    const snapFile = path.join(snapshotsDir, `${snapId}.json`);
    if (!snapId || !fs.existsSync(snapFile)) {
      return res.status(404).json({ error: 'Archivo de backup / snapshot no encontrado.' });
    }
    const snapData = JSON.parse(fs.readFileSync(snapFile, 'utf-8'));
    const verifyHash = crypto.createHash('sha256').update(JSON.stringify(snapData.topology)).digest('hex');
    if (verifyHash !== snapData.sha256) {
      return res.status(409).json({
        error: 'Fallo de integridad SHA-256: El archivo de configuración fue alterado y no es seguro restaurarlo.'
      });
    }
    const restoredTopology = {
      ...snapData.topology,
      stabilityStatus: 'ESTABLE',
      restoredFrom: snapId,
      restoredAt: new Date().toISOString()
    };
    fs.writeFileSync(currentFile, JSON.stringify(restoredTopology, null, 2), 'utf-8');

    const count = await prisma.sentinelIncident.count();
    await prisma.sentinelIncident.create({
      data: {
        code: `DR-REST-${400 + count}`,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        client: restoredTopology.clientName || req.params.clientKey,
        type: 'DISASTER RECOVERY · GOLDEN CONFIG RESTORE',
        engine: 'Titanium NetOps Recovery',
        affected: `Topología ${restoredTopology.clientName}`,
        reason: `Restauración ejecutada por ${req.user.email} desde ${snapId}`,
        resolution: `Estabilidad restablecida (SHA-256 verificado: ${snapData.sha256.slice(0, 12)}...).`,
        status: 'RESUELTO'
      }
    });
    res.json({ ok: true, topology: restoredTopology, snapshots: listTopologySnapshots(req.params.clientKey) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== 11. CONSOLA MAESTRA DBA ====================
const ALLOWED_DBA_MODELS = {
  client: prisma.client,
  employee: prisma.employee,
  invoice: prisma.invoice,
  expense: prisma.expense,
  dbInstance: prisma.dbInstance,
  backupTicket: prisma.backupTicket,
  sentinelIncident: prisma.sentinelIncident,
  user: prisma.user
};

app.put('/api/dba/:model/:id', authenticateToken, requireDbaRole, async (req, res) => {
  const model = ALLOWED_DBA_MODELS[req.params.model];
  if (!model) return res.status(400).json({ error: 'Tabla no permitida en Prisma.' });
  try {
    const { id, createdAt, updatedAt, password, ...cleanData } = req.body;
    if (req.params.model === 'client' && Array.isArray(cleanData.services)) {
      cleanData.services = JSON.stringify(cleanData.services);
    }
    const updated = await model.update({ where: { id: req.params.id }, data: cleanData });
    res.json({ ok: true, record: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/dba/:model/:id', authenticateToken, requireDbaRole, async (req, res) => {
  const model = ALLOWED_DBA_MODELS[req.params.model];
  if (!model) return res.status(400).json({ error: 'Tabla no permitida en Prisma.' });
  try {
    await model.delete({ where: { id: req.params.id } });
    const count = await prisma.sentinelIncident.count();
    await prisma.sentinelIncident.create({
      data: {
        code: `DBA-DEL-${100 + count}`,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        client: 'Auditoría Interna Prisma DB',
        type: `DBA DELETE [${req.params.model}]`,
        engine: 'Consola Maestra DBA',
        affected: `ID: ${req.params.id}`,
        reason: `Eliminación física ejecutada por ${req.user.email}`,
        resolution: 'Registro purgado y auditado en bitácora SOC.',
        status: 'RESUELTO'
      }
    });
    res.json({ ok: true, deletedId: req.params.id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== 99. PORTAL, LEADS, TESEO, SENTINEL, FORTRESS (ver portalRoutes.js) ====================
const portal = registerPortalRoutes({ app, prisma, authenticateToken, JWT_SECRET, JWT_EXPIRES_IN });
const { runTeseoCycle } = portal;
registerQuoteRoutes({ app, prisma, authenticateToken, ...portal });
registerBillingRoutes({ app, prisma, ...portal });
registerPayPalRoutes({ app, prisma, authenticateToken, ...portal });
registerCloudRoutes({ app, prisma, authenticateToken, ...portal });
registerStorefrontRoutes({ app, prisma, authenticateToken, requireDbaRole });

seedDatabaseIfEmpty()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Titanium Core Backend + Prisma PostgreSQL activo en http://localhost:${PORT}`);
      ensureStorefrontSeed(prisma).catch((e) => console.error('[storefront seed]', e.message));
      ensurePaymentMethods(prisma).catch((e) => console.error('[payment methods]', e.message));
      runTeseoCycle().catch((e) => console.error("[teseo]", e.message));
      setInterval(() => runTeseoCycle().catch((e) => console.error("[teseo]", e.message)), 60 * 60 * 1000);
    });
  })
  .catch((err) => {
    console.error('Error al inicializar la base de datos Prisma:', err);
  })
;