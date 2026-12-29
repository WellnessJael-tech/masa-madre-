import React from 'react';
import { useParams } from 'react-router';
import { CheckCircle2, XCircle, ArrowLeft, ClipboardList } from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { useCatalog, KIND_LABEL, priceText } from '../useCatalog.js';

export function ServicioDetallePage() {
  const { slug } = useParams();
  const { items, loading } = useCatalog();
  const item = items.find((p) => p.slug === slug);
  const related = items.filter((p) => item && p.slug !== item.slug && (p.category === item.category || p.kind === 'plan')).slice(0, 3);

  return (
    <EwbLayout>
      <section className="py-10 px-4 sm:px-6 lg:px-8 bg-white min-h-[60vh]">
        <div className="max-w-4xl mx-auto space-y-6">
          <EwbLink to="/servicios" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]"><ArrowLeft className="w-3.5 h-3.5" /> Volver al catálogo</EwbLink>
          {loading && <p className="text-sm text-slate-500">Cargando…</p>}
          {!loading && !item && (
            <div className="space-y-3"><h1 className="text-2xl font-black text-[#0B132B]">No encontramos este servicio</h1><EwbLink to="/servicios" className="text-sm font-bold text-[#1D4ED8] underline">Ver todo el catálogo</EwbLink></div>
          )}
          {item && (
            <>
              <header className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500">{KIND_LABEL[item.kind]}{item.category ? ` · ${item.category}` : ''}</span>
                <h1 className="text-3xl sm:text-4xl font-black text-[#0B132B]">{item.name}</h1>
                {item.badge && <span className="inline-block px-3 py-1 rounded-full bg-[#10B981]/15 text-xs font-extrabold text-[#0B132B]">{item.badge}</span>}
                <p className="text-2xl font-black text-[#1D4ED8]">{priceText(item)}</p>
              </header>
              <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">{item.longDescription || item.description}</p>

              <div className="grid sm:grid-cols-2 gap-5">
                {item.covers.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-2">
                    <h2 className="text-sm font-black text-[#0B132B]">Qué incluye</h2>
                    <ul className="space-y-1.5 text-xs text-slate-700">{item.covers.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />{c}</li>)}</ul>
                  </div>
                )}
                {item.notCovered.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-2">
                    <h2 className="text-sm font-black text-[#0B132B]">No incluye</h2>
                    <ul className="space-y-1.5 text-xs text-slate-700">{item.notCovered.map((c) => <li key={c} className="flex gap-2"><XCircle className="w-4 h-4 text-slate-400 shrink-0" />{c}</li>)}</ul>
                  </div>
                )}
              </div>
              {item.conditions && <p className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600"><b>Condiciones:</b> {item.conditions}</p>}

              <EwbLink to={`/cotizar?producto=${encodeURIComponent(item.name)}`} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] font-extrabold text-sm">
                <ClipboardList className="w-4 h-4" /> Cotizar este servicio
              </EwbLink>

              {related.length > 0 && (
                <div className="pt-4 space-y-2">
                  <h2 className="text-sm font-black text-[#0B132B]">Relacionados</h2>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {related.map((p) => (
                      <EwbLink key={p.slug} to={`/servicios/${p.slug}`} className="rounded-xl border border-slate-200 p-3 hover:border-[#1D4ED8] text-xs">
                        <b className="block text-[#0B132B]">{p.name}</b><span className="text-slate-500">{priceText(p)}</span>
                      </EwbLink>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </EwbLayout>
  );
}
