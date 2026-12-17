// src/components/modules/CotizacionesCRM.jsx
// CRM de cotizaciones recibidas desde EWB (/cotizar): segmentación, editor de propuestas,
// exportación compatible con Google Docs/Drive y asignación de plan con calendario de cobros.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Video, Plus, Trash2, Download, Printer, CloudUpload, MessageCircle, FileText, ChevronDown } from 'lucide-react';
import { titaniumApi } from '../../services/titaniumApi';

const getToken = () => localStorage.getItem('titanium_jwt_token');
const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;

const TABS = [
  ['RECIENTES', 'Cotizaciones recientes', ['NUEVA', 'EN_PROPUESTA']],
  ['PROYECTOS', 'Proyectos en proceso', ['PROYECTO']],
  ['ACTIVAS', 'Finalizadas / Servicio activo', ['ACTIVA']],
  ['CERRADAS', 'Cerradas', ['RECHAZADA']],
];
const STATUS_TONE = {
  NUEVA: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  EN_PROPUESTA: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  PROYECTO: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  ACTIVA: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  RECHAZADA: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
};
const STATUS_LABEL = { NUEVA: 'Nueva', EN_PROPUESTA: 'En propuesta', PROYECTO: 'Proyecto en proceso', ACTIVA: 'Servicio activo', RECHAZADA: 'Cerrada' };
const inputCls = 'w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500';
const btn = 'inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40';

