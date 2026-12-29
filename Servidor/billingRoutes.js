// Servidor/billingRoutes.js — facturación del portal: estado, pago con tarjeta (Stripe Checkout) y transferencias.
// Seguridad: el frontend NUNCA envía montos ni datos de tarjeta. El servidor calcula el total desde la mensualidad
// del cliente, la tarjeta se captura en la página alojada de la pasarela y el pago solo se acredita por webhook firmado.
import crypto from 'crypto';
import { evaluateBilling, addMonths, monthIndex, monthOf } from '../src/utils/teseoEngine.js';
import { buildSchedule } from './quotesRoutes.js';

const round2 = (n) => Math.round(n * 100) / 100;
const STRIPE_API = 'https://api.stripe.com/v1';
export const cardConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** Precio autoritativo de pagar N meses. */
const advancePct = (client, n) => (client.advanceDiscountMonths > 0 && n >= client.advanceDiscountMonths && client.advanceDiscountPct > 0 ? Math.min(100, client.advanceDiscountPct) : 0);

export function priceFor(client, months) {
  const today = new Date();
  const base = { ...client, paidThroughMonth: client.paidThroughMonth || addMonths(monthOf(today), -1) };
  const ev = evaluateBilling(base, today);
  const pendingThroughCurrent = Math.max(0, monthIndex(monthOf(today)) - monthIndex(base.paidThroughMonth));
  const minMonths = ev.monthsOverdue > 0 ? ev.monthsOverdue : 1;
  const defaultMonths = Math.max(minMonths, pendingThroughCurrent || 1);
  const n = Number.isInteger(months) ? months : defaultMonths;
  const moraDop = ev.monthsOverdue > 0 ? ev.moraDop : 0;
  return {
    ev, minMonths, defaultMonths, maxMonths: 24, pendingThroughCurrent, months: n,
    valid: n >= minMonths && n <= 24,
    subtotalDop: round2(n * client.monthlyFee), moraDop,
    // Descuento por adelanto configurado en el cliente (meses mínimos + %). savingsDop = monto exacto ahorrado.
    discountPct: advancePct(client, n), savingsDop: round2(n * client.monthlyFee * advancePct(client, n) / 100),
    totalDop: round2(n * client.monthlyFee - n * client.monthlyFee * advancePct(client, n) / 100 + moraDop),
    periodFrom: addMonths(base.paidThroughMonth, 1), periodTo: addMonths(base.paidThroughMonth, n)
  };
}

