import { sendWhatsApp, ownerNumber } from './whatsapp.js';
// Servidor/portalRoutes.js
// Portal del cliente, leads, cobranza Teseo, webhook Sentinel y registro Fortress.
// Fuente de verdad: Prisma. Los tokens de cuentas de clientes se firman con un secreto DISTINTO
// al del staff: un token de cliente nunca valida en authenticateToken (rutas de admin).
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  evaluateBilling, applyPaymentToPeriod, doubleSalaryProvision,
  addMonths, monthIndex, monthOf, TESEO_BILLING
} from '../src/utils/teseoEngine.js';

export function registerPortalRoutes({ app, prisma, authenticateToken, JWT_SECRET, JWT_EXPIRES_IN = '24h' }) {
  const PORTAL_SECRET = process.env.PORTAL_JWT_SECRET || `${JWT_SECRET}::portal`;
  const SENTINEL_TOKEN = process.env.SENTINEL_WEBHOOK_TOKEN || 'sentinel-dev-token';
  const FORTRESS_TOKEN = process.env.FORTRESS_TOKEN || 'fortress-dev-token';
  if (process.env.NODE_ENV === 'production' && (!process.env.SENTINEL_WEBHOOK_TOKEN || !process.env.FORTRESS_TOKEN)) {
    console.warn('[seguridad] Define SENTINEL_WEBHOOK_TOKEN y FORTRESS_TOKEN en producción.');
  }

  const rateHits = new Map();
  const rateLimit = (max, windowMs) => (req, res, next) => {
    const key = `${req.path}:${req.ip}`;
    const now = Date.now();
    const hits = (rateHits.get(key) || []).filter((t) => now - t < windowMs);
    if (hits.length >= max) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
    hits.push(now);
    rateHits.set(key, hits);
    next();
  };

  const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
  const portalToken = (a) => jwt.sign({ id: a.id, email: a.email, role: 'CLIENT_PORTAL' }, PORTAL_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const publicAccount = (a) => ({ id: a.id, name: a.name, email: a.email, company: a.company });
  const tokenOf = (req) => (req.headers['authorization'] || '').split(' ')[1];
  const sendErr = (res, err, code = 500) => res.status(code).json({ error: err.message });
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const parseJson = (b) => { try { return JSON.parse(b); } catch { return {}; } };

  function authPortal(req, res, next) {
    const token = tokenOf(req);
    if (!token) return res.status(401).json({ error: 'Sesión requerida', code: 'TOKEN_MISSING' });
    jwt.verify(token, PORTAL_SECRET, (err, payload) => {
      if (err) return res.status(401).json({ error: 'Sesión inválida o expirada', code: err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' });
      req.portalUser = payload;
      next();
    });
  }
  // Acepta staff (JWT_SECRET) o cliente (PORTAL_SECRET).
  function authAny(req, res, next) {
    const token = tokenOf(req);
    if (!token) return res.status(401).json({ error: 'Sesión requerida', code: 'TOKEN_MISSING' });
    jwt.verify(token, JWT_SECRET, (err, staff) => {
      if (!err) { req.user = staff; return next(); }
      jwt.verify(token, PORTAL_SECRET, (err2, acct) => {
        if (err2) return res.status(401).json({ error: 'Sesión inválida o expirada', code: err.name === 'TokenExpiredError' || err2.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' });
        req.portalUser = acct;
        next();
      });
    });
  }
  // Multi-empresa: la cuenta puede operar varias empresas (Client.ownerAccountId). El cliente elige con el
  // encabezado X-Company-Id; solo se acepta si la empresa le pertenece. Se devuelve la cuenta con clientId = empresa activa.
  const portalAccount = async (req) => {
    const account = await prisma.userAccount.findUnique({ where: { id: req.portalUser.id } });
    const wanted = String(req.headers['x-company-id'] || req.query?.company || '');
    if (account && wanted && wanted !== account.clientId) {
      const owned = await prisma.client.findFirst({ where: { id: wanted, ownerAccountId: account.id }, select: { id: true } });
      if (owned) return { ...account, clientId: owned.id };
    }
    return account;
  };
  const companiesOf = async (account) => {
    const ids = [account.clientId].filter(Boolean);
    const rows = await prisma.client.findMany({ where: { OR: [{ id: { in: ids } }, { ownerAccountId: account.id }] }, select: { id: true, name: true, status: true, planName: true }, orderBy: { createdAt: 'asc' } });
    return rows;
  };
  // Alerta de capacidad: uso vs límite del plan → sugiere el plan superior (con diferencia de costo y riesgo). No cobra nada solo.
  async function capacityAlertFor(c) {
    if (!c || !(c.capacityLimit > 0)) return null;
    const pct = Math.round((c.capacityUsage / c.capacityLimit) * 100);
    if (pct < (c.capacityAlertPct || 80)) return null;
    const next = await prisma.storefrontPlan.findFirst({ where: { active: true, kind: 'plan', monthlyDop: { gt: c.monthlyFee } }, orderBy: { monthlyDop: 'asc' } }).catch(() => null);
    return {
      metric: c.capacityMetric, usage: c.capacityUsage, limit: c.capacityLimit, pct,
      risk: pct >= 100 ? 'ALTO' : pct >= 90 ? 'MEDIO' : 'BAJO',
      riskText: pct >= 100 ? 'Capacidad superada: riesgo alto de lentitud o caída del servicio.' : 'Cerca del límite del plan: conviene ampliar antes de alcanzarlo.',
      suggestedPlan: next ? { code: next.code, name: next.name, monthlyDop: next.monthlyDop, diffDop: round2(next.monthlyDop - c.monthlyFee) } : null,
      approvedNext: c.nextPlanName ? { name: c.nextPlanName, monthlyDop: c.nextMonthlyFee, from: c.nextPlanFrom } : null
    };
  }

  // ── Etiquetado automático de mensajes: Lead vs Cliente Oficial + producto ──
  async function messageMeta(clientId) {
    if (!clientId) return { tag: 'LEAD', product: '' };
    const client = await prisma.client.findUnique({ where: { id: clientId }, include: { subscriptions: true } });
    if (!client) return { tag: 'LEAD', product: '' };
    return {
      tag: client.status === 'EN_VALIDACION' ? 'LEAD' : 'CLIENTE_OFICIAL',
      product: client.subscriptions.map((s) => s.name).join(', ')
    };
  }
  async function addMessage({ clientId = null, accountId = null, direction, kind = 'MENSAJE', subject, body }) {
    const meta = await messageMeta(clientId);
    return prisma.supportMessage.create({
      data: { clientId, accountId, direction, kind, subject: str(subject, 160), body: str(body, 4000), ...meta, handled: direction === 'EWB' }
    });
  }

  // ── AUTENTICACIÓN (staff + cuentas de clientes en un solo endpoint) ──
  app.post('/api/auth/register', rateLimit(8, 600000), async (req, res) => {
    try {
      const name = str(req.body.name, 120);
      const email = str(req.body.email, 160).toLowerCase();
      const company = str(req.body.company, 160);
      const password = String(req.body.password ?? '');
      if (!name || !isEmail(email)) return res.status(400).json({ error: 'Nombre y correo válidos son requeridos.' });
      if (password.length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
      if (await prisma.userAccount.findUnique({ where: { email } })) return res.status(409).json({ error: 'Ese correo ya está registrado.' });
      // Nunca se enlaza a un cliente existente por nombre (evita ver datos ajenos): se crea un lead propio.
      const lead = await prisma.client.create({
        data: { name: company || name, rnc: '0-00-00000-0', status: 'EN_VALIDACION', services: '[]', planName: 'Prospecto', planColor: 'neutral' }
      });
      const account = await prisma.userAccount.create({
        data: { name, email, company, phone: str(req.body.phone, 40), password: await bcrypt.hash(password, 10), clientId: lead.id }
      });
      res.json({ ok: true, token: portalToken(account), user: publicAccount(account) });
    } catch (err) { sendErr(res, err); }
  });

  app.post('/api/auth/login', rateLimit(20, 600000), async (req, res) => {
    try {
      const email = str(req.body.email, 160).toLowerCase();
      const password = String(req.body.password ?? '');
      const staff = await prisma.user.findUnique({ where: { email } });
      if (staff && (await bcrypt.compare(password, staff.password))) {
        const token = jwt.sign({ id: staff.id, email: staff.email, name: staff.name, role: staff.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
        return res.json({ ok: true, token, user: { id: staff.id, email: staff.email, name: staff.name, role: staff.role } });
      }
      const account = await prisma.userAccount.findUnique({ where: { email } });
      if (account && (await bcrypt.compare(password, account.password))) {
        return res.json({ ok: true, token: portalToken(account), user: { ...publicAccount(account), role: 'CLIENT_PORTAL' } });
      }
      res.status(401).json({ error: 'Credenciales inválidas' });
    } catch (err) { sendErr(res, err); }
  });

  // Login con Google Identity Services: se valida el ID token contra el endpoint oficial tokeninfo.
  app.post('/api/portal/google', rateLimit(20, 600000), async (req, res) => {
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) return res.status(501).json({ error: 'Google no está configurado en el servidor (GOOGLE_CLIENT_ID).' });
      const credential = String(req.body.credential ?? '');
      if (!credential) return res.status(400).json({ error: 'Falta la credencial de Google.' });
      const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      const info = await r.json().catch(() => ({}));
      if (!r.ok || info.aud !== clientId || !['true', true].includes(info.email_verified) || !isEmail(info.email || '')) {
        return res.status(401).json({ error: 'No se pudo verificar tu cuenta de Google.' });
      }
      const email = String(info.email).toLowerCase();
      if (await prisma.user.findUnique({ where: { email } })) return res.status(403).json({ error: 'Esta cuenta es del equipo interno. Usa Titanium ERP.' });
      let account = await prisma.userAccount.findUnique({ where: { email } });
      if (!account) {
        const name = str(info.name, 120) || email.split('@')[0];
        const lead = await prisma.client.create({
          data: { name, rnc: '0-00-00000-0', status: 'EN_VALIDACION', services: '[]', planName: 'Prospecto', planColor: 'neutral' }
        });
        account = await prisma.userAccount.create({
          data: { name, email, company: '', phone: '', password: await bcrypt.hash(crypto.randomUUID() + crypto.randomUUID(), 10), clientId: lead.id }
        });
      }
      res.json({ ok: true, token: portalToken(account), user: { ...publicAccount(account), role: 'CLIENT_PORTAL' } });
    } catch (err) { sendErr(res, err); }
  });

  // ── PORTAL DEL CLIENTE ──
  app.get('/api/portal/me', authPortal, async (req, res) => {
    try {
      const account = await portalAccount(req);
      if (!account) return res.status(404).json({ error: 'Cuenta no encontrada' });
      const client = account.clientId ? await prisma.client.findUnique({ where: { id: account.clientId }, include: { subscriptions: true } }) : null;
      const official = client && client.status !== 'EN_VALIDACION';
      const messages = client ? await prisma.supportMessage.findMany({ where: { clientId: client.id }, orderBy: { createdAt: 'asc' } }) : [];
      res.json({
        ok: true,
        user: publicAccount(account),
        companies: await companiesOf(account),
        activeCompanyId: account.clientId,
        capacityAlert: await capacityAlertFor(client),
        client: client && { id: client.id, advanceDiscountMonths: client.advanceDiscountMonths, advanceDiscountPct: client.advanceDiscountPct, name: client.name, status: client.status, billingStatus: client.billingStatus, planName: client.planName, monthlyFee: client.monthlyFee, paidThroughMonth: client.paidThroughMonth, balanceDop: client.balanceDop, moraDop: client.moraDop },
        services: client?.subscriptions.length
          ? client.subscriptions.map((s) => ({ name: s.name, status: client.isDown ? 'CAIDA_DETECTADA' : s.status, sla: client.slaPct }))
          : [],
        invoices: official ? await prisma.invoice.findMany({ where: { clientName: client.name }, orderBy: { createdAt: 'desc' } }) : [],
        payments: client ? await prisma.paymentRecord.findMany({ where: { clientId: client.id }, orderBy: { createdAt: 'desc' }, select: { id: true, kind: true, amountDop: true, monthsCovered: true, periodTo: true, reference: true, createdAt: true } }) : [],
        transfers: messages.filter((m) => m.kind === 'TRANSFERENCIA').map((m) => ({ id: m.id, ...parseJson(m.body), status: m.handled ? 'CONFIRMADO' : 'POR_VERIFICAR' })),
        upgrades: messages.filter((m) => m.kind === 'MEJORA').map((m) => ({ id: m.id, target: m.subject.replace('Mejora a ', ''), status: m.handled ? 'ATENDIDA' : 'SOLICITADA' })),
        messages: messages.filter((m) => ['MENSAJE', 'RECORDATORIO', 'MORA', 'ALERTA'].includes(m.kind)).map((m) => ({ id: m.id, from: m.direction === 'EWB' ? 'ewb' : 'cliente', subject: m.subject, body: m.body, createdAt: m.createdAt }))
      });
    } catch (err) { sendErr(res, err); }
  });

  app.post('/api/portal/transfers', authPortal, async (req, res) => {
    try {
      const a = await portalAccount(req);
      const reference = str(req.body.reference, 80);
      const amount = Number(req.body.amount);
      if (!a?.clientId || !reference || !(amount > 0)) return res.status(400).json({ error: 'Referencia y monto válidos son requeridos.' });
      const payload = { reference, amount, bank: str(req.body.bank, 80), invoiceCode: str(req.body.invoiceCode, 40) };
      const m = await addMessage({ clientId: a.clientId, accountId: a.id, direction: 'CLIENTE', kind: 'TRANSFERENCIA', subject: `Transferencia ref. ${reference}`, body: JSON.stringify(payload) });
      res.json({ ok: true, transfer: { id: m.id, ...payload, status: 'POR_VERIFICAR' } });
    } catch (err) { sendErr(res, err); }
  });

  app.post('/api/portal/upgrades', authPortal, async (req, res) => {
    try {
      const a = await portalAccount(req);
      const code = str(req.body.targetPlanCode, 60);
      const plan = code ? await prisma.storefrontPlan.findFirst({ where: { code, active: true } }) : null;
      const target = plan ? plan.name : (['Growth', 'Enterprise'].includes(req.body.target) ? req.body.target : 'Growth');
      const body = plan ? JSON.stringify({ planCode: plan.code, planName: plan.name, monthlyDop: plan.monthlyDop, note: str(req.body.note, 300) }) : (str(req.body.note, 500) || 'Solicitud de mejora de plan.');
      const m = await addMessage({ clientId: a.clientId, accountId: a.id, direction: 'CLIENTE', kind: 'MEJORA', subject: `Mejora a ${target}`, body });
      res.json({ ok: true, upgrade: { id: m.id, target, status: 'SOLICITADA' } });
    } catch (err) { sendErr(res, err); }
  });

  // ── LEADS DE AUDITORÍA (público) ──
  app.post('/api/leads/audit', rateLimit(6, 600000), async (req, res) => {
    try {
      const name = str(req.body.name, 120);
      const email = str(req.body.email, 160).toLowerCase();
      const company = str(req.body.company, 160);
      if (!name || !company || !isEmail(email)) return res.status(400).json({ error: 'Nombre, empresa y correo válidos son requeridos.' });
      const lead = await prisma.auditLead.create({
        data: { name, email, company, phone: str(req.body.phone, 40), interest: str(req.body.interest, 80), need: str(req.body.need, 2000) }
      });
      let client = await prisma.client.findFirst({ where: { name: company, status: 'EN_VALIDACION' } });
      if (!client) {
        client = await prisma.client.create({
          data: { name: company, rnc: '0-00-00000-0', status: 'EN_VALIDACION', services: JSON.stringify([lead.interest || 'Auditoría Inicial']), planName: 'Prospecto', planColor: 'neutral' }
        });
      }
      await addMessage({
        clientId: client.id, direction: 'CLIENTE', kind: 'MENSAJE', subject: `Nueva Auditoría Inicial · ${company}`,
        body: `Contacto: ${name} (${email}${lead.phone ? `, ${lead.phone}` : ''})\nInterés: ${lead.interest || 'N/D'}\n\n${lead.need}`
      });
      res.json({ ok: true, leadId: lead.id });
    } catch (err) { sendErr(res, err); }
  });

  // ── MENSAJES (Mini-Correo del portal ↔ ComunicacionEnterprise) ──
  const toMail = (m, client) => {
    const label = m.tag === 'LEAD' ? 'LEAD' : 'CLIENTE OFICIAL';
    return {
      id: m.id, category: 'CLIENTES', priority: m.kind === 'MORA' ? 'Crítica' : 'Alta',
      stage: m.tag === 'LEAD' ? 'Lead' : 'Cliente Oficial',
      relatedEntity: `${client?.name || 'Cliente'} · ${label}${m.product ? ` · ${m.product}` : ''}`,
      from: m.direction === 'CLIENTE' ? `${client?.name || 'Cliente'} <portal@ewb>` : 'EWB <operaciones@titanium.do>',
      to: m.direction === 'CLIENTE' ? 'operaciones@titanium.do' : client?.name || 'Cliente',
      recipientsList: ['operaciones@titanium.do'],
      subject: `[${label}${m.product ? ` · ${m.product}` : ''}] ${m.subject}`,
      date: new Date(m.createdAt).toLocaleString('es-DO'), body: m.body, attachments: [],
      clientId: m.clientId, handled: m.handled, direction: m.direction, kind: m.kind
    };
  };

  app.get('/api/messages', authAny, async (req, res) => {
    try {
      if (req.user) {
        const rows = await prisma.supportMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 300, include: { client: true } });
        return res.json({ ok: true, messages: rows, mails: rows.map((m) => toMail(m, m.client)), pending: rows.filter((m) => m.direction === 'CLIENTE' && !m.handled).length });
      }
      const a = await portalAccount(req);
      const rows = a?.clientId ? await prisma.supportMessage.findMany({ where: { clientId: a.clientId, kind: { in: ['MENSAJE', 'RECORDATORIO', 'MORA', 'ALERTA'] } }, orderBy: { createdAt: 'asc' } }) : [];
      res.json({ ok: true, messages: rows });
    } catch (err) { sendErr(res, err); }
  });

  app.post('/api/messages', authAny, async (req, res) => {
    try {
      const subject = str(req.body.subject, 160);
      const body = str(req.body.body, 4000);
      if (!subject || !body) return res.status(400).json({ error: 'Asunto y mensaje son requeridos.' });
      if (req.user) {
        const clientId = str(req.body.clientId, 60);
        if (!clientId) return res.status(400).json({ error: 'clientId requerido para responder.' });
        const m = await addMessage({ clientId, direction: 'EWB', subject, body });
        await prisma.supportMessage.updateMany({ where: { clientId, direction: 'CLIENTE', handled: false }, data: { handled: true } });
        return res.json({ ok: true, message: m });
      }
      const a = await portalAccount(req);
      const m = await addMessage({ clientId: a.clientId, accountId: a.id, direction: 'CLIENTE', subject, body });
      res.json({ ok: true, message: m });
    } catch (err) { sendErr(res, err); }
  });

  app.patch('/api/messages/:id/handled', authenticateToken, async (req, res) => {
    try {
      await prisma.supportMessage.update({ where: { id: req.params.id }, data: { handled: true } });
      res.json({ ok: true });
    } catch (err) { sendErr(res, err, 400); }
  });

  // ── CLIENTES: listado con semáforo y enlace de cuentas ──
  const hostOf = (u) => { try { return new URL(/^https?:\/\//.test(u) ? u : `https://${u}`).hostname.toLowerCase(); } catch { return ''; } };
  const withBilling = (c) => ({
    ...c,
    services: parseServices(c.services),
    billing: c.monthlyFee > 0 && c.paidThroughMonth && c.status !== 'EN_VALIDACION' ? evaluateBilling(c) : null
  });
  const parseServices = (s) => { try { return JSON.parse(s); } catch { return []; } };

  app.get('/api/clients', authenticateToken, async (req, res) => {
    try {
      const rows = await prisma.client.findMany({ orderBy: { createdAt: 'desc' }, include: { subscriptions: true, accounts: { select: { email: true } } } });
      res.json({ ok: true, clients: rows.map((c) => ({ ...withBilling(c), subscriptions: c.subscriptions, accountEmails: c.accounts.map((a) => a.email) })) });
    } catch (err) { sendErr(res, err); }
  });

  app.post('/api/clients/:id/link-account', authenticateToken, async (req, res) => {
    try {
      const account = await prisma.userAccount.findUnique({ where: { email: str(req.body.email, 160).toLowerCase() } });
      if (!account) return res.status(404).json({ error: 'Cuenta no encontrada.' });
      const old = account.clientId;
      await prisma.userAccount.update({ where: { id: account.id }, data: { clientId: req.params.id } });
      if (old && old !== req.params.id) {
        await prisma.supportMessage.updateMany({ where: { clientId: old }, data: { clientId: req.params.id } });
        const used = await prisma.client.findUnique({ where: { id: old }, include: { subscriptions: true, payments: true, accounts: true } });
        if (used && used.status === 'EN_VALIDACION' && !used.subscriptions.length && !used.payments.length && !used.accounts.length) await prisma.client.delete({ where: { id: old } });
      }
      res.json({ ok: true });
    } catch (err) { sendErr(res, err, 400); }
  });

  // ── PAGOS (libro inmutable con hash SHA-256 encadenado) ──
  const canonicalOf = (p) => JSON.stringify({
    clientId: p.clientId, kind: p.kind, amountDop: p.amountDop, months: p.months ?? p.monthsCovered,
    periodFrom: p.periodFrom, periodTo: p.periodTo, reference: p.reference,
    provisionDop: p.provisionDop, createdAt: new Date(p.createdAt).toISOString(), prevHash: p.prevHash
  });

  async function resolveBankAccountId(tx, { bankAccountId, bank, reference }) {
    if (bankAccountId && bankAccountId !== 'env-default') {
      const found = await tx.bankAccount.findUnique({ where: { id: bankAccountId }, select: { id: true } });
      if (found) return found.id;
    }
    if (!bank || String(reference || '').startsWith('stripe:')) return null;
    let destText = String(bank);
    if (destText.includes('→')) destText = destText.split('→').pop();
    const needle = destText.trim().toLowerCase();
    if (needle.length < 2) return null;
    const all = await tx.bankAccount.findMany({ select: { id: true, bank: true, alias: true } });
    const exact = all.find((b) => b.bank.toLowerCase() === needle || (b.alias && b.alias.toLowerCase() === needle));
    if (exact) return exact.id;
    const partial = all.find((b) => needle.includes(b.bank.toLowerCase()) || (b.alias && b.alias.length >= 3 && needle.includes(b.alias.toLowerCase())));
    return partial?.id || null;
  }

  function recordPayment({ client, kind, amountDop, months, periodFrom, periodTo, reference, bank, bankAccountId = null, paymentCode = '' }) {
    return prisma.$transaction(async (tx) => {
      const resolvedBankId = await resolveBankAccountId(tx, { bankAccountId, bank, reference });
      const last = await tx.paymentRecord.findFirst({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
      const base = {
        clientId: client.id, kind, amountDop, months, periodFrom, periodTo, reference,
        provisionDop: doubleSalaryProvision(amountDop), createdAt: new Date(), prevHash: last?.hash || ''
      };
      const created = await tx.paymentRecord.create({
        data: {
          clientId: client.id, kind, amountDop, monthsCovered: months, periodFrom, periodTo, reference, bank,
          bankAccountId: resolvedBankId,
          provisionDop: base.provisionDop, prevHash: base.prevHash, createdAt: base.createdAt, hash: sha256(canonicalOf(base))
        }
      });
      if (resolvedBankId) {
        const periodTxt = periodFrom === periodTo ? periodTo : `${periodFrom} → ${periodTo}`;
        await tx.bankTransaction.create({
          data: {
            bankAccountId: resolvedBankId,
            type: 'INGRESO',
            amountDop,
            concept: `Pago ${kind} · ${client.name} (${periodTxt})`,
            reference: reference || '',
            paymentCode: paymentCode || `EWB-${client.id.slice(-5).toUpperCase()}`,
            clientId: client.id,
            paymentRecordId: created.id,
            createdBy: 'SISTEMA'
          }
        });
      }
      return created;
    });
  }

  async function syncBilling(clientId, today = new Date()) {
    const c = await prisma.client.findUnique({ where: { id: clientId } });
    if (!c || !(c.monthlyFee > 0) || !c.paidThroughMonth || c.status === 'EN_VALIDACION') return c;
    const ev = evaluateBilling(c, today);
    const data = { billingStatus: ev.state, monthsOverdue: ev.monthsOverdue, balanceDop: ev.balanceDop, moraDop: ev.moraDop };
    if (ev.state === 'SUSPENDIDO') data.status = 'SUSPENSION';
    else if (c.status === 'SUSPENSION') data.status = 'ACTIVO';
    return prisma.client.update({ where: { id: c.id }, data });
  }

  // Núcleo de confirmación de pago (staff, transferencia verificada, tarjeta). Devuelve { code, body }.
  async function confirmPaymentCore(clientId, { amountDop, kind = 'MENSUAL', months: requested = null, reference = '', bank = '', bankAccountId = null, paymentCode = '', messageId = null }) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) return { code: 404, body: { error: 'Cliente no encontrado.' } };
    if (!(amountDop > 0)) return { code: 400, body: { error: 'Monto inválido.' } };
    if (!(client.monthlyFee > 0)) return { code: 400, body: { error: 'El cliente no tiene mensualidad definida.' } };

    const today = new Date();
    const base = { ...client, paidThroughMonth: client.paidThroughMonth || addMonths(monthOf(today), -1) };
    const ev = evaluateBilling(base, today);
    if (ev.state === 'SUSPENDIDO' && amountDop < ev.reactivationDop) {
      return { code: 409, body: { error: `Cliente suspendido: para reactivar se requiere saldo + mora = RD$ ${ev.reactivationDop}.`, requiredDop: ev.reactivationDop, balanceDop: ev.balanceDop, moraDop: ev.moraDop } };
    }
    const netForMonths = amountDop - (ev.monthsOverdue > 0 ? ev.moraDop : 0);
    if (!requested && netForMonths < client.monthlyFee) {
      return { code: 400, body: { error: `Monto insuficiente: mensualidad RD$ ${client.monthlyFee}${ev.moraDop ? ` + mora RD$ ${ev.moraDop}` : ''}.` } };
    }
    const period = applyPaymentToPeriod(base, netForMonths, today, requested);
    let effectiveBankId = bankAccountId;
    let effectiveCode = paymentCode;
    if (messageId && (!effectiveBankId || !effectiveCode)) {
      const msgRow = await prisma.supportMessage.findUnique({ where: { id: messageId }, select: { body: true } });
      const parsed = msgRow ? parseJson(msgRow.body) : {};
      if (!effectiveBankId && parsed.bankAccountId) effectiveBankId = parsed.bankAccountId;
      if (!effectiveCode && parsed.paymentCode) effectiveCode = parsed.paymentCode;
    }
    const payment = await recordPayment({ client, kind, amountDop, months: period.months, periodFrom: period.periodFrom, periodTo: period.periodTo, reference, bank, bankAccountId: effectiveBankId, paymentCode: effectiveCode });
    await prisma.client.update({
      where: { id: client.id },
      data: { paidThroughMonth: period.periodTo, status: ['EN_VALIDACION', 'SUSPENSION'].includes(client.status) ? 'ACTIVO' : client.status }
    });
    const updated = await syncBilling(client.id, today);
    if (messageId) await prisma.supportMessage.updateMany({ where: { id: messageId }, data: { handled: true } });
    return { code: 200, body: { ok: true, payment, client: updated } };
  }

  app.post('/api/payments/confirm', authenticateToken, async (req, res) => {
    try {
      const kind = ['MENSUAL', 'ADELANTADO', 'TRANSFERENCIA'].includes(req.body.kind) ? req.body.kind : 'MENSUAL';
      const months = Number(req.body.months) > 0 ? Math.floor(Number(req.body.months)) : null;
      const r = await confirmPaymentCore(str(req.body.clientId, 60), {
        amountDop: Number(req.body.amountDop), kind, months,
        reference: str(req.body.reference, 80), bank: str(req.body.bank, 80),
        bankAccountId: req.body.bankAccountId ? str(req.body.bankAccountId, 60) : null,
        paymentCode: req.body.paymentCode ? str(req.body.paymentCode, 40) : '',
        messageId: req.body.messageId ? str(req.body.messageId, 60) : null
      });
      res.status(r.code).json(r.body);
    } catch (err) { sendErr(res, err); }
  });

  app.get('/api/ledger/verify', authenticateToken, async (req, res) => {
    try {
      const rows = await prisma.paymentRecord.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
      let prev = '';
      for (const p of rows) {
        if (p.prevHash !== prev || sha256(canonicalOf(p)) !== p.hash) return res.json({ ok: false, brokenAt: p.id, checked: rows.length });
        prev = p.hash;
      }
      res.json({ ok: true, checked: rows.length });
    } catch (err) { sendErr(res, err); }
  });

  // ── RESUMEN DE ADMINISTRADOR (vista única) ──
  app.get('/api/admin/summary', authenticateToken, async (req, res) => {
    try {
      const now = new Date();
      const thisMonth = monthOf(now);
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const [clients, monthPayments, provisionAgg, pendingMsgs, incidents] = await Promise.all([
        prisma.client.findMany(),
        prisma.paymentRecord.findMany({ where: { createdAt: { gte: monthStart } } }),
        prisma.paymentRecord.aggregate({ _sum: { provisionDop: true } }),
        prisma.supportMessage.findMany({ where: { direction: 'CLIENTE', handled: false }, orderBy: { createdAt: 'desc' }, take: 15, include: { client: true } }),
        prisma.sentinelIncident.findMany({ where: { type: { in: ['CAIDA', 'SPAM'] } }, orderBy: { createdAt: 'desc' }, take: 8 })
      ]);
      const sem = { AL_DIA: 0, ADELANTADO: 0, EN_MORA: 0, SUSPENDIDO: 0, CAIDA: 0, LEAD: 0 };
      let pendingDop = 0;
      let expectedMonthlyDop = 0;
      for (const c of clients) {
        if (c.isDown) sem.CAIDA += 1;
        if (c.status === 'EN_VALIDACION') { sem.LEAD += 1; continue; }
        if (!(c.monthlyFee > 0) || !c.paidThroughMonth) continue;
        expectedMonthlyDop += c.monthlyFee;
        const ev = evaluateBilling(c, now);
        sem[ev.state] += 1;
        pendingDop += ev.reactivationDop + (ev.monthsOverdue === 0 && monthIndex(c.paidThroughMonth) < monthIndex(thisMonth) ? c.monthlyFee : 0);
      }
      res.json({
        ok: true, month: thisMonth, semaforo: sem,
        billing: { expectedMonthlyDop, collectedDop: monthPayments.reduce((a, p) => a + p.amountDop, 0), pendingDop: Math.round(pendingDop * 100) / 100 },
        provisionDop: { month: Math.round(monthPayments.reduce((a, p) => a + p.provisionDop, 0) * 100) / 100, total: provisionAgg._sum.provisionDop || 0 },
        pendingMessages: pendingMsgs.map((m) => ({ id: m.id, clientId: m.clientId, client: m.client?.name, tag: m.tag, product: m.product, kind: m.kind, subject: m.subject, body: ['TRANSFERENCIA', 'MEJORA'].includes(m.kind) ? m.body : undefined, createdAt: m.createdAt })),
        alerts: incidents,
        marginAlerts: clients.filter((c) => c.providerCostDop > 0 && c.monthlyFee > 0 && c.monthlyFee - c.providerCostDop < c.monthlyFee * 0.2).map((c) => ({ clientId: c.id, client: c.name, marginDop: Math.round((c.monthlyFee - c.providerCostDop) * 100) / 100 })),
        offlineCount: clients.filter((c) => c.systemKeyHash && (!c.lastHeartbeatAt || Date.now() - new Date(c.lastHeartbeatAt).getTime() > 15 * 60 * 1000)).length,
        capacityAlerts: (await Promise.all(clients.filter((c) => c.capacityLimit > 0).map(async (c) => { const a = await capacityAlertFor(c); return a && { clientId: c.id, client: c.name, pct: a.pct, risk: a.risk, suggestedPlan: a.suggestedPlan }; }))).filter(Boolean)
      });
    } catch (err) { sendErr(res, err); }
  });

  // ── CICLO TESEO (cron): recordatorios, mora acumulada y suspensión automática ──
  async function runTeseoCycle(today = new Date()) {
    const clients = await prisma.client.findMany({
      where: { status: { in: ['ACTIVO', 'SUSPENSION'] }, monthlyFee: { gt: 0 }, paidThroughMonth: { not: null } },
      include: { accounts: { select: { phone: true, name: true }, orderBy: { createdAt: 'asc' }, take: 1 } }
    });
    const summary = { checked: clients.length, reminders: 0, mora: 0, suspended: 0, whatsappQueued: 0 };
    const ownerPhone = ownerNumber();
    const sendWa = async (audience, to, text) => {
      if (!to) return;
      try {
        await sendWhatsApp({ prisma, audience, to, text });
        summary.whatsappQueued += 1;
      } catch (e) {
        console.error('[teseo][wa]', e.message);
      }
    };
    for (const c of clients) {
      const ev = evaluateBilling(c, today);
      const clientPhone = c.accounts?.[0]?.phone || '';
      const policyLabel = ev.suspendAfterDays
        ? `${ev.suspendAfterDays} días de atraso`
        : `${ev.suspendAfterMonths} mes(es) de impago`;
      const data = { billingStatus: ev.state, monthsOverdue: ev.monthsOverdue, balanceDop: ev.balanceDop, moraDop: ev.moraDop };
      // Cambio de plan aprobado (cliente + admin): entra en el primer ciclo de cobro aún no pagado.
      if (c.nextPlanName && c.nextMonthlyFee > 0 && c.nextPlanFrom && monthIndex(monthOf(today)) >= monthIndex(c.nextPlanFrom)) {
        Object.assign(data, { planName: c.nextPlanName, monthlyFee: c.nextMonthlyFee, nextPlanName: null, nextMonthlyFee: null, nextPlanFrom: null });
      }
      if (ev.state === 'SUSPENDIDO') data.status = 'SUSPENSION';
      const notify = async (kind, subject, body) => {
        if (await prisma.supportMessage.findFirst({ where: { clientId: c.id, kind, subject } })) return false;
        await addMessage({ clientId: c.id, direction: 'EWB', kind, subject, body });
        return true;
      };
      if (ev.reminderDue) {
        const text = `Su mensualidad de RD$ ${c.monthlyFee} vence el ${ev.nextDueDate}. Puede reportar su transferencia desde el Portal del Cliente.`;
        if (await notify('RECORDATORIO', `Recordatorio de pago · corte ${ev.nextDueDate}`, text)) {
          summary.reminders += 1;
          await sendWa('CLIENTE', clientPhone, `[EWB] Hola ${c.name}: ${text}`);
        }
      }
      if (ev.state === 'EN_MORA') {
        const text = `Saldo RD$ ${ev.balanceDop} + mora acumulada RD$ ${ev.moraDop} (${ev.maxDaysLate} días). De no regularizar, el servicio se suspenderá al cumplirse ${policyLabel}.`;
        if (await notify('MORA', `Mora: ${ev.monthsOverdue} mes(es) vencido(s)`, text)) {
          summary.mora += 1;
          await sendWa('CLIENTE', clientPhone, `[EWB] Aviso de mora — ${c.name}: ${text}`);
          await sendWa('DUENO', ownerPhone, `[Teseo] Cliente en mora: ${c.name} · ${text}`);
        }
      }
      if (ev.state === 'SUSPENDIDO' && c.billingStatus !== 'SUSPENDIDO') {
        summary.suspended += 1;
        const text = `Para reactivar debe pagar saldo + mora: RD$ ${ev.reactivationDop}.`;
        await addMessage({ clientId: c.id, direction: 'EWB', kind: 'MORA', subject: 'Servicio suspendido por impago', body: text });
        await sendWa('CLIENTE', clientPhone, `[EWB] Servicio suspendido por impago — ${c.name}. ${text}`);
        await sendWa('DUENO', ownerPhone, `[Teseo] SUSPENDIDO: ${c.name} (${policyLabel}). Reactivación: RD$ ${ev.reactivationDop}`);
      }
      await prisma.client.update({ where: { id: c.id }, data });
    }
    return summary;
  }
  // ── ADMIN: servicios cloud por cliente/empresa, multi-empresa y aprobación de upgrades ──
  app.get('/api/admin/cloud', authenticateToken, async (req, res) => {
    try {
      const [clients, accounts] = await Promise.all([
        prisma.client.findMany({ include: { subscriptions: true, ownerAccount: { select: { id: true, email: true, name: true } }, accounts: { select: { id: true, email: true, name: true }, take: 1 } }, orderBy: { createdAt: 'desc' }, take: 300 }),
        prisma.userAccount.findMany({ select: { id: true, email: true, name: true, company: true }, orderBy: { createdAt: 'desc' }, take: 300 })
      ]);
      const out = [];
      const nowMs = Date.now();
      for (const { systemKeyHash, ...c } of clients) {
        let metrics = {};
        try { metrics = JSON.parse(c.lastMetrics || '{}'); } catch { /* vacío */ }
        const online = Boolean(c.lastHeartbeatAt && nowMs - new Date(c.lastHeartbeatAt).getTime() < 15 * 60 * 1000);
        out.push({
          ...c, owner: c.ownerAccount || c.accounts[0] || null, capacityAlert: await capacityAlertFor(c),
          hasSystemKey: Boolean(systemKeyHash), metrics, online, marginDop: round2((c.monthlyFee || 0) - (c.providerCostDop || 0)),
          billingNow: c.paidThroughMonth && c.monthlyFee > 0 ? evaluateBilling(c, new Date()).state : null
        });
      }
      res.json({ ok: true, clients: out, accounts });
    } catch (err) { sendErr(res, err); }
  });

  app.put('/api/admin/clients/:id/cloud', authenticateToken, async (req, res) => {
    try {
      const b = req.body || {};
      const data = {};
      const num = (v, min, max) => { const n = Number(v); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
      if (b.planName !== undefined) data.planName = str(b.planName, 80);
      if (b.planColor !== undefined && ['success', 'primary', 'neutral', 'accent'].includes(b.planColor)) data.planColor = b.planColor;
      if (b.monthlyFee !== undefined) { const n = num(b.monthlyFee, 0, 1e9); if (n === null) return res.status(400).json({ error: 'Mensualidad inválida.' }); data.monthlyFee = n; }
      if (b.billingDay !== undefined) { const n = num(b.billingDay, 1, 31); if (n === null) return res.status(400).json({ error: 'Día de corte entre 1 y 31.' }); data.billingDay = Math.floor(n); }
      if (b.paidThroughMonth !== undefined) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(b.paidThroughMonth))) return res.status(400).json({ error: 'paidThroughMonth debe ser YYYY-MM.' }); data.paidThroughMonth = b.paidThroughMonth; }
      if (b.paymentMethod !== undefined && ['TARJETA', 'TRANSFERENCIA', 'AMBOS'].includes(b.paymentMethod)) data.paymentMethod = b.paymentMethod;
      if (b.status !== undefined && ['ACTIVO', 'SUSPENSION', 'EN_VALIDACION'].includes(b.status)) data.status = b.status; // SUSPENSION = pausar servicio
      if (b.advanceDiscountMonths !== undefined) data.advanceDiscountMonths = Math.floor(num(b.advanceDiscountMonths, 0, 24) ?? 0);
      if (b.advanceDiscountPct !== undefined) data.advanceDiscountPct = num(b.advanceDiscountPct, 0, 100) ?? 0;
      if (b.capacityMetric !== undefined) data.capacityMetric = str(b.capacityMetric, 60) || 'Usuarios simultáneos';
      if (b.capacityLimit !== undefined) data.capacityLimit = Math.floor(num(b.capacityLimit, 0, 1e9) ?? 0);
      if (b.capacityUsage !== undefined) data.capacityUsage = Math.floor(num(b.capacityUsage, 0, 1e9) ?? 0);
      if (b.capacityAlertPct !== undefined) data.capacityAlertPct = Math.floor(num(b.capacityAlertPct, 1, 100) ?? 80);
      if (b.storageLimitMb !== undefined) data.storageLimitMb = Math.floor(num(b.storageLimitMb, 0, 1e9) ?? 0);
      if (b.graceDays !== undefined) data.graceDays = Math.floor(num(b.graceDays, 0, 60) ?? 5);
      if (b.cloudMode !== undefined && ['MANUAL', 'AUTO'].includes(b.cloudMode)) data.cloudMode = b.cloudMode;
      if (b.cloudProvider !== undefined) data.cloudProvider = str(b.cloudProvider, 60);
      if (b.providerCostDop !== undefined) data.providerCostDop = num(b.providerCostDop, 0, 1e9) ?? 0;
      if (b.providerNotes !== undefined) data.providerNotes = str(b.providerNotes, 400);
      const services = Array.isArray(b.services) ? b.services.slice(0, 40).map((x) => ({ name: str(x.name, 160), monthlyDop: Math.max(0, Number(x.monthlyDop) || 0), status: ['ACTIVO', 'PAUSADO'].includes(x.status) ? x.status : 'ACTIVO' })).filter((x) => x.name) : null;
      if (services) data.services = JSON.stringify(services.map((x) => x.name));
      const ops = [prisma.client.update({ where: { id: req.params.id }, data })];
      if (services) ops.unshift(prisma.serviceSubscription.deleteMany({ where: { clientId: req.params.id } }), ...services.map((x) => prisma.serviceSubscription.create({ data: { clientId: req.params.id, ...x } })));
      const results = await prisma.$transaction(ops);
      const { systemKeyHash, ...safe } = results[results.length - 1];
      res.json({ ok: true, client: safe });
    } catch (err) { sendErr(res, err, 400); }
  });

  // Nueva empresa bajo una cuenta existente (mismo cliente, varias empresas).
  app.post('/api/admin/accounts/:accountId/companies', authenticateToken, async (req, res) => {
    try {
      const name = str(req.body.name, 160);
      if (!name) return res.status(400).json({ error: 'Nombre de la empresa requerido.' });
      const account = await prisma.userAccount.findUnique({ where: { id: req.params.accountId } });
      if (!account) return res.status(404).json({ error: 'Cuenta no encontrada.' });
      const company = await prisma.client.create({ data: { name, rnc: str(req.body.rnc, 20) || '0-00-00000-0', status: 'EN_VALIDACION', services: '[]', planName: 'Prospecto', planColor: 'neutral', ownerAccountId: account.id } });
      res.status(201).json({ ok: true, company });
    } catch (err) { sendErr(res, err, 400); }
  });

  // Aprobación explícita del admin de un upgrade solicitado por el cliente: aplica en el próximo ciclo.
  app.post('/api/admin/clients/:id/approve-upgrade', authenticateToken, async (req, res) => {
    try {
      const c = await prisma.client.findUnique({ where: { id: req.params.id } });
      if (!c) return res.status(404).json({ error: 'Cliente no encontrado.' });
      const planName = str(req.body.planName, 80);
      const monthlyFee = Number(req.body.monthlyFee);
      if (!planName || !(monthlyFee > 0)) return res.status(400).json({ error: 'Plan y mensualidad válidos requeridos.' });
      const from = addMonths(c.paidThroughMonth || addMonths(monthOf(new Date()), -1), 1);
      const updated = await prisma.client.update({ where: { id: c.id }, data: { nextPlanName: planName, nextMonthlyFee: monthlyFee, nextPlanFrom: from } });
      if (req.body.messageId) await prisma.supportMessage.updateMany({ where: { id: str(req.body.messageId, 60), clientId: c.id }, data: { handled: true } });
      await addMessage({ clientId: c.id, direction: 'EWB', kind: 'MENSAJE', subject: 'Upgrade aprobado', body: `Tu cambio a ${planName} (RD$ ${monthlyFee}/mes) quedó aprobado y se aplicará desde el ciclo ${from}.` });
      res.json({ ok: true, client: updated, appliesFrom: from });
    } catch (err) { sendErr(res, err, 400); }
  });

  app.post('/api/teseo/run', authenticateToken, async (req, res) => {
    try { res.json({ ok: true, summary: await runTeseoCycle() }); } catch (err) { sendErr(res, err); }
  });

  // ── SENTINEL: receptor de webhooks de Uptime Kuma (+ alertas de spam) ──
  app.post('/api/webhooks/sentinel', async (req, res) => {
    try {
      const given = req.headers['x-sentinel-token'] || req.query.token;
      if (given !== SENTINEL_TOKEN) return res.status(401).json({ error: 'Token de webhook inválido' });
      const b = req.body || {};
      const monitor = b.monitor || {};
      const hb = b.heartbeat || {};
      const isSpam = b.type === 'spam' || /spam/i.test(`${b.msg || ''} ${monitor.name || ''}`);
      const isUp = !isSpam && (hb.status === 1 || b.status === 'up');
      const host = hostOf(monitor.url || monitor.hostname || b.url || '');
      const nameKey = str(monitor.name || b.client, 160).toLowerCase();
      const clients = await prisma.client.findMany();
      const client = clients.find((c) => (host && c.url && hostOf(c.url) === host) || (nameKey && c.name.toLowerCase() === nameKey));
      const type = isSpam ? 'SPAM' : isUp ? 'RECUPERADO' : 'CAIDA';
      const incident = await prisma.sentinelIncident.create({
        data: {
          code: `SEN-${Date.now()}`, date: new Date().toISOString(), client: client?.name || monitor.name || 'Desconocido',
          type, engine: 'Sentinel (Uptime Kuma)', affected: monitor.url || host || 'N/D',
          reason: str(hb.msg || b.msg || b.message, 300) || type, resolution: isUp ? 'Servicio recuperado' : '', status: isUp ? 'RESUELTO' : 'ABIERTO'
        }
      });
      if (client && !isSpam) {
        await prisma.client.update({ where: { id: client.id }, data: isUp ? { isDown: false, uptimeStatus: 'UP' } : { isDown: true, uptimeStatus: 'DOWN', lastDownAt: new Date() } });
        if (isUp) await prisma.sentinelIncident.updateMany({ where: { client: client.name, type: 'CAIDA', status: 'ABIERTO' }, data: { status: 'RESUELTO', resolution: 'Recuperado automáticamente' } });
      }
      res.json({ ok: true, incident: incident.code, matchedClient: client?.name || null });
    } catch (err) { sendErr(res, err); }
  });

  // ── FORTRESS: registro de respaldos cifrados ──
  app.post('/api/backups/log', async (req, res) => {
    try {
      if (req.headers['x-fortress-token'] !== FORTRESS_TOKEN) return res.status(401).json({ error: 'Token Fortress inválido' });
      const b = req.body || {};
      const log = await prisma.backupLog.create({
        data: {
          clientId: b.clientId || null, target: str(b.target, 120), engine: str(b.engine, 40), plan: str(b.plan, 60),
          file: str(b.file, 300), sizeBytes: Math.max(0, Math.floor(Number(b.sizeBytes) || 0)),
          encrypted: b.encrypted !== false, status: b.status === 'ERROR' ? 'ERROR' : 'OK'
        }
      });
      res.json({ ok: true, log });
    } catch (err) { sendErr(res, err); }
  });
  app.get('/api/fortress/backup-logs', authenticateToken, async (req, res) => {
    try { res.json({ ok: true, logs: await prisma.backupLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }) }); } catch (err) { sendErr(res, err); }
  });

  return { capacityAlertFor, runTeseoCycle, syncBilling, recordPayment, confirmPaymentCore, authPortal, authAny, addMessage, portalAccount, rateLimit, str, sendErr, isEmail };
}
