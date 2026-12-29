// src/components/modules/AdminOperaciones.jsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Plus, ShieldCheck, Inbox, Send, Sliders } from 'lucide-react';
import { titaniumApi } from '../../services/titaniumApi';

const getToken = () => localStorage.getItem('titanium_jwt_token');
const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;

const PLAN_TONES = {
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  primary: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  neutral: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
  accent: 'bg-violet-500/15 text-violet-300 border-violet-500/40'
};
const SEMAFORO = {
  AL_DIA: { label: 'Al día', dot: 'bg-emerald-400' },
  ADELANTADO: { label: 'Adelantado', dot: 'bg-sky-400' },
  EN_MORA: { label: 'En Mora', dot: 'bg-amber-400' },
  SUSPENDIDO: { label: 'Suspendido', dot: 'bg-rose-500' },
  LEAD: { label: 'Lead', dot: 'bg-slate-400' }
};
const FILTERS = [
  ['TODOS', 'Todos'], ['AL_DIA', 'Al día'], ['ADELANTADO', 'Adelantado'],
  ['EN_MORA', 'En Mora'], ['SUSPENDIDO', 'Suspendido'], ['CAIDA', 'Caída detectada'], ['LEAD', 'Leads']
];

const semaforoOf = (c) => (c.status === 'EN_VALIDACION' ? 'LEAD' : c.billing?.state || 'LEAD');

function parseTransfer(body) {
  try { return JSON.parse(body || '{}') || {}; } catch { return {}; }
}

function policyBadge(c) {
  if (Number(c.suspendAfterDays) > 0) return `${c.suspendAfterDays} días (estricto)`;
  return `${Number(c.suspendAfterMonths) > 0 ? c.suspendAfterMonths : 3} mes(es)`;
}

function useAdminData() {
  const [state, setState] = useState({ summary: null, clients: [], error: null, loading: true });
  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return setState((s) => ({ ...s, loading: false, error: 'Inicia sesión como administrador.' }));
    try {
      const [summary, clients] = await Promise.all([titaniumApi.adminSummary(token), titaniumApi.adminClients(token)]);
      setState({ summary, clients: clients.clients, error: null, loading: false });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);
  return { ...state, reload: load };
}

