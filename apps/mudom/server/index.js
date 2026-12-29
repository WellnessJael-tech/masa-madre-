// MUDOM — API (Express 5 + Prisma/SQLite). Admin protegido por MUDOM_ADMIN_KEY; empleados por token propio.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { PrismaClient } from './generated/client/index.js';
import { startAgent, titaniumMiddleware, getStatus } from '../lib/titanium-agent/index.js';

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 4100;
const ADMIN_KEY = process.env.MUDOM_ADMIN_KEY || '';
const STATUSES = ['COTIZANDO', 'COTIZADO', 'AGENDADO', 'COMPLETADO'];
const str = (v, n = 500) => String(v ?? '').trim().slice(0, n);
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const json = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
const fail = (res, err, code = 500) => res.status(code).json({ error: err.message || String(err) });

app.use(cors({ origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5174' }));
app.use(express.json({ limit: '8mb' })); // las imágenes de plantillas llegan ya comprimidas
app.use(titaniumMiddleware());

function admin(req, res, next) {
  if (!ADMIN_KEY) return res.status(503).json({ error: 'Define MUDOM_ADMIN_KEY en el servidor para usar el panel.' });
  const given = String(req.headers['x-admin-key'] || '');
  if (given.length !== ADMIN_KEY.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(ADMIN_KEY))) return res.status(401).json({ error: 'Clave de administrador inválida.' });
  next();
}

const DEFAULT_SETTINGS = { businessName: 'MUDOM', logo: '', phone: '', conditions: 'Precio sujeto a validación de fecha y acceso. Anticipo para reservar.', bankAccounts: '' };
async function settingsObj() {
  const rows = await prisma.setting.findMany();
  return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}

app.get('/api/health', (req, res) => res.json({ ok: true, titanium: getStatus() }));
app.get('/api/public/settings', async (req, res) => { const { businessName, logo, phone } = await settingsObj(); res.json({ businessName, logo, phone }); });
app.get('/api/settings', admin, async (req, res) => res.json(await settingsObj()));
app.put('/api/settings', admin, async (req, res) => {
  try {
    for (const k of Object.keys(DEFAULT_SETTINGS)) {
      if (req.body[k] === undefined) continue;
      const value = k === 'logo' ? String(req.body[k]).slice(0, 600000) : str(req.body[k], 4000);
      await prisma.setting.upsert({ where: { key: k }, create: { key: k, value }, update: { value } });
    }
    res.json(await settingsObj());
  } catch (e) { fail(res, e); }
});

// ── Plantillas de mensajes ──
app.get('/api/templates', admin, async (req, res) => res.json(await prisma.template.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })));
app.post('/api/templates', admin, async (req, res) => {
  try { res.status(201).json(await prisma.template.create({ data: { title: str(req.body.title, 120) || 'Nueva plantilla', body: str(req.body.body, 4000), image: String(req.body.image || '').slice(0, 1500000), sortOrder: Number(req.body.sortOrder) || 0 } })); } catch (e) { fail(res, e, 400); }
});
app.put('/api/templates/:id', admin, async (req, res) => {
  try { res.json(await prisma.template.update({ where: { id: req.params.id }, data: { title: str(req.body.title, 120), body: str(req.body.body, 4000), image: String(req.body.image || '').slice(0, 1500000) } })); } catch (e) { fail(res, e, 400); }
});
app.delete('/api/templates/:id', admin, async (req, res) => { try { await prisma.template.delete({ where: { id: req.params.id } }); res.json({ ok: true }); } catch (e) { fail(res, e, 400); } });

