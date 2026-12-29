// Servidor/paypalRoutes.js — Métodos de pago modulares (PaymentMethod) + PayPal Business opcional.
// Sin PAYPAL_* el servidor arranca igual: el botón de PayPal simplemente no se ofrece.
// Montos SIEMPRE calculados en el servidor (priceFor). PayPal no cobra en DOP: se convierte con PAYPAL_DOP_PER_USD.
import { priceFor } from './billingRoutes.js';

const base = () => (process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
const rate = () => Number(process.env.PAYPAL_DOP_PER_USD) || 0;
export const paypalConfigured = () => Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET && rate() > 0);
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const currency = () => (process.env.PAYPAL_CURRENCY || 'USD').toUpperCase();

async function accessToken() {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
  const r = await fetch(`${base()}/v1/oauth2/token`, { method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(12000) });
  const d = await r.json();
  if (!r.ok) throw new Error('PayPal: no se pudo autenticar.');
  return d.access_token;
}

const DEFAULT_METHODS = [
  { slug: 'transferencia', type: 'bank', label: 'Transferencia bancaria', instructions: 'Transfiere el monto exacto e indica tu código de pago y referencia. Confirmamos manualmente.', enabled: true, sortOrder: 0 },
  { slug: 'paypal', type: 'paypal', label: 'PayPal', instructions: 'Paga con tu cuenta PayPal o tarjeta.', enabled: false, sortOrder: 10 },
  { slug: 'enlace-de-pago', type: 'link', label: 'Enlace de pago', instructions: 'Pega aquí un link de cobro externo cuando lo uses.', enabled: false, sortOrder: 20 },
];

export async function ensurePaymentMethods(prisma) {
  for (const m of DEFAULT_METHODS) {
    await prisma.paymentMethod.upsert({ where: { slug: m.slug }, create: m, update: {} });
  }
}