const Pill = ({ tone = 'neutral', children }) => (
  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${PLAN_TONES[tone] || PLAN_TONES.neutral}`}>
    {children}
  </span>
);

const inputCls = 'w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500';

export const ResumenCobros = () => {
  const { summary, error, reload } = useAdminData();
  const [reply, setReply] = useState({});
  const [msg, setMsg] = useState(null);

  if (error) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">Cobranza: {error}</div>;
  if (!summary) return null;
  const { billing, semaforo, provisionDop, pendingMessages, alerts } = summary;

  const answer = async (m) => {
    const body = (reply[m.id] || '').trim();
    if (!body || !m.clientId) return;
    try {
      await titaniumApi.replyMessage(getToken(), { clientId: m.clientId, subject: `Re: ${m.subject}`, body });
      setReply((r) => ({ ...r, [m.id]: '' }));
      setMsg('Respuesta enviada.');
      reload();
    } catch (err) { setMsg(err.message); }
  };

  const confirmTransfer = async (m) => {
    const d = parseTransfer(m.body);
    if (!m.clientId || !(Number(d.amount) > 0)) return setMsg('La transferencia no trae un monto válido.');
    try {
      await titaniumApi.confirmPayment(getToken(), {
        clientId: m.clientId,
        amountDop: Number(d.amount),
        kind: 'TRANSFERENCIA',
        months: d.months ? Number(d.months) : undefined,
        reference: d.reference || '',
        bank: d.bank || '',
        messageId: m.id
      });
      setMsg(`Transferencia ${d.reference || ''} confirmada y aplicada.`);
      reload();
    } catch (err) { setMsg(err.message); }
  };

  const approveUpgradeReq = async (m) => {
    let d = {};
    try { d = JSON.parse(m.body); } catch { /* texto libre */ }
    if (!m.clientId || !d.planName || !(d.monthlyDop > 0)) return setMsg('La solicitud no indica plan; usa Servicios Cloud para asignarlo.');
    try {
      const r = await titaniumApi.approveUpgrade(getToken(), m.clientId, { planName: d.planName, monthlyFee: d.monthlyDop, messageId: m.id });
      setMsg(`Upgrade a ${d.planName} aprobado: aplica desde ${r.appliesFrom}.`);
      reload();
    } catch (err) { setMsg(err.message); }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Ingresos reales (mes)', dop(billing.collectedDop), 'text-emerald-300'],
          ['Pendiente de cobro', dop(billing.pendingDop), 'text-amber-300'],
          ['Facturación esperada/mes', dop(billing.expectedMonthlyDop), 'text-sky-300'],
          ['Provisión doble sueldo (8.33%)', dop(provisionDop.month), 'text-violet-300']
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
            <p className={`mt-1 text-lg font-extrabold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries({ ...SEMAFORO, CAIDA: { label: 'Caída detectada', dot: 'bg-red-500' } }).map(([k, v]) => (
          <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200">
            <i className={`h-2 w-2 rounded-full ${v.dot}`} /> {v.label}: <b>{semaforo[k] ?? 0}</b>
          </span>
        ))}
      </div>

      {alerts.length > 0 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          <b>Alertas Sentinel:</b> {alerts.slice(0, 4).map((a) => `${a.type} · ${a.client}`).join('  |  ')}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-white"><Inbox className="h-4 w-4 text-sky-400" /> Bandeja de solicitudes pendientes ({pendingMessages.length})</h3>
        {msg && <p className="mb-2 text-[11px] text-sky-300">{msg}</p>}
        {pendingMessages.length === 0 && <p className="text-xs text-slate-500">Sin solicitudes pendientes.</p>}
        <ul className="space-y-2">
          {pendingMessages.map((m) => {
            const tr = m.kind === 'TRANSFERENCIA' ? parseTransfer(m.body) : null;
            return (
              <li key={m.id} className="rounded-lg border border-slate-800 p-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Pill tone={m.tag === 'LEAD' ? 'neutral' : 'success'}>{m.tag === 'LEAD' ? 'LEAD' : 'CLIENTE OFICIAL'}</Pill>
                  {m.product && <Pill tone="primary">{m.product}</Pill>}
                  <b className="text-slate-100">{m.client}</b>
                  <span className="text-slate-400">{m.subject}</span>
                </div>
                {tr && (
                  <div className="flex flex-wrap gap-3 rounded-md bg-slate-950 border border-emerald-500/25 px-2.5 py-1.5 text-[11px] text-slate-200 font-mono">
                    <span>Monto: <b className="text-emerald-300">{dop(tr.amount)}</b></span>
                    {tr.months && <span>Meses: <b>{tr.months}</b></span>}
                    {tr.reference && <span>Ref: <b>{tr.reference}</b></span>}
                    {tr.bank && <span>Banco: <b>{tr.bank}</b></span>}
                    {tr.periodTo && <span>Hasta: <b>{tr.periodTo}</b></span>}
                  </div>
                )}
                <div className="flex gap-2">
                  <input className={inputCls} placeholder="Responder…" value={reply[m.id] || ''} onChange={(e) => setReply((r) => ({ ...r, [m.id]: e.target.value }))} />
                  <button type="button" onClick={() => answer(m)} className="rounded-md bg-sky-600 px-2 text-white" aria-label="Enviar respuesta"><Send className="h-3.5 w-3.5" /></button>
                  {m.kind === 'MEJORA' && <button type="button" onClick={() => approveUpgradeReq(m)} className="rounded-md bg-emerald-600 px-2 text-[11px] font-bold text-white">Aprobar upgrade</button>}
                {m.kind === 'TRANSFERENCIA' && <button type="button" onClick={() => confirmTransfer(m)} className="rounded-md bg-emerald-600 px-2.5 text-[11px] font-bold text-white whitespace-nowrap">Confirmar pago</button>}
                  <button type="button" onClick={async () => { await titaniumApi.markMessageHandled(getToken(), m.id); reload(); }} className="rounded-md border border-slate-700 px-2 text-[11px] text-slate-300">Atendido</button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

const EMPTY_CLIENT = {
  name: '', url: '', dbEngine: 'PostgreSQL 16', planName: 'Plan Fundador',
  planColor: 'success', billingDay: 5, monthlyFee: 5000, accountEmail: '',
  suspendAfterMonths: 3, suspendAfterDays: ''
};

export const SemaforoClientes = () => {
  const { summary, clients, error, reload } = useAdminData();
  const [filter, setFilter] = useState('TODOS');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [paying, setPaying] = useState(null);
  const [pay, setPay] = useState({ kind: 'MENSUAL', amountDop: '', months: '', reference: '' });
  const [policyEdit, setPolicyEdit] = useState(null);
  const [policyForm, setPolicyForm] = useState({ suspendAfterMonths: 3, suspendAfterDays: '' });
  const [note, setNote] = useState(null);

  const rows = useMemo(
    () => clients.filter((c) => (filter === 'TODOS' ? true : filter === 'CAIDA' ? c.isDown : semaforoOf(c) === filter)),
    [clients, filter]
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const createClient = async (e) => {
    e.preventDefault();
    try {
      const res = await titaniumApi.createClientQuick(getToken(), {
        name: form.name, url: form.url, dbEngine: form.dbEngine,
        planName: form.planName, planColor: form.planColor,
        billingDay: Number(form.billingDay), monthlyFee: Number(form.monthlyFee),
        accountEmail: form.accountEmail
      });
      const cid = res?.client?.id;
      if (cid && (Number(form.suspendAfterMonths) !== 3 || String(form.suspendAfterDays).trim() !== '')) {
        await titaniumApi.updateClientBillingPolicy(getToken(), cid, {
          suspendAfterMonths: Number(form.suspendAfterMonths) || 3,
          suspendAfterDays: String(form.suspendAfterDays).trim() ? Number(form.suspendAfterDays) : null
        });
      }
      setForm(EMPTY_CLIENT); setAdding(false); setNote({ ok: true, text: 'Cliente creado.' }); reload();
    } catch (err) { setNote({ ok: false, text: err.message }); }
  };

  const openPay = (c) => {
    setPolicyEdit(null);
    setPaying(c.id);
    setPay({ kind: 'MENSUAL', amountDop: c.billing?.reactivationDop > 0 ? c.billing.reactivationDop : c.monthlyFee, months: '', reference: '' });
  };

  const openPolicy = (c) => {
    setPaying(null);
    setPolicyEdit(c.id);
    setPolicyForm({
      suspendAfterMonths: Number(c.suspendAfterMonths) > 0 ? c.suspendAfterMonths : 3,
      suspendAfterDays: Number(c.suspendAfterDays) > 0 ? String(c.suspendAfterDays) : ''
    });
  };

  const savePolicy = async (e) => {
    e.preventDefault();
    try {
      await titaniumApi.updateClientBillingPolicy(getToken(), policyEdit, {
        suspendAfterMonths: Number(policyForm.suspendAfterMonths) || 3,
        suspendAfterDays: String(policyForm.suspendAfterDays).trim() ? Number(policyForm.suspendAfterDays) : null
      });
      setPolicyEdit(null);
      setNote({ ok: true, text: 'Regla de corte actualizada.' });
      reload();
    } catch (err) { setNote({ ok: false, text: err.message }); }
  };

  const confirmPay = async (e) => {
    e.preventDefault();
    try {
      await titaniumApi.confirmPayment(getToken(), { clientId: paying, ...pay, amountDop: Number(pay.amountDop), months: pay.months ? Number(pay.months) : undefined });
      setPaying(null); setNote({ ok: true, text: 'Pago registrado en el libro inmutable.' }); reload();
    } catch (err) { setNote({ ok: false, text: err.message }); }
  };

  if (error) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">Semáforo de clientes: {error}</div>;

  const count = (k) => (k === 'TODOS' ? clients.length : summary?.semaforo?.[k] ?? 0);

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-4" aria-label="Semáforo de clientes">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-white">Semáforo de Clientes</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              const r = await titaniumApi.runTeseoCycle(getToken());
              const wa = r.summary.whatsappQueued ? `, ${r.summary.whatsappQueued} WhatsApp en cola` : '';
              setNote({ ok: true, text: `Ciclo Teseo: ${r.summary.reminders} recordatorios, ${r.summary.mora} mora, ${r.summary.suspended} suspendidos${wa}.` });
              reload();
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-200"
          >
            <RefreshCw className="h-3 w-3" /> Ciclo Teseo
          </button>
          <button type="button" onClick={async () => { const r = await titaniumApi.verifyLedger(getToken()); setNote({ ok: r.ok, text: r.ok ? `Libro íntegro (${r.checked} registros).` : `Libro alterado en ${r.brokenAt}` }); }} className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-200"><ShieldCheck className="h-3 w-3" /> Verificar libro</button>
          <button type="button" onClick={() => setAdding((v) => !v)} className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-1 text-[11px] font-bold text-white"><Plus className="h-3 w-3" /> Alta rápida</button>
        </div>
      </div>

      {note && <p role="status" className={`mt-2 text-[11px] ${note.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{note.text}</p>}

      {adding && (
        <form onSubmit={createClient} className="mt-3 grid gap-2 rounded-lg border border-slate-800 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <input required className={inputCls} placeholder="Nombre del cliente" value={form.name} onChange={set('name')} />
          <input className={inputCls} placeholder="URL (https://…)" value={form.url} onChange={set('url')} />
          <select className={inputCls} value={form.dbEngine} onChange={set('dbEngine')}>
            {['PostgreSQL 16', 'MySQL 8', 'MongoDB 7', 'SQLite'].map((d) => <option key={d}>{d}</option>)}
          </select>
          <input className={inputCls} placeholder="Plan" value={form.planName} onChange={set('planName')} />
          <select className={inputCls} value={form.planColor} onChange={set('planColor')}>
            {[['success', 'Verde'], ['primary', 'Azul'], ['neutral', 'Gris'], ['accent', 'Violeta']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <input type="number" min="1" max="31" className={inputCls} placeholder="Día de corte" value={form.billingDay} onChange={set('billingDay')} />
          <input type="number" min="0" className={inputCls} placeholder="Mensualidad RD$" value={form.monthlyFee} onChange={set('monthlyFee')} />
          <input type="number" min="1" max="12" className={inputCls} placeholder="Corte meses (3)" value={form.suspendAfterMonths} onChange={set('suspendAfterMonths')} />
          <input type="number" min="1" max="365" className={inputCls} placeholder="Corte días estricto (opc.)" value={form.suspendAfterDays} onChange={set('suspendAfterDays')} />
          <input type="email" className={inputCls} placeholder="Correo portal (opcional)" value={form.accountEmail} onChange={set('accountEmail')} />
          <button type="submit" className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white sm:col-span-2 lg:col-span-5">Crear cliente</button>
        </form>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${filter === k ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-slate-700 text-slate-300'}`}>
            {label} ({count(k)})
          </button>
        ))}
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-[11px]">
          <thead className="text-slate-400"><tr>{['Cliente', 'Plan', 'Corte', 'Regla', 'Pagado hasta', 'Estado', 'Saldo + mora', ''].map((h) => <th key={h} className="px-2 py-1.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="px-2 py-4 text-center text-slate-500">Sin clientes en este filtro. Usa “Alta rápida” para registrar el primero.</td></tr>}
            {rows.map((c) => {
              const sem = SEMAFORO[semaforoOf(c)] || SEMAFORO.LEAD;
              return (
                <React.Fragment key={c.id}>
                  <tr className="border-t border-slate-800 text-slate-200">
                    <td className="px-2 py-2"><b>{c.name}</b><br /><span className="text-slate-500">{c.url || c.dbEngine}</span></td>
                    <td className="px-2 py-2"><Pill tone={c.planColor}>{c.planName}</Pill></td>
                    <td className="px-2 py-2">Día {c.billingDay}</td>
                    <td className="px-2 py-2 text-slate-300">{policyBadge(c)}</td>
                    <td className="px-2 py-2">{c.paidThroughMonth || '—'}</td>
                    <td className="px-2 py-2">
                      <span className="inline-flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full ${sem.dot}`} />{sem.label}</span>
                      {c.isDown && <span className="ml-2 rounded bg-red-500/20 px-1.5 text-red-300">CAÍDA</span>}
                    </td>
                    <td className="px-2 py-2">{c.billing ? dop(c.billing.reactivationDop) : '—'}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap space-x-1.5">
                      <button type="button" onClick={() => openPolicy(c)} className="inline-flex items-center gap-1 rounded-md border border-slate-600 px-2 py-1 text-slate-200 hover:border-sky-400">
                        <Sliders className="h-3 w-3" /> Regla
                      </button>
                      {c.monthlyFee > 0 && <button type="button" onClick={() => openPay(c)} className="rounded-md border border-emerald-500/50 px-2 py-1 text-emerald-300">Registrar pago</button>}
                    </td>
                  </tr>
                  {policyEdit === c.id && (
                    <tr><td colSpan={8} className="bg-slate-950 px-2 py-2">
                      <form onSubmit={savePolicy} className="flex flex-wrap items-center gap-2">
                        <span className="text-slate-400">Corte por meses (1–12):</span>
                        <input required type="number" min="1" max="12" className={`${inputCls} w-20`} value={policyForm.suspendAfterMonths} onChange={(e) => setPolicyForm((p) => ({ ...p, suspendAfterMonths: e.target.value }))} />
                        <span className="text-slate-400">o corte estricto por días (vacío = usar meses):</span>
                        <input type="number" min="1" max="365" className={`${inputCls} w-24`} placeholder="Ej. 10" value={policyForm.suspendAfterDays} onChange={(e) => setPolicyForm((p) => ({ ...p, suspendAfterDays: e.target.value }))} />
                        <button type="submit" className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-bold text-white">Guardar regla</button>
                        <button type="button" onClick={() => setPolicyEdit(null)} className="rounded-md border border-slate-700 px-2 py-1 text-slate-300">×</button>
                      </form>
                    </td></tr>
                  )}
                  {paying === c.id && (
                    <tr><td colSpan={8} className="bg-slate-950 px-2 py-2">
                      <form onSubmit={confirmPay} className="grid gap-2 sm:grid-cols-5">
                        <select className={inputCls} value={pay.kind} onChange={(e) => setPay((p) => ({ ...p, kind: e.target.value }))}>
                          <option value="MENSUAL">Mensual</option><option value="ADELANTADO">Adelantado</option><option value="TRANSFERENCIA">Transferencia</option>
                        </select>
                        <input required type="number" min="1" className={inputCls} placeholder="Monto RD$" value={pay.amountDop} onChange={(e) => setPay((p) => ({ ...p, amountDop: e.target.value }))} />
                        <input type="number" min="1" className={inputCls} placeholder="Meses (opcional)" value={pay.months} onChange={(e) => setPay((p) => ({ ...p, months: e.target.value }))} />
                        <input className={inputCls} placeholder="Referencia" value={pay.reference} onChange={(e) => setPay((p) => ({ ...p, reference: e.target.value }))} />
                        <div className="flex gap-2"><button type="submit" className="flex-1 rounded-md bg-emerald-600 text-xs font-bold text-white">Confirmar</button><button type="button" onClick={() => setPaying(null)} className="rounded-md border border-slate-700 px-2 text-slate-300">×</button></div>
                      </form>
                    </td></tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export const BackupLogPanel = () => {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    const token = getToken();
    if (!token) return undefined;
    let alive = true;
    const pull = () => titaniumApi.backupLogs(token).then((r) => alive && setLogs(r.logs)).catch((e) => alive && setError(e.message));
    pull();
    const t = setInterval(pull, 60000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return (
    <section className="max-h-56 shrink-0 overflow-auto border-b border-slate-800 bg-slate-900/60 p-3" aria-label="Respaldos Fortress">
      <h3 className="mb-2 text-xs font-bold text-white">Respaldos cifrados (Fortress · AES-256-GCM)</h3>
      {error && <p className="text-[11px] text-rose-300">{error}</p>}
      <table className="w-full text-left text-[11px] text-slate-200">
        <thead className="text-slate-400"><tr>{['Fecha', 'Hora', 'Destino', 'Motor', 'Plan', 'Tamaño', 'Estado'].map((h) => <th key={h} className="px-2 py-1 font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {logs.length === 0 && <tr><td colSpan={7} className="px-2 py-3 text-slate-500">Aún no hay respaldos registrados. El servicio fortress los reporta automáticamente.</td></tr>}
          {logs.map((l) => {
            const d = new Date(l.createdAt);
            return (
              <tr key={l.id} className="border-t border-slate-800">
                <td className="px-2 py-1">{d.toLocaleDateString('es-DO')}</td><td className="px-2 py-1">{d.toLocaleTimeString('es-DO')}</td>
                <td className="px-2 py-1">{l.target}</td><td className="px-2 py-1">{l.engine}</td><td className="px-2 py-1">{l.plan}</td>
                <td className="px-2 py-1">{fmtSize(l.sizeBytes)}</td><td className="px-2 py-1">{l.status}{l.encrypted ? ' · cifrado' : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};