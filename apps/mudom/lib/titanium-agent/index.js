// packages/titanium-agent/index.js — autocontenido, sin dependencias (fetch nativo, Node 18+).
// Reporta métricas a Titanium (POST /api/cloud/heartbeat). NUNCA tumba la app: todo error se traga en silencio.
//
// Variables: TITANIUM_URL (https://api.tu-titanium.com), TITANIUM_SYSTEM_KEY (tk_…), HEARTBEAT_INTERVAL_MIN (def. 5).

const state = {
  last: null, // última respuesta: { billingStatus, capacityStatus, limits, upgradeSuggested, message }
  lastOkAt: null,
  counters: { requests: 0, errors: 0 },
  getMetrics: null,
  timer: null,
};

const cfg = () => ({
  url: String(process.env.TITANIUM_URL || '').replace(/\/$/, ''),
  key: process.env.TITANIUM_SYSTEM_KEY || '',
  everyMs: Math.max(1, Number(process.env.HEARTBEAT_INTERVAL_MIN) || 5) * 60 * 1000,
});

/** Último estado conocido (caché). Si Titanium cae, se conserva el último valor bueno. */
export const getStatus = () => ({ ...(state.last || { billingStatus: 'AL_DIA', capacityStatus: 'OK', limits: {}, message: '' }), lastOkAt: state.lastOkAt });
export const isSuspended = () => state.last?.billingStatus === 'SUSPENDIDA';

/** Registra una función que devuelve métricas propias: () => ({ activeUsers, storageMb, dbMb, appVersion, status, ...extra }). */
export function setMetricsProvider(fn) { state.getMetrics = fn; }

/** Contadores básicos (los usa el middleware; también puedes llamarlos a mano). */
export const countRequest = () => { state.counters.requests += 1; };
export const countError = () => { state.counters.errors += 1; };

export async function sendHeartbeat(extra = {}) {
  const { url, key } = cfg();
  if (!url || !key) return null; // sin configurar: no hace nada
  try {
    const provided = state.getMetrics ? await state.getMetrics() : {};
    const body = { requestsCount: state.counters.requests, errorsCount: state.counters.errors, status: 'ok', ...provided, ...extra };
    const res = await fetch(`${url}/api/cloud/heartbeat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-titanium-key': key },
      body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      state.last = data; state.lastOkAt = new Date().toISOString();
      state.counters = { requests: 0, errors: 0 }; // los contadores son por intervalo
      return data;
    }
  } catch { /* Titanium caído o sin red: se ignora */ }
  return null;
}

/** Inicia el reporte periódico. Idempotente. */
export function startAgent({ getMetrics } = {}) {
  if (getMetrics) state.getMetrics = getMetrics;
  if (state.timer || !cfg().url || !cfg().key) return false;
  sendHeartbeat();
  state.timer = setInterval(sendHeartbeat, cfg().everyMs);
  state.timer.unref?.();
  return true;
}
export function stopAgent() { if (state.timer) clearInterval(state.timer); state.timer = null; }

/**
 * Middleware Express opcional.
 * - Cuenta peticiones/errores para el heartbeat.
 * - Añade cabeceras X-Titanium-Billing / X-Titanium-Capacity / X-Titanium-Message.
 * - Si billingStatus === 'SUSPENDIDA': modo solo lectura (bloquea POST/PUT/PATCH/DELETE con 402),
 *   salvo rutas de salud/pago/auth (opción `allow`).
 */
export function titaniumMiddleware({ allow = [/^\/health/, /^\/api\/health/, /^\/api\/(pay|payments|billing|portal)/, /^\/api\/auth/] } = {}) {
  return (req, res, next) => {
    countRequest();
    res.on('finish', () => { if (res.statusCode >= 500) countError(); });
    const s = getStatus();
    res.setHeader('X-Titanium-Billing', s.billingStatus);
    res.setHeader('X-Titanium-Capacity', s.capacityStatus);
    if (s.message) res.setHeader('X-Titanium-Message', encodeURIComponent(s.message).slice(0, 300));
    const write = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (isSuspended() && write && !allow.some((r) => r.test(req.path))) {
      return res.status(402).json({ error: 'Servicio en modo solo lectura por pago pendiente.', code: 'SERVICE_SUSPENDED', message: s.message });
    }
    next();
  };
}