/** Métodos visibles en /portal: solo enabled; PayPal únicamente si hay credenciales. */
export async function listEnabledMethods(prisma) {
  const rows = await prisma.paymentMethod.findMany({ where: { enabled: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }).catch(() => []);
  return rows
    .filter((m) => (m.type === 'paypal' ? paypalConfigured() : m.type === 'link' ? /^https?:\/\//i.test(m.paymentUrl) : true))
    .map((m) => ({ id: m.id, slug: m.slug, type: m.type, label: m.label, instructions: m.instructions, accountInfo: m.accountInfo, paymentUrl: m.type === 'link' ? m.paymentUrl : '' }));
}

export function registerPayPalRoutes({ app, prisma, authenticateToken, authPortal, portalAccount, confirmPaymentCore, rateLimit, sendErr }) {
  const isAdmin = (req, res, next) => (req.user?.role === 'ADMIN' ? next() : res.status(403).json({ error: 'Solo administradores.' }));
  const adminGuard = [authenticateToken, isAdmin];

  // ── ADMIN: CRUD de métodos de pago ──
  app.get('/api/admin/payment-methods', ...adminGuard, async (req, res) => {
    try { res.json({ ok: true, methods: await prisma.paymentMethod.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }), paypalConfigured: paypalConfigured() }); } catch (err) { sendErr(res, err); }
  });
  const clean = (b) => {
    const d = {};
    if (b.label !== undefined) d.label = String(b.label).trim().slice(0, 80);
    if (b.type !== undefined && ['bank', 'paypal', 'link', 'gateway'].includes(b.type)) d.type = b.type;
    if (b.instructions !== undefined) d.instructions = String(b.instructions).trim().slice(0, 1000);
    if (b.accountInfo !== undefined) d.accountInfo = String(b.accountInfo).trim().slice(0, 500);
    if (b.paymentUrl !== undefined) { const u = String(b.paymentUrl).trim(); d.paymentUrl = u && !/^https?:\/\//i.test(u) ? `https://${u}` : u; if (d.paymentUrl && !/^https?:\/\/\S+$/i.test(d.paymentUrl)) d.paymentUrl = ''; }
    if (b.enabled !== undefined) d.enabled = Boolean(b.enabled);
    if (b.sortOrder !== undefined) d.sortOrder = parseInt(b.sortOrder, 10) || 0;
    return d;
  };
  app.post('/api/admin/payment-methods', ...adminGuard, async (req, res) => {
    try {
      const d = clean(req.body || {});
      const slug = String(req.body?.slug || d.label || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
      if (!slug || !d.label) return res.status(400).json({ error: 'Nombre del método requerido.' });
      res.status(201).json({ ok: true, method: await prisma.paymentMethod.create({ data: { slug, ...d } }) });
    } catch (err) { sendErr(res, err, err.code === 'P2002' ? 409 : 500); }
  });
  app.put('/api/admin/payment-methods/:id', ...adminGuard, async (req, res) => {
    try { res.json({ ok: true, method: await prisma.paymentMethod.update({ where: { id: req.params.id }, data: clean(req.body || {}) }) }); } catch (err) { sendErr(res, err, 400); }
  });
  app.delete('/api/admin/payment-methods/:id', ...adminGuard, async (req, res) => {
    try { await prisma.paymentMethod.delete({ where: { id: req.params.id } }); res.json({ ok: true }); } catch (err) { sendErr(res, err, 400); }
  });

  // ── PORTAL: crear orden PayPal (monto fijado por el servidor) ──
  app.post('/api/portal/pay/paypal', authPortal, rateLimit(15, 600000), async (req, res) => {
    try {
      if (!paypalConfigured()) return res.status(503).json({ configured: false, error: 'PayPal no está habilitado. Usa transferencia bancaria.' });
      const method = await prisma.paymentMethod.findUnique({ where: { slug: 'paypal' } });
      if (!method?.enabled) return res.status(503).json({ configured: false, error: 'PayPal no está habilitado.' });
      const account = await portalAccount(req);
      const client = account?.clientId ? await prisma.client.findUnique({ where: { id: account.clientId } }) : null;
      if (!client || !['ACTIVO', 'SUSPENSION'].includes(client.status) || !(client.monthlyFee > 0)) return res.status(400).json({ error: 'No tienes un plan activo.' });
      const n = Number(req.body.months);
      const p = priceFor(client, Number.isInteger(n) ? n : undefined);
      if (!p.valid) return res.status(400).json({ error: `Elige entre ${p.minMonths} y ${p.maxMonths} meses.` });
      const usd = round2(p.totalDop / rate());
      if (!(usd > 0)) return res.status(400).json({ error: 'Monto inválido.' });
      const intent = await prisma.paymentIntent.create({ data: { clientId: client.id, amountDop: p.totalDop, moraDop: p.moraDop, months: p.months, provider: 'paypal' } });
      const appUrl = (process.env.APP_PUBLIC_URL || 'http://localhost:5173').replace(/\/$/, '');
      const token = await accessToken();
      const r = await fetch(`${base()}/v2/checkout/orders`, {
        method: 'POST', signal: AbortSignal.timeout(12000),
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': intent.id },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{ reference_id: intent.id, custom_id: intent.id, description: `${client.planName} — ${p.months} mes(es)`, amount: { currency_code: currency(), value: usd.toFixed(2) } }],
          payment_source: { paypal: { experience_context: { return_url: `${appUrl}/portal?pago=paypal`, cancel_url: `${appUrl}/portal?pago=cancelado`, user_action: 'PAY_NOW' } } },
        }),
      });
      const data = await r.json();
      if (!r.ok) { await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: 'FALLIDO' } }); return res.status(502).json({ error: `PayPal: ${data.message || 'no se pudo crear la orden.'}` }); }
      await prisma.paymentIntent.update({ where: { id: intent.id }, data: { providerRef: data.id } });
      const approve = (data.links || []).find((l) => ['payer-action', 'approve'].includes(l.rel))?.href;
      res.json({ ok: true, url: approve, totalDop: p.totalDop, usd, months: p.months });
    } catch (err) { sendErr(res, err); }
  });

  // Acredita un intento PayPal ya capturado y verificado. Reclamo atómico → idempotente.
  async function settle(intent, capture) {
    const claimed = (await prisma.paymentIntent.updateMany({ where: { id: intent.id, status: 'CREADO' }, data: { status: 'PROCESANDO' } })).count === 1;
    if (!claimed) return { ok: true, already: true };
    try {
      const paid = capture?.amount;
      if (!paid || paid.currency_code !== currency() || Math.abs(Number(paid.value) - round2(intent.amountDop / rate())) > 0.011) {
        await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: 'FALLIDO' } });
        console.error(`[paypal] Monto/moneda no coincide para ${intent.id}`);
        return { ok: false, error: 'El monto pagado no coincide.' };
      }
      const r = await confirmPaymentCore(intent.clientId, { amountDop: intent.amountDop, kind: intent.months > 1 ? 'ADELANTADO' : 'MENSUAL', months: intent.months, reference: `paypal:${capture.id}`, bank: 'PayPal' });
      await prisma.paymentIntent.update({ where: { id: intent.id }, data: { status: r.code === 200 ? 'PAGADO' : 'FALLIDO', paidAt: new Date() } });
      return { ok: r.code === 200, body: r.body };
    } catch (err) {
      await prisma.paymentIntent.updateMany({ where: { id: intent.id, status: 'PROCESANDO' }, data: { status: 'CREADO' } });
      throw err;
    }
  }

  // El cliente vuelve de PayPal con ?token=ORDER_ID → el portal llama aquí para capturar.
  app.post('/api/portal/pay/paypal/capture', authPortal, rateLimit(20, 600000), async (req, res) => {
    try {
      if (!paypalConfigured()) return res.status(503).json({ configured: false, error: 'PayPal no está habilitado.' });
      const account = await portalAccount(req);
      const orderId = String(req.body.orderId || '');
      const intent = await prisma.paymentIntent.findFirst({ where: { providerRef: orderId, provider: 'paypal', clientId: account?.clientId || '' } });
      if (!intent) return res.status(404).json({ error: 'Orden no encontrada.' });
      if (intent.status !== 'CREADO') return res.json({ ok: true, status: intent.status });
      const token = await accessToken();
      const r = await fetch(`${base()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, { method: 'POST', signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': `cap-${intent.id}` } });
      const data = await r.json();
      const capture = data?.purchase_units?.[0]?.payments?.captures?.[0];
      if (!r.ok || data.status !== 'COMPLETED' || !capture) return res.status(402).json({ error: 'El pago no se completó en PayPal.' });
      const out = await settle(intent, capture);
      res.status(out.ok ? 200 : 409).json(out.ok ? { ok: true, status: 'PAGADO' } : { error: out.error || 'No se pudo acreditar el pago.' });
    } catch (err) { sendErr(res, err); }
  });

  // Webhook (respaldo): verificación de firma con la API oficial de PayPal + PAYPAL_WEBHOOK_ID.
  app.post('/api/webhooks/paypal', async (req, res) => {
    try {
      if (!paypalConfigured() || !process.env.PAYPAL_WEBHOOK_ID) return res.status(503).json({ error: 'Webhook de PayPal no configurado.' });
      const h = req.headers;
      const token = await accessToken();
      const v = await fetch(`${base()}/v1/notifications/verify-webhook-signature`, {
        method: 'POST', signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ auth_algo: h['paypal-auth-algo'], cert_url: h['paypal-cert-url'], transmission_id: h['paypal-transmission-id'], transmission_sig: h['paypal-transmission-sig'], transmission_time: h['paypal-transmission-time'], webhook_id: process.env.PAYPAL_WEBHOOK_ID, webhook_event: req.body }),
      });
      const verdict = await v.json();
      if (!v.ok || verdict.verification_status !== 'SUCCESS') return res.status(400).json({ error: 'Firma inválida' });
      const ev = req.body;
      if (ev.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
        const orderId = ev.resource?.supplementary_data?.related_ids?.order_id;
        const intent = orderId ? await prisma.paymentIntent.findFirst({ where: { providerRef: orderId, provider: 'paypal' } }) : null;
        if (intent) await settle(intent, ev.resource);
      }
      res.json({ received: true });
    } catch (err) { sendErr(res, err); }
  });
}
