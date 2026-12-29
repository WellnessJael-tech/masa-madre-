import React, { useMemo, useState } from 'react';
import { Package, Cpu, Wrench, Server, ShieldCheck, Store, Cloud, Layers, ArrowRight } from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { ServiceFinder } from '../ServiceFinder.jsx';
import { useCatalog, KIND_LABEL, priceText } from '../useCatalog.js';

export const ICONS = { package: Package, cpu: Cpu, wrench: Wrench, server: Server, shield: ShieldCheck, store: Store, cloud: Cloud, layers: Layers };
const KIND_TABS = [['todos', 'Todo'], ['producto', 'Productos'], ['servicio', 'Servicios'], ['plan', 'Planes']];

export function ServiciosPage() {
  const { items, loading, offline } = useCatalog();
  const [kind, setKind] = useState('todos');
  const visible = useMemo(() => items.filter((p) => kind === 'todos' || p.kind === kind), [items, kind]);

  return (
    <EwbLayout>
      <section className="py-10 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="max-w-3xl space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#1D4ED8]">Productos, servicios y planes</span>
            <h1 className="text-3xl sm:text-4xl font-black text-[#0B132B]">Todo lo que EWB puede construir y operar para tu negocio.</h1>
            <p className="text-sm text-slate-600">Explora el catálogo, entra al detalle de cada opción y cotiza solo lo que necesitas.</p>
          </div>
          <ServiceFinder items={items} />
        </div>
      </section>

      <section className="py-10 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto space-y-5">
          <div role="tablist" className="flex flex-wrap gap-2">
            {KIND_TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={kind === id} type="button" onClick={() => setKind(id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border ${kind === id ? 'bg-[#0B132B] text-white border-[#0B132B]' : 'bg-white text-slate-600 border-slate-300'}`}>{label}</button>
            ))}
            {offline && <span className="text-[11px] font-bold text-amber-700 self-center">Mostrando copia local (sin conexión)</span>}
          </div>

          {loading && <p className="text-sm text-slate-500">Cargando catálogo…</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {visible.map((p) => {
              const Icon = ICONS[p.icon] || Package;
              return (
                <EwbLink key={p.slug} to={`/servicios/${p.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-4 flex flex-col gap-2 hover:border-[#1D4ED8] hover:shadow-md transition">
                  <div className="flex items-start justify-between gap-2">
                    <span className="w-9 h-9 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 text-right">{KIND_LABEL[p.kind]}{p.category ? ` · ${p.category}` : ''}</span>
                  </div>
                  <h2 className="text-sm font-black text-[#0B132B] leading-snug line-clamp-2">{p.name}</h2>
                  <p className="text-xs text-slate-500 line-clamp-1">{p.summary || p.description}</p>
                  <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0B132B]">{priceText(p)}</span>
                    {p.badge && <span className="px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[10px] font-bold text-[#0B132B] truncate max-w-[45%]">{p.badge}</span>}
                  </div>
                  <span className="text-[11px] font-bold text-[#1D4ED8] flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">Ver detalle <ArrowRight className="w-3 h-3" /></span>
                </EwbLink>
              );
            })}
          </div>
          {!loading && visible.length === 0 && <p className="text-sm text-slate-500">No hay elementos en esta categoría.</p>}
        </div>
      </section>
    </EwbLayout>
  );
}
