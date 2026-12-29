import React, { useMemo, useState } from 'react';
import { Search, Sparkles, ArrowRight } from 'lucide-react';
import { EwbLink } from './EwbLayout.jsx';
import { KIND_LABEL, priceText } from './useCatalog.js';

const INTENTS = [
  ['ERP / Gestión', ['erp', 'gestion', 'gestión', 'titanium', 'inventario', 'panel', 'crm']],
  ['Facturación / Recibos', ['factura', 'recibo', 'cobro', 'teseo', 'pago', 'contab']],
  ['Página Web / Tienda', ['web', 'tienda', 'landing', 'ecommerce', 'commerce', 'pagina', 'página']],
  ['Agenda / Clínica', ['agenda', 'clinica', 'clínica', 'cita', 'reserva', 'paciente']],
  ['Logística / Mudanzas', ['logistica', 'logística', 'mudanza', 'ruta', 'transporte', 'flota']],
  ['Infraestructura / Cloud', ['cloud', 'servidor', 'base de datos', 'sentinel', 'fortress', 'respaldo', 'monitoreo']],
];

/** Buscador guiado: filtra en vivo el catálogo real cargado desde la BD. */
export function ServiceFinder({ items }) {
  const [q, setQ] = useState('');
  const [intent, setIntent] = useState(null);

  const results = useMemo(() => {
    const words = (intent ? INTENTS.find((i) => i[0] === intent)[1] : q.toLowerCase().split(/\s+/).filter(Boolean));
    if (!words.length) return [];
    return items.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.summary} ${p.description} ${p.badge}`.toLowerCase();
      return intent ? words.some((w) => hay.includes(w)) : words.every((w) => hay.includes(w));
    }).slice(0, 6);
  }, [items, q, intent]);

  const active = Boolean(q.trim() || intent);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
      <p className="flex items-center gap-2 text-sm font-black text-[#0B132B]"><Sparkles className="w-4 h-4 text-[#10B981]" /> ¿Qué buscas? ¿Qué necesita tu negocio?</p>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setIntent(null); }} placeholder="Ej. facturación, clínica, tienda online…" aria-label="Buscar servicio"
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-[#1D4ED8] outline-none" />
      </div>
      <div className="flex flex-wrap gap-2">
        {INTENTS.map(([label]) => (
          <button key={label} type="button" onClick={() => { setIntent(intent === label ? null : label); setQ(''); }}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${intent === label ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white' : 'bg-white border-slate-300 text-slate-700 hover:border-[#1D4ED8]'}`}>{label}</button>
        ))}
        <EwbLink to="/cotizar?producto=Sistema%20a%20medida" className="px-3 py-1.5 rounded-full text-xs font-bold border border-[#10B981] bg-[#10B981]/10 text-[#0B132B]">Sistema a medida</EwbLink>
      </div>
      {active && (
        <ul className="grid sm:grid-cols-2 gap-2 pt-1 motion-safe:animate-pulse-once">
          {results.length === 0 && <li className="text-xs text-slate-500 sm:col-span-2">No encontramos coincidencias exactas. <EwbLink to="/cotizar?producto=Sistema%20a%20medida" className="font-bold text-[#1D4ED8] underline">Cuéntanos qué necesitas</EwbLink> y lo cotizamos a medida.</li>}
          {results.map((p) => (
            <li key={p.slug}>
              <EwbLink to={`/servicios/${p.slug}`} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 hover:border-[#1D4ED8] transition">
                <span className="min-w-0"><b className="block truncate text-xs text-[#0B132B]">{p.name}</b><span className="text-[11px] text-slate-500">{KIND_LABEL[p.kind]} · {priceText(p)}</span></span>
                <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              </EwbLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