const Pill = ({ cls, children }) => <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${cls}`}>{children}</span>;

function download(name, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const blankProposal = (n) => ({ title: `Propuesta ${n}`, scope: '', notes: '', status: 'BORRADOR', items: [{ concept: '', oneTimeDop: 0, monthlyDop: 0 }] });
const totals = (p) => ({
  one: p.items.reduce((a, i) => a + (Number(i.oneTimeDop) || 0), 0),
  month: p.items.reduce((a, i) => a + (Number(i.monthlyDop) || 0), 0),
});

// ───────── Detalle: datos, propuestas, exportación y plan ─────────
function QuoteDetail({ id, onChanged }) {
  const [d, setD] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [note, setNote] = useState(null);
  const [plan, setPlan] = useState({ planName: 'Plan Base', planColor: 'primary', monthlyFee: '', billingDay: 5, paymentMethod: 'AMBOS', proposalId: '', status: 'ACTIVA' });
  const [schedule, setSchedule] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await titaniumApi.quoteDetail(getToken(), id);
      setD(r);
      setProposals(r.quote.proposals.length ? r.quote.proposals : []);
    } catch (e) { setNote({ ok: false, text: e.message }); }
  }, [id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (!d) return <p className="p-4 text-xs text-slate-400">{note?.text || 'Cargando…'}</p>;
  const q = d.quote;
  const patch = (i, fn) => setProposals((ps) => ps.map((p, k) => (k === i ? fn(p) : p)));

  const save = async () => {
    try {
      const r = await titaniumApi.quoteSaveProposals(getToken(), id, proposals);
      setProposals(r.proposals);
      setNote({ ok: true, text: 'Propuestas guardadas.' });
      onChanged();
      return true;
    } catch (e) { setNote({ ok: false, text: e.message }); return false; }
  };
  const setStatus = async (status) => {
    try { await titaniumApi.quoteSetStatus(getToken(), id, status); await load(); onChanged(); } catch (e) { setNote({ ok: false, text: e.message }); }
  };
  const exportDoc = async (kind) => {
    if (!(await save())) return;
    try {
      const html = await titaniumApi.quoteProposalHtml(getToken(), id);
      if (kind === 'html') download(`Propuesta-${q.code}.html`, html, 'text/html');
      if (kind === 'doc') download(`Propuesta-${q.code}.doc`, html, 'application/msword');
      if (kind === 'pdf') {
        const w = window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' })), '_blank');
        if (w) w.addEventListener('load', () => w.print());
      }
    } catch (e) { setNote({ ok: false, text: e.message }); }
  };
  const drive = async () => {
    if (!(await save())) return;
    try {
      const r = await titaniumApi.quoteDriveSync(getToken(), id);
      setNote({ ok: true, text: `Subida a Google Drive: ${r.url}` });
      load();
    } catch (e) { setNote({ ok: false, text: e.message }); }
  };
  const assign = async (e) => {
    e.preventDefault();
    try {
      const r = await titaniumApi.quoteAssignPlan(getToken(), id, { ...plan, monthlyFee: Number(plan.monthlyFee), billingDay: Number(plan.billingDay) });
      setSchedule(r.schedule);
      setNote({ ok: true, text: 'Plan asignado. El portal del cliente ya muestra su facturación y calendario de cobros.' });
      await load(); onChanged();
    } catch (err) { setNote({ ok: false, text: err.message }); }
  };
  const pickProposal = (pid) => {
    const p = proposals.find((x) => x.id === pid);
    setPlan((s) => ({ ...s, proposalId: pid, monthlyFee: p ? totals(p).month || s.monthlyFee : s.monthlyFee }));
  };

  const info = [
    ['Contacto', `${q.fullName} · ${q.phone} · ${q.email}`], ['Empresa', `${q.company}${q.location ? ` — ${q.location}` : ''}`],
    ['Rubro', `${q.industry} · ${q.branches} sucursal(es) · ${q.usersCount} usuario(s)`], ['Interés', q.planInterest || '—'],
    ['Procesos que le hacen perder tiempo', q.painPoints || '—'], ['Lo que le gustaría tener', q.wishes || '—'], ['Descripción del sistema', q.description],
    ['Videollamada', q.wantsMeeting ? `${q.meetingDate} · ${q.meetingTime || ''} · ${q.meetingPlatform}` : 'No solicitada'],
  ];

  return (
    <div className="space-y-4 border-t border-slate-800 bg-slate-950/60 p-4">
      {note && <p role="status" className={`text-[11px] ${note.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{note.text}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <dl className="space-y-1.5 text-xs">
          {info.map(([k, v]) => <div key={k}><dt className="text-[10px] uppercase tracking-wide text-slate-500">{k}</dt><dd className="whitespace-pre-wrap text-slate-100">{v}</dd></div>)}
        </dl>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {d.clientWaLink && <a className={btn} href={d.clientWaLink} target="_blank" rel="noreferrer"><MessageCircle className="h-3 w-3" /> WhatsApp al cliente</a>}
            {q.driveUrl && <a className={btn} href={q.driveUrl} target="_blank" rel="noreferrer"><CloudUpload className="h-3 w-3" /> Abrir en Drive</a>}
          </div>
          <div>
            <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">Avisos de WhatsApp</p>
            {d.outbox.length === 0 && <p className="text-[11px] text-slate-500">Sin avisos registrados.</p>}
            {d.outbox.map((o) => (
              <p key={o.id} className="text-[11px] text-slate-300">
                {o.audience === 'DUENO' ? 'Dueño' : 'Cliente'} → {o.toNumber}: <b className={o.status === 'ENVIADO' ? 'text-emerald-300' : o.status === 'FALLIDO' ? 'text-rose-300' : 'text-amber-300'}>{o.status.replace('_', ' ')}</b>{o.error ? ` (${o.error.slice(0, 60)})` : ''}
              </p>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {q.status !== 'PROYECTO' && q.status !== 'ACTIVA' && <button type="button" className={btn} onClick={() => setStatus('PROYECTO')}>Aceptar → Proyecto en proceso</button>}
            {q.status !== 'RECHAZADA' && <button type="button" className={btn} onClick={() => setStatus('RECHAZADA')}>Cerrar / Rechazar</button>}
            {q.status === 'RECHAZADA' && <button type="button" className={btn} onClick={() => setStatus('NUEVA')}>Reabrir</button>}
          </div>
        </div>
      </div>

      {/* EDITOR DE PROPUESTAS */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-white">Editor de propuestas ({proposals.length})</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => setProposals((ps) => [...ps, blankProposal(ps.length + 1)])}><Plus className="h-3 w-3" /> Agregar propuesta</button>
            <button type="button" className={`${btn} border-sky-500/60 text-sky-200`} onClick={save}>Guardar</button>
            <button type="button" className={btn} onClick={() => exportDoc('html')}><Download className="h-3 w-3" /> .html</button>
            <button type="button" className={btn} onClick={() => exportDoc('doc')} title="Se abre en Word y se sube/edita en Google Docs"><FileText className="h-3 w-3" /> .doc</button>
            <button type="button" className={btn} onClick={() => exportDoc('pdf')}><Printer className="h-3 w-3" /> PDF</button>
            <button type="button" className={btn} onClick={drive} disabled={!d.driveEnabled} title={d.driveEnabled ? 'Crear Google Doc en Drive' : 'Configura GOOGLE_SERVICE_ACCOUNT_JSON y GOOGLE_DRIVE_FOLDER_ID'}><CloudUpload className="h-3 w-3" /> Google Drive</button>
          </div>
        </div>
        {proposals.length === 0 && <p className="text-[11px] text-slate-500">Aún no hay propuestas. Agrega la primera con el botón de arriba.</p>}
        {proposals.map((p, i) => {
          const t = totals(p);
          return (
            <div key={p.id || i} className="space-y-2 rounded-lg border border-slate-800 bg-slate-900 p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <input className={inputCls} value={p.title} onChange={(e) => patch(i, (x) => ({ ...x, title: e.target.value }))} aria-label="Título de la propuesta" />
                <select className={inputCls} value={p.status} onChange={(e) => patch(i, (x) => ({ ...x, status: e.target.value }))}>
                  <option value="BORRADOR">Borrador</option><option value="ENVIADA">Enviada al cliente</option><option value="ACEPTADA">Aceptada</option>
                </select>
                <button type="button" className={btn} onClick={() => setProposals((ps) => ps.filter((_, k) => k !== i))} aria-label="Quitar propuesta"><Trash2 className="h-3 w-3" /></button>
              </div>
              <textarea rows={3} className={inputCls} placeholder="Alcance" value={p.scope} onChange={(e) => patch(i, (x) => ({ ...x, scope: e.target.value }))} />
              <table className="w-full text-[11px]">
                <thead className="text-slate-500"><tr><th className="text-left">Concepto</th><th className="w-28 text-right">Pago único</th><th className="w-28 text-right">Mensualidad</th><th className="w-8" /></tr></thead>
                <tbody>
                  {p.items.map((it, k) => (
                    <tr key={k}>
                      <td className="pr-1"><input className={inputCls} value={it.concept} onChange={(e) => patch(i, (x) => ({ ...x, items: x.items.map((y, z) => (z === k ? { ...y, concept: e.target.value } : y)) }))} /></td>
                      <td className="pr-1"><input type="number" min="0" className={`${inputCls} text-right`} value={it.oneTimeDop} onChange={(e) => patch(i, (x) => ({ ...x, items: x.items.map((y, z) => (z === k ? { ...y, oneTimeDop: e.target.value } : y)) }))} /></td>
                      <td className="pr-1"><input type="number" min="0" className={`${inputCls} text-right`} value={it.monthlyDop} onChange={(e) => patch(i, (x) => ({ ...x, items: x.items.map((y, z) => (z === k ? { ...y, monthlyDop: e.target.value } : y)) }))} /></td>
                      <td><button type="button" onClick={() => patch(i, (x) => ({ ...x, items: x.items.filter((_, z) => z !== k) }))} aria-label="Quitar fila" className="text-slate-500 hover:text-rose-400"><Trash2 className="h-3 w-3" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className={btn} onClick={() => patch(i, (x) => ({ ...x, items: [...x.items, { concept: '', oneTimeDop: 0, monthlyDop: 0 }] }))}><Plus className="h-3 w-3" /> Fila</button>
                <span className="text-[11px] text-slate-300">Total: <b>{dop(t.one)}</b> único · <b>{dop(t.month)}</b>/mes</span>
              </div>
              <textarea rows={2} className={inputCls} placeholder="Notas" value={p.notes} onChange={(e) => patch(i, (x) => ({ ...x, notes: e.target.value }))} />
            </div>
          );
        })}
      </div>

      {/* ASIGNAR PLAN */}
      <form onSubmit={assign} className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
        <h3 className="text-xs font-extrabold text-emerald-300">Asignar plan y generar calendario de cobros</h3>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <select className={inputCls} value={plan.proposalId} onChange={(e) => pickProposal(e.target.value)}>
            <option value="">Propuesta aceptada…</option>
            {proposals.filter((p) => p.id).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <input className={inputCls} list="planes-ewb" placeholder="Plan" value={plan.planName} onChange={(e) => setPlan({ ...plan, planName: e.target.value })} />
          <datalist id="planes-ewb"><option>Plan Fundador</option><option>Plan Base</option><option>Plan DB Básico</option><option>Plan DB Avanzado</option></datalist>
          <select className={inputCls} value={plan.planColor} onChange={(e) => setPlan({ ...plan, planColor: e.target.value })}>
            {[['success', 'Verde'], ['primary', 'Azul'], ['neutral', 'Gris'], ['accent', 'Violeta']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <input required type="number" min="1" className={inputCls} placeholder="Mensualidad RD$" value={plan.monthlyFee} onChange={(e) => setPlan({ ...plan, monthlyFee: e.target.value })} />
          <input type="number" min="1" max="31" className={inputCls} placeholder="Día de corte" value={plan.billingDay} onChange={(e) => setPlan({ ...plan, billingDay: e.target.value })} />
          <select className={inputCls} value={plan.paymentMethod} onChange={(e) => setPlan({ ...plan, paymentMethod: e.target.value })}>
            <option value="AMBOS">Tarjeta y transferencia</option><option value="TARJETA">Solo tarjeta</option><option value="TRANSFERENCIA">Solo transferencia</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select className={`${inputCls} w-auto`} value={plan.status} onChange={(e) => setPlan({ ...plan, status: e.target.value })}>
            <option value="ACTIVA">Quedará: Servicio activo</option><option value="PROYECTO">Quedará: Proyecto en proceso</option>
          </select>
          <button type="submit" className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Asignar plan</button>
          {q.client?.status === 'ACTIVO' && <span className="text-[11px] text-slate-400">Plan actual: {q.client.planName} · {dop(q.client.monthlyFee)}/mes · pagado hasta {q.client.paidThroughMonth}</span>}
        </div>
        {schedule && (
          <ul className="grid gap-1 text-[11px] text-slate-300 sm:grid-cols-3">
            {schedule.map((s) => <li key={s.month}>{s.month} · vence {s.dueDate} · {dop(s.amountDop)}</li>)}
          </ul>
        )}
      </form>
    </div>
  );
}

// ───────── Lista segmentada ─────────
export const CotizacionesCRM = () => {
  const [quotes, setQuotes] = useState([]);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('RECIENTES');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return setError('Inicia sesión como administrador.');
    try { setQuotes((await titaniumApi.quotesList(token)).quotes); setError(null); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const rows = useMemo(() => {
    const statuses = TABS.find((t) => t[0] === tab)[2];
    const s = search.trim().toLowerCase();
    return quotes.filter((q) => statuses.includes(q.status) && (!s || [q.fullName, q.company, q.email, q.code, STATUS_LABEL[q.status]].some((v) => String(v || '').toLowerCase().includes(s))));
  }, [quotes, tab, search]);
  const count = (statuses) => quotes.filter((q) => statuses.includes(q.status)).length;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900" aria-label="Gestor de cotizaciones">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white">Cotizaciones y Proyectos (CRM)</h2>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-slate-500" />
            <input className={`${inputCls} w-64 pl-7`} placeholder="Buscar por nombre, empresa, correo o estado" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar cotizaciones" />
          </div>
        </div>
        <div role="tablist" className="flex flex-wrap gap-1.5">
          {TABS.map(([id, label, st]) => (
            <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${tab === id ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-slate-700 text-slate-300'}`}>
              {label} ({count(st)})
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-rose-300">{error}</p>}
      </div>

      <ul className="divide-y divide-slate-800 border-t border-slate-800">
        {rows.length === 0 && !error && <li className="p-4 text-center text-xs text-slate-500">No hay cotizaciones en esta sección.</li>}
        {rows.map((q) => (
          <li key={q.id}>
            <button type="button" onClick={() => setOpen(open === q.id ? null : q.id)} aria-expanded={open === q.id}
              className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-slate-800/50">
              <ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${open === q.id ? 'rotate-180' : ''}`} />
              <span className="text-xs font-bold text-sky-300">{q.code}</span>
              <span className="min-w-0 flex-1 text-xs text-slate-100"><b>{q.company}</b> <span className="text-slate-400">· {q.fullName} · {q.industry}</span></span>
              {q.wantsMeeting && <Pill cls="border-sky-500/40 bg-sky-500/15 text-sky-200"><Video className="h-3 w-3" /> {q.meetingDate} {q.meetingTime ? `· ${q.meetingTime}` : ''} · {q.meetingPlatform}</Pill>}
              {q.proposalCount > 0 && <Pill cls="border-slate-600 text-slate-300">{q.proposalCount} propuesta(s)</Pill>}
              {q.client?.status === 'ACTIVO' && <Pill cls="border-emerald-500/40 bg-emerald-500/10 text-emerald-300">{q.client.planName} · {q.client.billingStatus}</Pill>}
              <Pill cls={STATUS_TONE[q.status]}>{STATUS_LABEL[q.status]}</Pill>
              <span className="text-[10px] text-slate-500">{new Date(q.createdAt).toLocaleDateString('es-DO')}</span>
            </button>
            {open === q.id && <QuoteDetail id={q.id} onChanged={load} />}
          </li>
        ))}
      </ul>
    </section>
  );
};
