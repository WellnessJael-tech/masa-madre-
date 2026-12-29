// Servidor/cloudRoutes.js — Telemetría Cloud: heartbeat de los sistemas de clientes (packages/titanium-agent),
// estado de capacidad/morosidad y llaves por sistema. Solo se guarda el HASH SHA-256 de cada llave.
import crypto from 'crypto';
import { evaluateBilling } from '../src/utils/teseoEngine.js';

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };
const SEVERITY = { OK: 0, ALERTA: 1, CRITICO: 2 };

/** OK < 80% · ALERTA 80–99% · CRITICO >= 100% (el peor entre usuarios y almacenamiento). */
export function capacityStatusOf(client, m) {
  const pcts = [];
  if (client.capacityLimit > 0) pcts.push((num(m.activeUsers) / client.capacityLimit) * 100);
  if (client.storageLimitMb > 0) pcts.push(((num(m.storageMb) + num(m.dbMb)) / client.storageLimitMb) * 100);
  const pct = pcts.length ? Math.round(Math.max(...pcts)) : 0;
  return { pct, status: pct >= 100 ? 'CRITICO' : pct >= 80 ? 'ALERTA' : 'OK' };
}

/** AL_DIA | AVISO | SUSPENDIDA — igual si pagó por mes o por adelantado; respeta los días de gracia. */
export function billingStatusOf(client, today = new Date()) {
  if (client.status === 'SUSPENSION') return 'SUSPENDIDA';
  if (!(client.monthlyFee > 0) || !client.paidThroughMonth) return 'AL_DIA';
  const ev = evaluateBilling(client, today);
  if (ev.state === 'SUSPENDIDO') return 'SUSPENDIDA';
  if (ev.state === 'EN_MORA') return ev.maxDaysLate > (client.graceDays ?? 5) ? 'AVISO' : 'AL_DIA';
  return 'AL_DIA';
}

export function registerCloudRoutes({ app, prisma, authenticateToken, addMessage, capacityAlertFor, rateLimit, sendErr }) {
  app.post('/api/cloud/heartbeat', rateLimit(240, 60000), async (req, res) => {
    try {
      const key = String(req.headers['x-titanium-key'] || '');
      if (!key) return res.status(401).json({ ok: false, error: 'Falta x-titanium-key.', code: 'KEY_MISSING' });
      const client = await prisma.client.findUnique({ where: { systemKeyHash: sha256(key) } });
      if (!client) return res.status(401).json({ ok: false, error: 'Llave inválida o regenerada.', code: 'KEY_INVALID' });

      const b = req.body || {};
      const metrics = { activeUsers: num(b.activeUsers), storageMb: num(b.storageMb), dbMb: num(b.dbMb), requestsCount: num(b.requestsCount), errorsCount: num(b.errorsCount), appVersion: String(b.appVersion || '').slice(0, 40), status: String(b.status || 'ok').slice(0, 20) };
      const cap = capacityStatusOf(client, metrics);
      const data = { lastHeartbeatAt: new Date(), lastMetrics: JSON.stringify(metrics) };
      if (client.cloudMode === 'AUTO') data.capacityUsage = Math.round(metrics.activeUsers); // en MANUAL el admin controla el uso

      // Alerta solo al CRUZAR de nivel (no en cada heartbeat). Al volver a OK se rearma.
      const prevSeverity = SEVERITY[client.capacityState] ?? 0;
      let alerted = false;
      if (cap.status !== client.capacityState) {
        data.capacityState = cap.status;
        if (SEVERITY[cap.status] > prevSeverity) {
          const fresh = { ...client, capacityUsage: data.capacityUsage ?? client.capacityUsage };
          const sug = (await capacityAlertFor({ ...fresh, capacityAlertPct: 1 }))?.suggestedPlan;
          const txt = `${cap.status === 'CRITICO' ? 'Capacidad superada' : 'Capacidad al ' + cap.pct + '%'} en ${client.name}: ${cap.pct}% del límite del plan.${sug ? ` Plan sugerido: ${sug.name} (+RD$ ${sug.diffDop}/mes). Puedes solicitar el upgrade desde tu portal.` : ''}`;
          await addMessage({ clientId: client.id, direction: 'EWB', kind: 'ALERTA', subject: `Alerta de capacidad (${cap.status})`, body: txt });
          alerted = true;
        }
      }
      await prisma.client.update({ where: { id: client.id }, data });

      const merged = { ...client, ...data };
      const upgrade = cap.status === 'OK' ? null : (await capacityAlertFor({ ...merged, capacityAlertPct: 1 }))?.suggestedPlan || null;
      const billingStatus = billingStatusOf(merged);
      res.json({
        ok: true, billingStatus, capacityStatus: cap.status, capacityPct: cap.pct,
        limits: { activeUsers: client.capacityLimit, storageMb: client.storageLimitMb },
        upgradeSuggested: upgrade, alerted,
        message: billingStatus === 'SUSPENDIDA' ? 'Servicio suspendido por impago. Regulariza tu pago en el portal.' : billingStatus === 'AVISO' ? 'Tienes un pago vencido. Regularízalo para evitar la suspensión.' : cap.status !== 'OK' ? `Capacidad al ${cap.pct}%: considera ampliar tu plan.` : ''
      });
    } catch (err) { sendErr(res, err); }
  });

  // Genera/regenera la llave del sistema. Se muestra UNA sola vez; en BD solo queda el hash.
  app.post('/api/admin/clients/:id/system-key', authenticateToken, async (req, res) => {
    try {
      if (req.user?.role !== 'ADMIN') return res.status(403).json({ error: 'Solo administradores.' });
      const key = `tk_${crypto.randomBytes(24).toString('hex')}`;
      await prisma.client.update({ where: { id: req.params.id }, data: { systemKeyHash: sha256(key), systemKeyHint: `…${key.slice(-4)}` } });
      res.json({ ok: true, key, hint: `…${key.slice(-4)}` });
    } catch (err) { sendErr(res, err, 400); }
  });
}