function verifyStripeSignature(raw, header, secret) {
  if (!raw || !header || !secret) return false;
  let timestamp = '';
  const signatures = [];
  for (const item of String(header).split(',')) {
    const idx = item.indexOf('=');
    if (idx === -1) continue;
    const k = item.slice(0, idx).trim();
    const v = item.slice(idx + 1).trim();
    if (k === 't') timestamp = v;
    if (k === 'v1' && v) signatures.push(v);
  }
  const t = Number(timestamp);
  if (!t || signatures.length === 0 || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = Buffer.from(
    crypto.createHmac('sha256', secret).update(`${timestamp}.${raw.toString('utf8')}`).digest('hex')
  );
  return signatures.some((sig) => {
    const candidate = Buffer.from(sig);
    return candidate.length === expected.length && crypto.timingSafeEqual(expected, candidate);
  });
}

import { listEnabledMethods, paypalConfigured } from './paypalRoutes.js';

export function registerBillingRoutes({ app, prisma, authPortal, portalAccount, addMessage, confirmPaymentCore, rateLimit, sendErr }) {
  const loadClient = async (req) => {
    const a = await portalAccount(req);
    const c = a?.clientId ? await prisma.client.findUnique({ where: { id: a.clientId } }) : null;
    return { account: a, client: c, active: Boolean(c && ['ACTIVO', 'SUSPENSION'].includes(c.status) && c.monthlyFee > 0) };
  };
  const monthsParam = (v) => { const n = Number(v); return Number.isInteger(n) ? n : undefined; };

  app.get('/api/portal/billing', authPortal, async (req, res) => {
    try {
      const { client, active } = await loadClient(req);
      if (!active) return res.json({ ok: true, active: false });
      const p = priceFor(client);
      const [payments, pending, dbBanks] = await Promise.all([
        prisma.paymentRecord.findMany({ where: { clientId: client.id }, orderBy: { createdAt: 'desc' }, take: 60 }),
        prisma.supportMessage.findMany({ where: { clientId: client.id, kind: 'TRANSFERENCIA', handled: false }, orderBy: { createdAt: 'desc' } }),
        prisma.bankAccount.findMany({ where: { active: true }, orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }] }).catch(() => [])
      ]);
      const banks = dbBanks.length > 0
        ? dbBanks.map((b) => ({ id: b.id, alias: b.alias, bank: b.bank, holder: b.holder, accountNumber: b.accountNumber, accountType: b.accountType, currency: b.currency, isDefault: b.isDefault }))
        : (process.env.BANK_ACCOUNT ? [{ id: 'env-default', alias: '', bank: process.env.BANK_NAME || '', holder: process.env.BANK_HOLDER || '', accountNumber: process.env.BANK_ACCOUNT, accountType: process.env.BANK_ACCOUNT_TYPE || '', currency: 'DOP', isDefault: true }] : []);
      const thisMonth = monthOf(new Date());
      res.json({
        ok: true, active: true,
        client: { name: client.name, planName: client.planName, planColor: client.planColor, monthlyFee: client.monthlyFee, billingDay: client.billingDay, paymentMethod: client.paymentMethod, paidThroughMonth: client.paidThroughMonth, billingStatus: client.billingStatus },
        currentMonth: thisMonth, currentMonthPaid: monthIndex(client.paidThroughMonth) >= monthIndex(thisMonth),
        state: p.ev.state, monthsOverdue: p.ev.monthsOverdue, moraDop: p.moraDop, balanceDop: p.ev.balanceDop,
        minMonths: p.minMonths, defaultMonths: p.defaultMonths, maxMonths: p.maxMonths,
        advance: { months: client.advanceDiscountMonths, pct: client.advanceDiscountPct },
        methods: { card: cardConfigured() && client.paymentMethod !== 'TRANSFERENCIA', cardConfigured: cardConfigured(), transfer: client.paymentMethod !== 'TARJETA', paypal: paypalConfigured() && client.paymentMethod !== 'TRANSFERENCIA' },
        paymentMethods: await listEnabledMethods(prisma),
        bank: banks[0] || null, banks,
        transferCode: `EWB-${client.id.slice(-5).toUpperCase()}`,
        history: [
          ...pending.map((m) => { let d = {}; try { d = JSON.parse(m.body); } catch { /* ignore */ } return { id: m.id, date: m.createdAt, periodFrom: null, periodTo: d.periodTo || null, bank: d.bank || '', amountDop: d.amount || 0, kind: 'TRANSFERENCIA', reference: d.reference || '', status: 'POR_VERIFICAR', receipt: false }; }),
          ...payments.map((x) => ({ id: x.id, date: x.createdAt, periodFrom: x.periodFrom, periodTo: x.periodTo, amountDop: x.amountDop, kind: x.kind, reference: x.reference, status: 'CONFIRMADO', receipt: true }))
        ],
        schedule: buildSchedule(client)
      });
    } catch (err) { sendErr(res, err); }
  });

  app.get('/api/portal/billing/quote', authPortal, async (req, res) => {
    try {
      const { client, active } = await loadClient(req);
      if (!active) return res.status(400).json({ error: 'No tienes un plan activo.' });
      const p = priceFor(client, monthsParam(req.query.months));
      if (!p.valid) return res.status(400).json({ error: `Elige entre ${p.minMonths} y ${p.maxMonths} meses.` });
      res.json({ ok: true, months: p.months, subtotalDop: p.subtotalDop, moraDop: p.moraDop, discountPct: p.discountPct, savingsDop: p.savingsDop, totalDop: p.totalDop, periodFrom: p.periodFrom, periodTo: p.periodTo });
    } catch (err) { sendErr(res, err); }
  });

  // Transferencia: el monto lo fija el servidor; el cliente solo informa referencia y banco.
  app.post('/api/portal/pay/transfer', authPortal, rateLimit(15, 600000), async (req, res) => {
    try {
      const { account, client, active } = await loadClient(req);
      if (!active) return res.status(400).json({ error: 'No tienes un plan activo.' });
      if (client.paymentMethod === 'TARJETA') return res.status(400).json({ error: 'Tu plan solo admite pago con tarjeta.' });
      const reference = String(req.body.reference ?? '').trim().slice(0, 80);
      if (!reference) return res.status(400).json({ error: 'Indica la referencia de la transferencia.' });
      const p = priceFor(client, monthsParam(req.body.months));
      if (!p.valid) return res.status(400).json({ error: `Elige entre ${p.minMonths} y ${p.maxMonths} meses.` });
      const rawBankId = req.body.bankAccountId ? String(req.body.bankAccountId).trim().slice(0, 60) : null;
      const validBank = rawBankId && rawBankId !== 'env-default'
        ? await prisma.bankAccount.findFirst({ where: { id: rawBankId, active: true }, select: { id: true } }).catch(() => null)
        : null;
      const paymentCode = `EWB-${client.id.slice(-5).toUpperCase()}`;
      const payload = { reference, amount: p.totalDop, months: p.months, bank: String(req.body.bank ?? '').trim().slice(0, 80), bankAccountId: validBank?.id || null, paymentCode, periodTo: p.periodTo };
      const m = await addMessage({ clientId: client.id, accountId: account.id, direction: 'CLIENTE', kind: 'TRANSFERENCIA', subject: `Transferencia ref. ${reference}`, body: JSON.stringify(payload) });
      res.json({ ok: true, transfer: { id: m.id, ...payload, status: 'POR_VERIFICAR' } });
    } catch (err) { sendErr(res, err); }
  });

  // Tarjeta: sesión de Stripe Checkout (la tarjeta nunca toca este servidor ni el frontend).
  app.post('/api/portal/pay/card', authPortal, rateLimit(15, 600000), async (req, res) => {
    try {
      if (!cardConfigured()) return res.status(503).json({ configured: false, error: 'El pago con tarjeta aún no está habilitado. Usa transferencia bancaria.' });
      const { account, client, active } = await loadClient(req);
      if (!active) return res.status(400).json({ error: 'No tienes un plan activo.' });
      if (client.paymentMethod === 'TRANSFERENCIA') return res.status(400).json({ error: 'Tu plan solo admite transferencia.' });
      const p = priceFor(client, monthsParam(req.body.months));
      if (!p.valid) return res.status(400).json({ error: `Elige entre ${p.minMonths} y ${p.maxMonths} meses.` });

      const intent = await prisma.paymentIntent.create({ data: { clientId: client.id, amountDop: p.totalDop, moraDop: p.moraDop, months: p.months } });
      const base = (process.env.APP_PUBLIC_URL || 'http://localhost:5173').replace(/\/$/, '');
      const currency = (process.env.CARD_CURRENCY || 'dop').toLowerCase();
      const form = new URLSearchParams({
        mode: 'payment', client_reference_id: intent.id, customer_email: account.email,
        success_url: `${base}/portal?pago=ok`, cancel_url: `${base}/portal?pago=cancelado`,
        'metadata[intentId]': intent.id,
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': currency,
        'line_items[0][price_data][unit_amount]': String(Math.round(p.totalDop * 100)),
        'line_items[0][price_data][product_data][name]': `${client.planName} — ${p.months} mes(es) (${p.periodFrom} a ${p.periodTo})`
      });
      const r = await fetch(`${STRIPE_API}/checkout/sessions`, {
        method: 'POST', body: form, signal: AbortSignal.timeout(12000),
        headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': intent.id }
      });
      const data = await r.json();
      if (!r.ok) {
        await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: 'FALLIDO' } });
        return res.status(502).json({ error: `Pasarela: ${data.error?.message || 'no se pudo iniciar el pago.'}` });
      }
      await prisma.paymentIntent.update({ where: { id: intent.id }, data: { providerRef: data.id } });
      res.json({ ok: true, url: data.url, totalDop: p.totalDop, months: p.months });
    } catch (err) { sendErr(res, err); }
  });

  // Webhook firmado: único camino por el que un pago con tarjeta se acredita.
  app.post('/api/webhooks/stripe', async (req, res) => {
    try {
      if (!verifyStripeSignature(req.rawBody, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) {
        return res.status(400).json({ error: 'Firma inválida' });
      }
      const event = req.body;
      const session = event.data?.object;
      const intentId = String(session?.metadata?.intentId || session?.client_reference_id || '');

      // Sesión vencida o abandonada: se cierra el intento (no se acredita nada).
      if (event.type === 'checkout.session.expired' && intentId) {
        await prisma.paymentIntent.updateMany({ where: { id: intentId, status: 'CREADO' }, data: { status: 'EXPIRADO' } });
      }

      if (event.type === 'checkout.session.completed' && session?.payment_status === 'paid') {
        const intent = await prisma.paymentIntent.findUnique({ where: { id: intentId } });
        // Reclamo atómico: un webhook duplicado o concurrente solo se procesa una vez.
        const claimed = intent ? (await prisma.paymentIntent.updateMany({ where: { id: intent.id, status: 'CREADO' }, data: { status: 'PROCESANDO' } })).count === 1 : false;
        if (claimed) {
          try {
            const expectedCurrency = (process.env.CARD_CURRENCY || 'dop').toLowerCase();
            if (session.amount_total !== Math.round(intent.amountDop * 100) || String(session.currency || '').toLowerCase() !== expectedCurrency) {
              await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: 'FALLIDO' } });
              console.error(`[pagos] Monto/moneda no coincide para ${intent.id}: ${session.amount_total} ${session.currency} vs ${Math.round(intent.amountDop * 100)} ${expectedCurrency}`);
            } else {
              const r = await confirmPaymentCore(intent.clientId, { amountDop: intent.amountDop, kind: intent.months > 1 ? 'ADELANTADO' : 'MENSUAL', months: intent.months, reference: `stripe:${session.payment_intent || session.id}`, bank: 'Tarjeta' });
              await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: r.code === 200 ? 'PAGADO' : 'FALLIDO', paidAt: new Date() } });
              if (r.code !== 200) console.error('[pagos] confirmación falló:', r.body);
            }
          } catch (err) {
            // Error transitorio: se libera el intento para que el reintento de Stripe lo procese (responde 500).
            await prisma.paymentIntent.updateMany({ where: { id: intent.id, status: 'PROCESANDO' }, data: { status: 'CREADO' } });
            throw err;
          }
        }
      }
      res.json({ received: true });
    } catch (err) { sendErr(res, err); }
  });

  // Comprobante imprimible de un pago confirmado.
  app.get('/api/portal/payments/:id/receipt', authPortal, async (req, res) => {
    try {
      const { client } = await loadClient(req);
      const p = client && await prisma.paymentRecord.findFirst({ where: { id: req.params.id, clientId: client.id } });
      if (!p) return res.status(404).json({ error: 'Comprobante no encontrado.' });
      const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      res.type('html').send(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Comprobante ${esc(p.id)}</title>
<style>body{font-family:Arial,sans-serif;color:#0B132B;max-width:640px;margin:40px auto}h1{color:#1D4ED8}td{padding:6px 0;border-bottom:1px solid #e2e8f0}.h{font-size:11px;color:#475569;word-break:break-all}</style></head><body>
<h1>EWB — Comprobante de pago</h1><table width="100%">
<tr><td>Cliente</td><td>${esc(client.name)}</td></tr><tr><td>Plan</td><td>${esc(client.planName)}</td></tr>
<tr><td>Período</td><td>${esc(p.periodFrom)} a ${esc(p.periodTo)} (${p.monthsCovered} mes/es)</td></tr>
<tr><td>Monto</td><td><b>RD$ ${p.amountDop.toLocaleString('es-DO')}</b></td></tr><tr><td>Método</td><td>${esc(p.kind)}</td></tr>
<tr><td>Referencia</td><td>${esc(p.reference)}</td></tr><tr><td>Fecha</td><td>${new Date(p.createdAt).toLocaleString('es-DO')}</td></tr></table>
<p class="h">Sello SHA-256: ${esc(p.hash)}</p></body></html>`);
    } catch (err) { sendErr(res, err); }
  });
}
