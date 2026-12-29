// src/components/modules/PortafolioCommandCenter.jsx
// Centro de Comando: vista mínima con datos reales (clientes/empresas activas, estado Cloud/cobros y acciones rápidas).
import { useEffect, useState } from 'react';
import { Building2, Receipt, Users, ArrowRight } from 'lucide-react';
import { titaniumApi } from '../../services/titaniumApi';

const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;
const getToken = () => localStorage.getItem('titanium_jwt_token');

const STATES = [
  ['AL_DIA', 'Al día', 'bg-emerald-500'], ['ADELANTADO', 'Adelantado', 'bg-sky-500'],
  ['EN_MORA', 'En mora', 'bg-amber-500'], ['SUSPENDIDO', 'Suspendido', 'bg-rose-500'], ['CAIDA', 'Caída', 'bg-red-600'],
];

export const PortafolioCommandCenter = ({ onNavigateSubTab }) => {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () => titaniumApi.adminSummary(getToken()).then((r) => { if (alive) { setSummary(r); setError(''); } }).catch((e) => { if (alive) setError(e.message); });
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const s = summary?.semaforo || {};
  const lowMargin = (summary?.marginAlerts || []);
  const active = (s.AL_DIA || 0) + (s.ADELANTADO || 0) + (s.EN_MORA || 0) + (s.SUSPENDIDO || 0);
  const actions = [
    ['clients', 'Clientes y cotizaciones', Building2],
    ['accounting', 'Cobros y contabilidad', Receipt],
    ['employees', 'Empleados', Users],
  ];

  return (
    <div className="flex-1 space-y-5 overflow-y-auto bg-slate-950 p-6 text-xs text-slate-100">
      <h1 className="text-xl font-extrabold tracking-tight text-white">Portafolio</h1>
      {error && <p className="text-rose-300">{error}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Empresas activas</p>
          <p className="mt-1 text-2xl font-extrabold text-white">{summary ? active : '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Cobrado este mes</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-300">{summary ? dop(summary.billing.collectedDop) : '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Pendiente de cobro</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-300">{summary ? dop(summary.billing.pendingDop) : '—'}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATES.map(([k, label, dot]) => (
          <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px]">
            <i className={`h-2 w-2 rounded-full ${dot}`} /> {label}: <b>{s[k] ?? 0}</b>
          </span>
        ))}
      </div>

      {lowMargin.length > 0 && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-100">
          <b>Margen bajo:</b> {lowMargin.map((a) => `${a.client} ${dop(a.marginDop)}`).join(' · ')}
        </div>
      )}

      {summary?.capacityAlerts?.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-amber-100">
          <b>Capacidad:</b> {summary.capacityAlerts.map((a) => `${a.client} ${a.pct}%`).join(' · ')}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {actions.map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => onNavigateSubTab?.(id)}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 p-4 text-left font-bold text-slate-100 hover:border-sky-500/60">
            <span className="flex items-center gap-2"><Icon className="h-4 w-4 text-sky-400" /> {label}</span>
            <ArrowRight className="h-4 w-4 text-slate-500" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default PortafolioCommandCenter;
