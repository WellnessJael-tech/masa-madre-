import React, { useState, useEffect } from 'react';
import { SlotLogo } from '../SlotLogo.jsx';
import { Rocket, Megaphone, ArrowRight, CheckCircle2, ExternalLink, Sparkles } from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { getCampaign } from '../state.js';
import { titaniumApi } from '../../../services/titaniumApi.js';

const FALLBACK_SLOTS = [
  { label: 'Cupo #1', status: 'Asignado', winnerName: 'MUDOM (Mudanzas Dominicana)', note: '', logoUrl: '', open: false, badgeStyle: 'prismatic' },
  { label: 'Cupo #2', status: 'Mención Honorífica', winnerName: 'Proyecto Fundador Familiar', note: '', logoUrl: '', open: false, badgeStyle: 'gold' },
  { label: 'Cupo #3', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
  { label: 'Cupo #4', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
  { label: 'Cupo #5', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
  { label: 'Cupo #6', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
];

/** Une defaults con la API ignorando null/""/undefined: un campo vacío no borra el texto por defecto. */
function mergeNonEmpty(base, incoming) {
  const out = { ...base };
  for (const [k, v] of Object.entries(incoming || {})) {
    if (v === null || v === undefined || v === '') continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out;
}

function slotClasses(slot) {
  if (slot.open) return 'bg-[#10B981]/10 border-[#10B981] text-[#0B132B]';
  if (slot.badgeStyle === 'prismatic') {
    return 'bg-[#0B132B] border-transparent text-white ring-2 ring-offset-2 ring-cyan-400 shadow-lg shadow-cyan-500/20';
  }
  if (slot.badgeStyle === 'gold') {
    return 'bg-[#0B132B] border-amber-400 text-white shadow-lg shadow-amber-500/20';
  }
  if (slot.badgeStyle === 'founder') {
    return 'bg-[#0B132B] border-[#1D4ED8] text-white';
  }
  return 'bg-[#0B132B] border-[#0B132B] text-white';
}

function slots_len(c) {
  const n = Array.isArray(c.slots) && c.slots.length > 0 ? c.slots.length : (c.totalDirectSlots ?? c.slotsTotal ?? 6);
  return n;
}

export function CampanaPage() {
  const localDefault = getCampaign();
  const [campaign, setCampaign] = useState({
    ...localDefault,
    subtitle: 'Edición Limitada 2027',
    title: 'Campaña Empresas Fundadoras: Desarrollo Base $0 + 50% de Descuento General.',
    description: 'Seleccionamos únicamente 6 empresas fundadoras directas para construir su sistema operativo o plataforma web sin cobrar costo inicial de desarrollo (solo asumes tu plan de operación cloud). Además, todas las demás empresas reciben un 50% de descuento fundador sobre el valor base.',
    slotsSectionTitle: 'Estado en Vivo de los Cupos Directos:',
    giveawayBadge: 'Segunda Fase · Sorteo Oficial',
    giveawayTitle: '+10 cupos adicionales se sortearán al cerrar los 6 primeros.',
    giveawayBody: 'Apenas se completen los 6 cupos directos, anunciaremos el sorteo de 10 cupos extra entre quienes sigan nuestra cuenta oficial y comenten la palabra clave de la campaña.',
    ctaPrimaryLabel: 'Postular y Cotizar',
    ctaSecondaryLabel: 'Agendar Sesión de Evaluación',
    footerNoticeActive: true,
    footerNoticeTitle: 'Meta en Instagram · Sorteo de 4 Cupos Gratuitos',
    footerNoticeBody: 'Si en Instagram superamos los 1,000 seguidores antes de que acabe enero de 2027, sortearemos 4 cupos de empresa para un servicio completamente gratuito.',
    instagramHandle: '',
    instagramUrl: '',
    slots: FALLBACK_SLOTS,
  });

  useEffect(() => {
    let alive = true;
    titaniumApi
      .publicStorefrontCampaign()
      .then((res) => {
        if (alive && res?.campaign) {
          setCampaign((prev) => mergeNonEmpty(prev, res.campaign));
        }
      })
      .catch(() => {
        // fallback local si la API no responde
      });
    return () => { alive = false; };
  }, []);

  const totalSlots = slots_len(campaign);
  const slots = Array.isArray(campaign.slots) && campaign.slots.length > 0 ? campaign.slots : FALLBACK_SLOTS;
  // Fuente de verdad: los cupos abiertos de la lista (el contador manual puede quedar desfasado).
  const remaining = slots.filter((s) => s.open).length;
  const used = Math.max(0, slots.length - remaining);
  const requirements = Array.isArray(campaign.requirements) ? campaign.requirements : [];

  if (campaign.active === false) {
    return (
      <EwbLayout>
        <section className="py-20 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <h1 className="text-3xl sm:text-4xl font-black text-[#0B132B]">
              Campaña pausada temporalmente
            </h1>
            <p className="text-slate-600">
              Por el momento no hay cupos promocionales abiertos. Puedes solicitar tu cotización directa o escribirnos para avisarte en la próxima apertura.
            </p>
            <EwbLink
              to="/cotizar"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm"
            >
              Solicitar Cotización <ArrowRight className="w-4 h-4" />
            </EwbLink>
          </div>
        </section>
      </EwbLayout>
    );
  }

  return (
    <EwbLayout>
      <section className="py-16 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[#0B132B] text-xs font-extrabold">
            <Rocket className="w-4 h-4 text-[#1D4ED8]" /> {campaign.subtitle || 'Edición Limitada'} · {remaining} de {totalSlots} Cupos Directos Disponibles
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-[#0B132B] leading-tight">
            {campaign.title}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            {campaign.description}
          </p>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-black text-[#0B132B]">
                {campaign.slotsSectionTitle || `Estado en Vivo de los ${totalSlots} Cupos Directos:`}
              </span>
              <span className="text-xs font-extrabold text-[#1D4ED8]">{used} asignados · {remaining} disponibles</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {slots.map((slot, idx) => {
                const winner = slot.winnerName || slot.note || '';
                const winners = String(slot.winnerName || '').split(/[;\n]/).map((w) => w.trim()).filter(Boolean);
                const hasLogo = Boolean(String(slot.logoUrl || '').trim());
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border text-center flex flex-col items-center justify-between gap-2 min-h-[168px] p-5 ${slotClasses(slot)}`}
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-black">{slot.label}</div>
                      <div
                        className={`text-[11px] font-bold ${
                          slot.open
                            ? 'text-[#10B981]'
                            : slot.badgeStyle === 'gold'
                            ? 'text-amber-300'
                            : slot.badgeStyle === 'prismatic'
                            ? 'text-cyan-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {slot.status}
                      </div>
                    </div>

                    {hasLogo && <SlotLogo src={slot.logoUrl} name={winners[0] || slot.label} slotLabel={slot.label} variant={slot.badgeStyle} />}

                    {(winners.length > 0 || winner) && (
                      <div className={`text-xs font-extrabold leading-snug space-y-0.5 ${slot.open ? 'text-slate-700' : 'text-slate-100'}`}>
                        {(winners.length > 0 ? winners : [winner]).map((w) => <div key={w}>{w}</div>)}
                      </div>
                    )}
                    {slot.winnerName && slot.note && (
                      <div className={`text-[9px] leading-tight ${slot.open ? 'text-slate-500' : 'text-slate-400'}`}>
                        {slot.note}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0B132B] text-white rounded-3xl p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#10B981]">
                <Megaphone className="w-4 h-4" /> {campaign.giveawayBadge || 'Segunda Fase · Sorteo Oficial'}
              </div>
              <h2 className="text-2xl font-black">
                {campaign.giveawayTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {campaign.giveawayBody}
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col gap-3">
              <EwbLink
                to="/cotizar?plan=Campa%C3%B1a%20Fundadores"
                className="w-full py-3.5 px-5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] font-extrabold text-xs sm:text-sm text-center inline-flex items-center justify-center gap-2"
              >
                <Rocket className="w-4 h-4" /> {campaign.ctaPrimaryLabel || 'Postular y Cotizar'}
              </EwbLink>
              <EwbLink
                to="/nosotros"
                className="w-full py-3 px-5 rounded-xl border border-slate-700 hover:border-white text-white font-bold text-xs sm:text-sm text-center inline-flex items-center justify-center gap-2"
              >
                {campaign.ctaSecondaryLabel || 'Agendar Sesión de Evaluación'} <ArrowRight className="w-4 h-4" />
              </EwbLink>
            </div>
          </div>

          {requirements.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-sm">
              <h3 className="text-sm font-black text-[#0B132B]">Requisitos de participación</h3>
              <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700">
                {requirements.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {campaign.footerNoticeActive !== false && (campaign.footerNoticeTitle || campaign.footerNoticeBody) && (
            <div className="rounded-3xl border border-[#1D4ED8]/25 bg-gradient-to-r from-[#1D4ED8]/5 via-white to-[#10B981]/10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  <Sparkles className="w-4 h-4" /> {campaign.footerNoticeTitle || 'Aviso Especial'}
                </div>
                <p className="text-sm sm:text-base font-bold text-[#0B132B] leading-relaxed">
                  {campaign.footerNoticeBody}
                </p>
              </div>
              {campaign.instagramUrl && (
                <a
                  href={campaign.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-extrabold transition"
                >
                  {campaign.instagramHandle || 'Seguir en Instagram'} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {campaign.legalDisclaimer && (
            <p className="text-[11px] text-slate-500 text-center max-w-3xl mx-auto">
              {campaign.legalDisclaimer}
            </p>
          )}
        </div>
      </section>
    </EwbLayout>
  );
}