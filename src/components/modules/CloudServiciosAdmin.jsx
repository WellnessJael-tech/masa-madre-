// src/components/modules/CloudServiciosAdmin.jsx
// Servicios Cloud por cliente/empresa: plan, mensualidad, corte, pausa, descuento por adelanto,
// capacidad (alertas de upgrade) y varias empresas bajo una misma cuenta.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Cloud, Plus, Trash2, Save, Pause, Play, AlertTriangle } from 'lucide-react';
import { titaniumApi } from '../../services/titaniumApi';

const getToken = () => localStorage.getItem('titanium_jwt_token');
const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;
const inputCls = 'w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500';
const btn = 'inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40';
const Field = ({ label, children }) => <label className="space-y-1 block"><span className="text-[10px] uppercase tracking-wide text-slate-500">{label}</span>{children}</label>;

function toForm(c) {
  return {
    planName: c.planName || '', planColor: c.planColor || 'primary', monthlyFee: c.monthlyFee ?? 0, billingDay: c.billingDay ?? 5,
    paidThroughMonth: c.paidThroughMonth || '', paymentMethod: c.paymentMethod || 'AMBOS', status: c.status,
    advanceDiscountMonths: c.advanceDiscountMonths ?? 0, advanceDiscountPct: c.advanceDiscountPct ?? 0,
    storageLimitMb: c.storageLimitMb ?? 0, graceDays: c.graceDays ?? 5, cloudMode: c.cloudMode || 'MANUAL',
    cloudProvider: c.cloudProvider || '', providerCostDop: c.providerCostDop ?? 0, providerNotes: c.providerNotes || '',
    capacityMetric: c.capacityMetric || 'Usuarios simultáneos', capacityLimit: c.capacityLimit ?? 0, capacityUsage: c.capacityUsage ?? 0, capacityAlertPct: c.capacityAlertPct ?? 80,
    services: (c.subscriptions || []).map((s) => ({ name: s.name, monthlyDop: s.monthlyDop, status: s.status })),
  };
}