// ── Servicios / cotizaciones ──
const outService = (s) => ({ ...s, mapLinks: json(s.mapLinks, []), items: json(s.items, []), sections: json(s.sections, []) });
function serviceData(b) {
  const sections = Array.isArray(b.sections) ? b.sections.slice(0, 20).map((sec) => ({ id: str(sec.id, 40), title: str(sec.title, 80), items: (Array.isArray(sec.items) ? sec.items : []).slice(0, 60).map((it) => ({ concept: str(it.concept, 160), qty: Number(it.qty) || 0, unitDop: Number(it.unitDop) || 0 })) })) : undefined;
  const d = {};
  for (const k of ['clientName', 'phone', 'origin', 'destination', 'date', 'time', 'propertyType', 'notes']) if (b[k] !== undefined) d[k] = str(b[k], k === 'notes' ? 3000 : 300);
  if (STATUSES.includes(b.status)) { d.status = b.status; if (b.status === 'COMPLETADO') d.completedAt = new Date(); }
  if (Array.isArray(b.mapLinks)) d.mapLinks = JSON.stringify(b.mapLinks.slice(0, 6).map((u) => str(u, 400)));
  if (Array.isArray(b.items)) d.items = JSON.stringify(b.items.slice(0, 200).map((i) => ({ name: str(i.name, 80), qty: Number(i.qty) || 1 })));
  if (sections) { d.sections = JSON.stringify(sections); d.totalDop = round2(sections.reduce((a, s) => a + s.items.reduce((x, i) => x + i.qty * i.unitDop, 0), 0)); }
  return d;
}
app.get('/api/services', admin, async (req, res) => {
  try {
    const q = str(req.query.q, 80).toLowerCase();
    const rows = (await prisma.service.findMany({ orderBy: { createdAt: 'desc' }, take: 500, include: { assignments: { include: { employee: { select: { name: true } } } } } })).map(outService);
    const list = q ? rows.filter((s) => [s.clientName, s.phone, s.date, s.origin, s.destination, String(s.number)].some((v) => String(v || '').toLowerCase().includes(q))) : rows;
    const counts = Object.fromEntries(STATUSES.map((st) => [st, rows.filter((s) => s.status === st).length]));
    const since = new Date(Date.now() - 30 * 86400000);
    const done = rows.filter((s) => s.status === 'COMPLETADO' && new Date(s.completedAt || s.updatedAt) >= since);
    res.json({ services: list, counts, lastMonth: { completed: done.length, totalDop: round2(done.reduce((a, s) => a + s.totalDop, 0)) } });
  } catch (e) { fail(res, e); }
});
app.post('/api/services', admin, async (req, res) => {
  try {
    const last = await prisma.service.findFirst({ orderBy: { number: 'desc' }, select: { number: true } });
    const s = await prisma.service.create({ data: { number: (last?.number || 0) + 1, ...serviceData(req.body) } });
    res.status(201).json(outService(s));
  } catch (e) { fail(res, e, 400); }
});
app.put('/api/services/:id', admin, async (req, res) => { try { res.json(outService(await prisma.service.update({ where: { id: req.params.id }, data: serviceData(req.body) }))); } catch (e) { fail(res, e, 400); } });
app.delete('/api/services/:id', admin, async (req, res) => { try { await prisma.service.delete({ where: { id: req.params.id } }); res.json({ ok: true }); } catch (e) { fail(res, e, 400); } });

