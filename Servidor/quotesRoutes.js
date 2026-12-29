// Servidor/quotesRoutes.js — cotizaciones (EWB /cotizar) + gestor CRM de Titanium.
import { sendWhatsApp, ownerNumber, waLink } from './whatsapp.js';
import { driveConfigured, uploadHtmlAsGoogleDoc } from './googleDrive.js';
import { addMonths, monthOf, dueDateOf, evaluateBilling } from '../src/utils/teseoEngine.js';

const STATUSES = ['NUEVA', 'EN_PROPUESTA', 'PROYECTO', 'ACTIVA', 'RECHAZADA'];
const PLATFORMS = ['Meet', 'Zoom', 'WhatsApp'];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;
const parseItems = (s) => { try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch { return []; } };

/** Calendario de cobros: próximos N cortes a partir del último mes pagado. */
export function buildSchedule(client, count = 6) {
  if (!(client.monthlyFee > 0)) return [];
  const from = client.paidThroughMonth || addMonths(monthOf(new Date()), -1);
  return Array.from({ length: count }, (_, i) => {
    const ym = addMonths(from, i + 1);
    return { month: ym, dueDate: dueDateOf(ym, client.billingDay).toISOString().slice(0, 10), amountDop: client.monthlyFee };
  });
}

export function renderProposalHtml(quote, proposals) {
  const blocks = proposals.map((p, i) => {
    const items = parseItems(p.items);
    return `<h2>Propuesta ${i + 1}: ${esc(p.title)}</h2>
<p>${esc(p.scope).replace(/\n/g, '<br>')}</p>
<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%">
<tr style="background:#0B132B;color:#fff"><th align="left">Concepto</th><th align="right">Pago único</th><th align="right">Mensualidad</th></tr>
${items.map((it) => `<tr><td>${esc(it.concept)}</td><td align="right">${dop(it.oneTimeDop)}</td><td align="right">${dop(it.monthlyDop)}</td></tr>`).join('')}
<tr style="background:#f1f5f9"><td><b>Total</b></td><td align="right"><b>${dop(p.oneTimeDop)}</b></td><td align="right"><b>${dop(p.monthlyDop)}</b></td></tr>
</table>${p.notes ? `<p><i>Notas:</i> ${esc(p.notes).replace(/\n/g, '<br>')}</p>` : ''}`;
  }).join('<hr>');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Propuesta ${esc(quote.code)} — EWB</title>
<style>body{font-family:Arial,Helvetica,sans-serif;color:#0B132B;max-width:820px;margin:32px auto;line-height:1.5}h1{color:#1D4ED8}h2{margin-top:28px}</style></head><body>
<h1>EWB — Efficient Workflow Builder</h1>
<p><b>Propuesta ${esc(quote.code)}</b> · ${new Date().toLocaleDateString('es-DO')}</p>
<p><b>Cliente:</b> ${esc(quote.fullName)} — ${esc(quote.company)}<br><b>Correo:</b> ${esc(quote.email)} · <b>Teléfono:</b> ${esc(quote.phone)}<br>
<b>Rubro:</b> ${esc(quote.industry)} · <b>Sucursales:</b> ${quote.branches} · <b>Usuarios:</b> ${quote.usersCount}</p>
<h3>Necesidad planteada</h3><p>${esc(quote.description).replace(/\n/g, '<br>')}</p>
${blocks || '<p>(Sin propuestas todavía)</p>'}
<p style="margin-top:32px;font-size:12px;color:#475569">Valores en pesos dominicanos (RD$). Propuesta sujeta a validación técnica.</p></body></html>`;
}

export function registerQuoteRoutes({ app, prisma, authenticateToken, authPortal, addMessage, portalAccount, rateLimit, str, sendErr, isEmail }) {
  const int = (v, min, max, dflt) => Math.min(max, Math.max(min, Math.floor(Number(v)) || dflt));

  // ── Cliente: crear cotización (requiere sesión) ──
  app.post('/api/quotes', authPortal, rateLimit(10, 600000), async (req, res) => {
    try {
      const account = await portalAccount(req);
      if (!account) return res.status(401).json({ error: 'Sesión inválida.' });
      const b = req.body || {};
      const d = {
        fullName: str(b.fullName, 120), phone: str(b.phone, 40), email: str(b.email, 160).toLowerCase(),
        company: str(b.company, 160), location: str(b.location, 160), industry: str(b.industry, 120),
        branches: int(b.branches, 1, 500, 1), usersCount: int(b.usersCount, 1, 100000, 1),
        painPoints: str(b.painPoints, 2000), wishes: str(b.wishes, 2000), description: str(b.description, 6000),
        planInterest: str(b.planInterest, 80), wantsMeeting: Boolean(b.wantsMeeting)
      };
      if (!d.fullName || !d.company || !d.industry || !isEmail(d.email) || d.phone.replace(/\D/g, '').length < 7) {
        return res.status(400).json({ error: 'Completa nombre, empresa, rubro, correo y teléfono válidos.' });
      }
      if (d.description.length < 10) return res.status(400).json({ error: 'Describe brevemente qué quieres que haga tu sistema.' });
      if (d.wantsMeeting) {
        if (!PLATFORMS.includes(b.meetingPlatform) || !/^\d{4}-\d{2}-\d{2}$/.test(String(b.meetingDate || ''))) {
          return res.status(400).json({ error: 'Para la reunión indica fecha y plataforma (Meet, Zoom o WhatsApp).' });
        }
        d.meetingDate = b.meetingDate;
        d.meetingTime = str(b.meetingTime, 40);
        d.meetingPlatform = b.meetingPlatform;
      }
      const year = new Date().getFullYear();
      const count = await prisma.quote.count();
      const quote = await prisma.quote.create({
        data: { ...d, code: `COT-${year}-${String(count + 1).padStart(4, '0')}`, accountId: account.id, clientId: account.clientId }
      });

      const meetingTxt = quote.wantsMeeting ? `Sí — ${quote.meetingDate} ${quote.meetingTime || ''} por ${quote.meetingPlatform}`.trim() : 'No';
      await addMessage({
        clientId: account.clientId, accountId: account.id, direction: 'CLIENTE', kind: 'MENSAJE',
        subject: `Nueva cotización ${quote.code} · ${quote.company}`,
        body: `Rubro: ${quote.industry}\nVideollamada: ${meetingTxt}\n\n${quote.description}`
      });

      const clientText = `Hola ${quote.fullName.split(' ')[0]}, recibimos tu solicitud de cotización ${quote.code} en EWB. Tu propuesta será analizada y confirmaremos tu reunión en breve. ¡Gracias por confiar en nosotros!`;
      const ownerText = `🔔 Nueva cotización ${quote.code}\nNombre: ${quote.fullName}\nEmpresa: ${quote.company}\nRubro: ${quote.industry}\nResumen: ${quote.description.slice(0, 280)}\nVideollamada: ${meetingTxt}`;
      const tplClient = process.env.WHATSAPP_TEMPLATE_CLIENT ? { name: process.env.WHATSAPP_TEMPLATE_CLIENT, params: [quote.fullName.split(' ')[0], quote.code] } : undefined;
      const tplOwner = process.env.WHATSAPP_TEMPLATE_OWNER ? { name: process.env.WHATSAPP_TEMPLATE_OWNER, params: [quote.code, quote.fullName, quote.company, quote.industry, meetingTxt] } : undefined;
      const [toClient, toOwner] = await Promise.all([
        sendWhatsApp({ prisma, audience: 'CLIENTE', to: quote.phone, text: clientText, template: tplClient, quoteId: quote.id }),
        sendWhatsApp({ prisma, audience: 'DUENO', to: ownerNumber(), text: ownerText, template: tplOwner, quoteId: quote.id })
      ]);
      res.json({ ok: true, quote: { id: quote.id, code: quote.code, status: quote.status }, notifications: { client: toClient.status, owner: toOwner.status } });
    } catch (err) { sendErr(res, err); }
  });

  // ── Cliente: sus cotizaciones (propuestas ya enviadas, solo lectura) ──
  app.get('/api/portal/quotes', authPortal, async (req, res) => {
    try {
      const a = await portalAccount(req);
      const rows = await prisma.quote.findMany({ where: { accountId: a.id }, orderBy: { createdAt: 'desc' }, include: { proposals: { where: { status: { not: 'BORRADOR' } }, orderBy: { sortOrder: 'asc' } } } });
      res.json({ ok: true, quotes: rows.map((q) => ({ id: q.id, code: q.code, company: q.company, status: q.status, createdAt: q.createdAt, wantsMeeting: q.wantsMeeting, meetingDate: q.meetingDate, meetingTime: q.meetingTime, meetingPlatform: q.meetingPlatform, proposals: q.proposals.map((p) => ({ id: p.id, title: p.title, scope: p.scope, items: parseItems(p.items), oneTimeDop: p.oneTimeDop, monthlyDop: p.monthlyDop, notes: p.notes, status: p.status })) })) });
    } catch (err) { sendErr(res, err); }
  });

  // ── CRM (staff) ──
  app.get('/api/quotes', authenticateToken, async (req, res) => {
    try {
      const rows = await prisma.quote.findMany({ orderBy: { createdAt: 'desc' }, take: 500, include: { client: true, account: { select: { email: true } }, _count: { select: { proposals: true } } } });
      res.json({ ok: true, quotes: rows.map(({ client, account, _count, ...q }) => ({ ...q, proposalCount: _count.proposals, accountEmail: account?.email || null, client: client && { id: client.id, name: client.name, status: client.status, planName: client.planName, planColor: client.planColor, monthlyFee: client.monthlyFee, paymentMethod: client.paymentMethod, billingStatus: client.billingStatus, paidThroughMonth: client.paidThroughMonth } })) });
    } catch (err) { sendErr(res, err); }
  });

  app.get('/api/quotes/:id', authenticateToken, async (req, res) => {
    try {
      const q = await prisma.quote.findUnique({ where: { id: req.params.id }, include: { proposals: { orderBy: { sortOrder: 'asc' } }, client: true } });
      if (!q) return res.status(404).json({ error: 'Cotización no encontrada.' });
      const outbox = await prisma.whatsAppOutbox.findMany({ where: { quoteId: q.id }, orderBy: { createdAt: 'asc' } });
      const hello = `Hola ${q.fullName.split(' ')[0]}, te escribimos de EWB sobre tu cotización ${q.code}.`;
      res.json({ ok: true, quote: { ...q, proposals: q.proposals.map((p) => ({ ...p, items: parseItems(p.items) })) }, outbox, clientWaLink: waLink(q.phone, hello), driveEnabled: driveConfigured() });
    } catch (err) { sendErr(res, err); }
  });

  app.patch('/api/quotes/:id/status', authenticateToken, async (req, res) => {
    try {
      if (!STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Estado inválido.' });
      const q = await prisma.quote.update({ where: { id: req.params.id }, data: { status: req.body.status } });
      res.json({ ok: true, quote: q });
    } catch (err) { sendErr(res, err, 400); }
  });

  app.put('/api/quotes/:id/proposals', authenticateToken, async (req, res) => {
    try {
      const list = Array.isArray(req.body.proposals) ? req.body.proposals.slice(0, 10) : [];
      const num = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);
      const rows = list.map((p, i) => {
        const items = (Array.isArray(p.items) ? p.items : []).slice(0, 60).map((it) => ({ concept: str(it.concept, 200), oneTimeDop: num(it.oneTimeDop), monthlyDop: num(it.monthlyDop) })).filter((it) => it.concept);
        return {
          quoteId: req.params.id, title: str(p.title, 160) || `Propuesta ${i + 1}`, scope: str(p.scope, 6000), notes: str(p.notes, 3000),
          status: ['BORRADOR', 'ENVIADA', 'ACEPTADA'].includes(p.status) ? p.status : 'BORRADOR', sortOrder: i,
          items: JSON.stringify(items), oneTimeDop: items.reduce((a, it) => a + it.oneTimeDop, 0), monthlyDop: items.reduce((a, it) => a + it.monthlyDop, 0)
        };
      });
      await prisma.$transaction([
        prisma.proposal.deleteMany({ where: { quoteId: req.params.id } }),
        ...rows.map((data) => prisma.proposal.create({ data }))
      ]);
      const q = await prisma.quote.findUnique({ where: { id: req.params.id } });
      if (q?.status === 'NUEVA' && rows.length) await prisma.quote.update({ where: { id: q.id }, data: { status: 'EN_PROPUESTA' } });
      const saved = await prisma.proposal.findMany({ where: { quoteId: req.params.id }, orderBy: { sortOrder: 'asc' } });
      res.json({ ok: true, proposals: saved.map((p) => ({ ...p, items: parseItems(p.items) })) });
    } catch (err) { sendErr(res, err, 400); }
  });

  app.get('/api/quotes/:id/proposal.html', authenticateToken, async (req, res) => {
    try {
      const q = await prisma.quote.findUnique({ where: { id: req.params.id }, include: { proposals: { orderBy: { sortOrder: 'asc' } } } });
      if (!q) return res.status(404).json({ error: 'Cotización no encontrada.' });
      res.type('html').send(renderProposalHtml(q, q.proposals));
    } catch (err) { sendErr(res, err); }
  });

  app.post('/api/quotes/:id/drive-sync', authenticateToken, async (req, res) => {
    try {
      if (!driveConfigured()) return res.status(501).json({ error: 'Google Drive no está configurado (GOOGLE_SERVICE_ACCOUNT_JSON y GOOGLE_DRIVE_FOLDER_ID).' });
      const q = await prisma.quote.findUnique({ where: { id: req.params.id }, include: { proposals: { orderBy: { sortOrder: 'asc' } } } });
      if (!q) return res.status(404).json({ error: 'Cotización no encontrada.' });
      const file = await uploadHtmlAsGoogleDoc({ name: `Propuesta ${q.code} — ${q.company}`, html: renderProposalHtml(q, q.proposals) });
      await prisma.quote.update({ where: { id: q.id }, data: { driveUrl: file.url } });
      res.json({ ok: true, url: file.url });
    } catch (err) { sendErr(res, err, 502); }
  });

  // ── Asignar plan → activa al cliente y genera método de pago + calendario de cobros ──
  app.post('/api/quotes/:id/assign-plan', authenticateToken, async (req, res) => {
    try {
      const q = await prisma.quote.findUnique({ where: { id: req.params.id }, include: { proposals: true } });
      if (!q) return res.status(404).json({ error: 'Cotización no encontrada.' });
      if (!q.accountId) return res.status(400).json({ error: 'La cotización no está ligada a una cuenta de cliente.' });
      const account = await prisma.userAccount.findUnique({ where: { id: q.accountId } });
      const monthlyFee = Number(req.body.monthlyFee);
      if (!(monthlyFee > 0)) return res.status(400).json({ error: 'La mensualidad debe ser mayor que 0.' });
      const billingDay = int(req.body.billingDay, 1, 31, 5);
      const now = new Date();
      const paidThroughMonth = now.getUTCDate() > billingDay ? monthOf(now) : addMonths(monthOf(now), -1);
      const data = {
        status: 'ACTIVO', monthlyFee, billingDay, paidThroughMonth, billingStatus: 'AL_DIA', monthsOverdue: 0, balanceDop: 0, moraDop: 0,
        planName: str(req.body.planName, 80) || 'Plan EWB',
        planColor: ['success', 'primary', 'neutral', 'accent'].includes(req.body.planColor) ? req.body.planColor : 'primary',
        paymentMethod: ['TARJETA', 'TRANSFERENCIA', 'AMBOS'].includes(req.body.paymentMethod) ? req.body.paymentMethod : 'AMBOS'
      };
      // Multi-empresa: `newCompany` crea otra empresa bajo la misma cuenta; `clientId` apunta a una empresa propia existente.
      const wantedId = String(req.body.clientId || '');
      const ownsWanted = wantedId && (wantedId === account.clientId || (await prisma.client.findFirst({ where: { id: wantedId, ownerAccountId: account.id }, select: { id: true } })));
      let clientId = req.body.newCompany ? null : (ownsWanted ? wantedId : account.clientId);
      if (req.body.newCompany) {
        const c = await prisma.client.create({ data: { ...data, name: q.company, rnc: '0-00-00000-0', services: '[]', ownerAccountId: account.id } });
        clientId = c.id;
      } else if (clientId) await prisma.client.update({ where: { id: clientId }, data: { ...data, name: q.company } });
      else {
        const c = await prisma.client.create({ data: { ...data, name: q.company, rnc: '0-00-00000-0', services: '[]' } });
        clientId = c.id;
        await prisma.userAccount.update({ where: { id: account.id }, data: { clientId } });
      }
      const accepted = q.proposals.find((p) => p.id === req.body.proposalId);
      const names = Array.isArray(req.body.services) && req.body.services.length
        ? req.body.services.map((s) => str(s, 160)).filter(Boolean)
        : accepted ? parseItems(accepted.items).map((i) => i.concept) : [data.planName];
      await prisma.$transaction([
        prisma.serviceSubscription.deleteMany({ where: { clientId } }),
        ...names.map((name) => prisma.serviceSubscription.create({ data: { clientId, name, monthlyDop: 0 } })),
        prisma.client.update({ where: { id: clientId }, data: { services: JSON.stringify(names) } }),
        ...(accepted ? [prisma.proposal.update({ where: { id: accepted.id }, data: { status: 'ACEPTADA' } })] : []),
        prisma.quote.update({ where: { id: q.id }, data: { status: STATUSES.includes(req.body.status) ? req.body.status : 'ACTIVA', clientId } })
      ]);
      const client = await prisma.client.findUnique({ where: { id: clientId } });
      res.json({ ok: true, client, schedule: buildSchedule(client), billing: evaluateBilling(client) });
    } catch (err) { sendErr(res, err, 400); }
  });
}