export const CloudServiciosAdmin = () => {
  const [data, setData] = useState({ clients: [], accounts: [] });
  const [error, setError] = useState('');
  const [note, setNote] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(null);
  const [newCo, setNewCo] = useState({ accountId: '', name: '' });
  const [open, setOpen] = useState(false);
  const [newKey, setNewKey] = useState('');

  const load = useCallback(async () => {
    try { setData(await titaniumApi.adminCloud(getToken())); setError(''); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) load();
  }, [open, load]);

  const selected = useMemo(() => data.clients.find((c) => c.id === selectedId), [data.clients, selectedId]);
  const alerts = data.clients.filter((c) => c.capacityAlert);
  const pick = (c) => { setSelectedId(c.id); setForm(toForm(c)); setNote(null); };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (patch = {}) => {
    try {
      const payload = { ...form, ...patch, monthlyFee: Number(form.monthlyFee), paidThroughMonth: form.paidThroughMonth || undefined };
      await titaniumApi.updateClientCloud(getToken(), selectedId, payload);
      setNote({ ok: true, text: 'Guardado. El ciclo Teseo usará estos datos en su próxima corrida.' });
      await load();
      if (patch.status) setForm((f) => ({ ...f, status: patch.status }));
    } catch (e) { setNote({ ok: false, text: e.message }); }
  };
  const addCompany = async (e) => {
    e.preventDefault();
    try { await titaniumApi.createCompany(getToken(), newCo.accountId, { name: newCo.name }); setNewCo({ accountId: '', name: '' }); setNote({ ok: true, text: 'Empresa creada bajo la cuenta. Ya aparece en el selector del portal del cliente.' }); load(); } catch (err) { setNote({ ok: false, text: err.message }); }
  };
  const regenKey = async () => {
    if (!window.confirm('Se invalida la llave anterior: el sistema dejará de reportar hasta que pegues la nueva. ¿Continuar?')) return;
    try { const r = await titaniumApi.regenerateSystemKey(getToken(), selectedId); setNewKey(r.key); await load(); } catch (e) { setNote({ ok: false, text: e.message }); }
  };
  const approve = async (c) => {
    const p = c.capacityAlert?.suggestedPlan;
    if (!p) return;
    try { const r = await titaniumApi.approveUpgrade(getToken(), c.id, { planName: p.name, monthlyFee: p.monthlyDop }); setNote({ ok: true, text: `Upgrade a ${p.name} aprobado para el ciclo ${r.appliesFrom}.` }); load(); } catch (err) { setNote({ ok: false, text: err.message }); }
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900" aria-label="Servicios cloud por cliente">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between gap-2 p-4 text-left">
        <span className="flex items-center gap-2 text-sm font-extrabold text-white"><Cloud className="h-4 w-4 text-sky-400" /> Servicios Cloud, empresas y capacidad</span>
        <span className="text-[11px] text-slate-400">{open ? 'Ocultar' : 'Abrir'}{alerts.length > 0 && <b className="ml-2 text-amber-300">{alerts.length} alerta(s)</b>}</span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-800 p-4">
          {error && <p className="text-[11px] text-rose-300">{error}</p>}
          {note && <p role="status" className={`text-[11px] ${note.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{note.text}</p>}

          {alerts.length > 0 && (
            <ul className="space-y-1.5">
              {alerts.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-100">
                  <AlertTriangle className="h-3.5 w-3.5" /> <b>{c.name}</b> · {c.capacityAlert.metric} {c.capacityAlert.pct}% ({c.capacityAlert.usage}/{c.capacityAlert.limit}) · riesgo {c.capacityAlert.risk}
                  {c.capacityAlert.suggestedPlan && <span>· sugerido {c.capacityAlert.suggestedPlan.name} (+{dop(c.capacityAlert.suggestedPlan.diffDop)}/mes)</span>}
                  {c.capacityAlert.approvedNext ? <b className="text-emerald-300">· aprobado desde {c.capacityAlert.approvedNext.from}</b>
                    : c.capacityAlert.suggestedPlan && <button type="button" className={btn} onClick={() => approve(c)}>Aprobar para próximo ciclo</button>}
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
            <div className="space-y-3">
              <ul className="max-h-80 divide-y divide-slate-800 overflow-y-auto rounded-lg border border-slate-800">
                {data.clients.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => pick(c)} className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-800/60 ${selectedId === c.id ? 'bg-slate-800' : ''}`}>
                      <span className="min-w-0"><b className="flex items-center gap-1.5 truncate text-slate-100"><i title={c.hasSystemKey ? (c.online ? 'ONLINE' : 'OFFLINE') : 'Sin agente'} className={`h-2 w-2 shrink-0 rounded-full ${!c.hasSystemKey ? 'bg-slate-600' : c.online ? 'bg-emerald-400' : 'bg-rose-500'}`} />{c.name}</b><span className="text-[10px] text-slate-500">{c.owner?.email || 'sin cuenta'} · {c.planName}</span></span>
                      <span className="shrink-0 text-right text-[10px] text-slate-400">{dop(c.monthlyFee)}{c.providerCostDop > 0 && <b className={c.marginDop <= 0 ? ' text-rose-300' : ' text-emerald-300'}> · margen {dop(c.marginDop)}</b>}<br />{c.status}</span>
                    </button>
                  </li>
                ))}
                {data.clients.length === 0 && <li className="p-3 text-xs text-slate-500">Sin clientes.</li>}
              </ul>
              <form onSubmit={addCompany} className="space-y-2 rounded-lg border border-slate-800 p-3">
                <p className="text-[11px] font-bold text-slate-200">Agregar otra empresa a una cuenta</p>
                <select required className={inputCls} value={newCo.accountId} onChange={(e) => setNewCo({ ...newCo, accountId: e.target.value })}>
                  <option value="">Cuenta del cliente…</option>
                  {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.email} — {a.name}</option>)}
                </select>
                <input required className={inputCls} placeholder="Nombre de la empresa" value={newCo.name} onChange={(e) => setNewCo({ ...newCo, name: e.target.value })} />
                <button type="submit" className={btn}><Plus className="h-3 w-3" /> Crear empresa</button>
              </form>
            </div>

            {form && selected ? (
              <div className="space-y-3 rounded-lg border border-slate-800 p-3">
                <h3 className="text-xs font-extrabold text-white">{selected.name}</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Field label="Plan"><input className={inputCls} value={form.planName} onChange={set('planName')} /></Field>
                  <Field label="Mensualidad RD$"><input type="number" min="0" className={inputCls} value={form.monthlyFee} onChange={set('monthlyFee')} /></Field>
                  <Field label="Día de corte"><input type="number" min="1" max="31" className={inputCls} value={form.billingDay} onChange={set('billingDay')} /></Field>
                  <Field label="Pagado hasta (YYYY-MM)"><input className={inputCls} placeholder="2027-01" value={form.paidThroughMonth} onChange={set('paidThroughMonth')} /></Field>
                  <Field label="Método de pago"><select className={inputCls} value={form.paymentMethod} onChange={set('paymentMethod')}><option value="AMBOS">Tarjeta y transferencia</option><option value="TARJETA">Solo tarjeta</option><option value="TRANSFERENCIA">Solo transferencia</option></select></Field>
                  <Field label="Estado"><select className={inputCls} value={form.status} onChange={set('status')}><option value="ACTIVO">Activo</option><option value="SUSPENSION">Pausado / suspendido</option><option value="EN_VALIDACION">En validación</option></select></Field>
                  <Field label="Desc. adelanto: desde N meses"><input type="number" min="0" max="24" className={inputCls} value={form.advanceDiscountMonths} onChange={set('advanceDiscountMonths')} /></Field>
                  <Field label="Desc. adelanto: %"><input type="number" min="0" max="100" step="0.5" className={inputCls} value={form.advanceDiscountPct} onChange={set('advanceDiscountPct')} /></Field>
                  <Field label="Métrica de capacidad"><input className={inputCls} value={form.capacityMetric} onChange={set('capacityMetric')} /></Field>
                  <Field label="Límite del plan"><input type="number" min="0" className={inputCls} value={form.capacityLimit} onChange={set('capacityLimit')} /></Field>
                  <Field label="Uso actual"><input type="number" min="0" className={inputCls} value={form.capacityUsage} onChange={set('capacityUsage')} /></Field>
                  <Field label="Alertar desde %"><input type="number" min="1" max="100" className={inputCls} value={form.capacityAlertPct} onChange={set('capacityAlertPct')} /></Field>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Field label="Modo de uso"><select className={inputCls} value={form.cloudMode} onChange={set('cloudMode')}><option value="MANUAL">Manual (tú cargas el uso)</option><option value="AUTO">Automático (agente)</option></select></Field>
                  <Field label="Límite almacenamiento MB"><input type="number" min="0" className={inputCls} value={form.storageLimitMb} onChange={set('storageLimitMb')} /></Field>
                  <Field label="Días de gracia"><input type="number" min="0" max="60" className={inputCls} value={form.graceDays} onChange={set('graceDays')} /></Field>
                  <Field label="Proveedor (Render, Neon, AWS…)"><input className={inputCls} value={form.cloudProvider} onChange={set('cloudProvider')} /></Field>
                  <Field label="Costo mensual proveedor RD$"><input type="number" min="0" className={inputCls} value={form.providerCostDop} onChange={set('providerCostDop')} /></Field>
                  <Field label="Notas del proveedor"><input className={inputCls} value={form.providerNotes} onChange={set('providerNotes')} /></Field>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-1.5 text-[11px] text-slate-300">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className={selected.online ? 'text-emerald-300' : selected.hasSystemKey ? 'text-rose-300' : 'text-slate-500'}>{selected.hasSystemKey ? (selected.online ? '● ONLINE' : '● OFFLINE') : 'Sin agente conectado'}</b>
                    {selected.lastHeartbeatAt && <span>último reporte {new Date(selected.lastHeartbeatAt).toLocaleString('es-DO')}</span>}
                    {selected.billingNow && <span>· cobro: <b>{selected.billingNow}</b></span>}
                    <span>· margen neto: <b className={selected.marginDop <= 0 ? 'text-rose-300' : selected.providerCostDop > 0 && selected.marginDop < selected.monthlyFee * 0.2 ? 'text-amber-300' : 'text-emerald-300'}>{dop(selected.marginDop)}</b></span>
                  </div>
                  {selected.metrics?.activeUsers !== undefined && <p>Uso real: {selected.metrics.activeUsers} usuarios{selected.capacityLimit > 0 ? ' / ' + selected.capacityLimit : ''} · {Math.round((selected.metrics.storageMb || 0) + (selected.metrics.dbMb || 0))} MB{selected.storageLimitMb > 0 ? ' / ' + selected.storageLimitMb : ''} · {selected.metrics.errorsCount || 0} errores · v{selected.metrics.appVersion || '—'}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className={btn} onClick={regenKey}>{selected.hasSystemKey ? 'Regenerar llave' : 'Generar llave'} {selected.systemKeyHint && <span className="text-slate-500">({selected.systemKeyHint})</span>}</button>
                    {newKey && <code className="break-all rounded bg-slate-900 px-2 py-1 text-emerald-300">{newKey}</code>}
                  </div>
                  {newKey && <p className="text-amber-300">Cópiala ahora como TITANIUM_SYSTEM_KEY del sistema: no se volverá a mostrar.</p>}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Servicios / sistemas asignados</p>
                  {form.services.map((s, i) => (
                    <div key={i} className="grid grid-cols-[1fr_90px_100px_auto] gap-1.5">
                      <input className={inputCls} value={s.name} onChange={(e) => setForm((f) => ({ ...f, services: f.services.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) }))} />
                      <input type="number" min="0" className={inputCls} value={s.monthlyDop} onChange={(e) => setForm((f) => ({ ...f, services: f.services.map((x, k) => (k === i ? { ...x, monthlyDop: e.target.value } : x)) }))} />
                      <select className={inputCls} value={s.status} onChange={(e) => setForm((f) => ({ ...f, services: f.services.map((x, k) => (k === i ? { ...x, status: e.target.value } : x)) }))}><option value="ACTIVO">Activo</option><option value="PAUSADO">Pausado</option></select>
                      <button type="button" aria-label="Quitar servicio" className="text-slate-500 hover:text-rose-400" onClick={() => setForm((f) => ({ ...f, services: f.services.filter((_, k) => k !== i) }))}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                  <button type="button" className={btn} onClick={() => setForm((f) => ({ ...f, services: [...f.services, { name: '', monthlyDop: 0, status: 'ACTIVO' }] }))}><Plus className="h-3 w-3" /> Servicio</button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${btn} border-sky-500/60 text-sky-200`} onClick={() => save()}><Save className="h-3 w-3" /> Guardar</button>
                  {form.status === 'ACTIVO'
                    ? <button type="button" className={btn} onClick={() => save({ status: 'SUSPENSION' })}><Pause className="h-3 w-3" /> Pausar servicio</button>
                    : <button type="button" className={btn} onClick={() => save({ status: 'ACTIVO' })}><Play className="h-3 w-3" /> Reactivar</button>}
                </div>
              </div>
            ) : <p className="self-center text-center text-xs text-slate-500">Selecciona una empresa para editar su servicio.</p>}
          </div>
        </div>
      )}
    </section>
  );
};