// ── Empleados, asignaciones y pagos ──
app.get('/api/employees', admin, async (req, res) => {
  try {
    const emps = await prisma.employee.findMany({ orderBy: { createdAt: 'asc' }, include: { assignments: true } });
    res.json(emps.map(({ assignments, ...e }) => ({ ...e, pendingDop: round2(assignments.filter((a) => !a.paid).reduce((x, a) => x + a.employeePayDop, 0)), paidDop: round2(assignments.filter((a) => a.paid).reduce((x, a) => x + a.employeePayDop, 0)), jobs: assignments.length })));
  } catch (e) { fail(res, e); }
});
app.post('/api/employees', admin, async (req, res) => {
  try { res.status(201).json(await prisma.employee.create({ data: { name: str(req.body.name, 100) || 'Empleado', phone: str(req.body.phone, 30), token: crypto.randomBytes(18).toString('hex') } })); } catch (e) { fail(res, e, 400); }
});
app.put('/api/employees/:id', admin, async (req, res) => {
  try {
    const data = { name: str(req.body.name, 100), phone: str(req.body.phone, 30), active: req.body.active !== false };
    if (req.body.regenerateToken) data.token = crypto.randomBytes(18).toString('hex');
    res.json(await prisma.employee.update({ where: { id: req.params.id }, data }));
  } catch (e) { fail(res, e, 400); }
});
app.delete('/api/employees/:id', admin, async (req, res) => { try { await prisma.employee.delete({ where: { id: req.params.id } }); res.json({ ok: true }); } catch (e) { fail(res, e, 400); } });
app.post('/api/assignments', admin, async (req, res) => {
  try { res.status(201).json(await prisma.assignment.create({ data: { serviceId: str(req.body.serviceId, 60), employeeId: str(req.body.employeeId, 60), employeePayDop: Math.max(0, Number(req.body.employeePayDop) || 0), instructions: str(req.body.instructions, 2000) } })); } catch (e) { fail(res, e, 400); }
});
app.put('/api/assignments/:id', admin, async (req, res) => {
  try {
    const data = {};
    if (req.body.employeePayDop !== undefined) data.employeePayDop = Math.max(0, Number(req.body.employeePayDop) || 0);
    if (req.body.instructions !== undefined) data.instructions = str(req.body.instructions, 2000);
    if (req.body.paid !== undefined) { data.paid = Boolean(req.body.paid); data.paidAt = data.paid ? new Date() : null; } // v1: marcado manual; campo listo para dispersión automática
    res.json(await prisma.assignment.update({ where: { id: req.params.id }, data }));
  } catch (e) { fail(res, e, 400); }
});
app.delete('/api/assignments/:id', admin, async (req, res) => { try { await prisma.assignment.delete({ where: { id: req.params.id } }); res.json({ ok: true }); } catch (e) { fail(res, e, 400); } });
app.get('/api/payroll', admin, async (req, res) => {
  try {
    const rows = await prisma.assignment.findMany({ include: { employee: true, service: true }, orderBy: { createdAt: 'desc' }, take: 500 });
    res.json(rows.map((a) => ({ id: a.id, employee: a.employee.name, service: `#${a.service.number} ${a.service.clientName}`, date: a.service.date, employeePayDop: a.employeePayDop, paid: a.paid, paidAt: a.paidAt })));
  } catch (e) { fail(res, e); }
});

// ── Portal del empleado (enlace único con token; sin datos de dinero del cliente) ──
app.get('/api/e/:token/jobs', async (req, res) => {
  try {
    const emp = await prisma.employee.findFirst({ where: { token: req.params.token, active: true } });
    if (!emp) return res.status(404).json({ error: 'Enlace inválido o desactivado.' });
    const rows = await prisma.assignment.findMany({ where: { employeeId: emp.id }, include: { service: true }, orderBy: { createdAt: 'desc' } });
    res.json({
      employee: { name: emp.name },
      jobs: rows.filter((a) => a.service.status !== 'COMPLETADO').map((a) => ({ id: a.id, number: a.service.number, clientName: a.service.clientName, phone: a.service.phone, origin: a.service.origin, destination: a.service.destination, mapLinks: json(a.service.mapLinks, []), date: a.service.date, time: a.service.time, propertyType: a.service.propertyType, items: json(a.service.items, []), notes: a.service.notes, instructions: a.instructions, employeePayDop: a.employeePayDop })),
    });
  } catch (e) { fail(res, e); }
});

app.listen(PORT, async () => {
  console.log(`[MUDOM] API en http://localhost:${PORT}${ADMIN_KEY ? '' : ' (sin MUDOM_ADMIN_KEY: panel admin deshabilitado)'}`);
  startAgent({
    getMetrics: async () => ({
      activeUsers: await prisma.employee.count({ where: { active: true } }).catch(() => 0),
      appVersion: '1.0.0', ordersOpen: await prisma.service.count({ where: { status: { in: ['COTIZANDO', 'COTIZADO', 'AGENDADO'] } } }).catch(() => 0),
    }),
  });
});
