import React, { useState, useEffect } from 'react';
import {
  Check, X, Calculator, ArrowRight, MessageCircle, HardDrive,
  Users, Sliders, Sparkles, Tag
} from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { titaniumApi } from '../../../services/titaniumApi.js';

const FALLBACK_PLANS = [
  {
    id: 'esencial',
    name: 'Plan Esencial Cloud',
    badge: 'Arranque Ligero · ~$100 USD',
    points: 10,
    monthlyDop: 6500,
    storageGb: '15 GB NVMe / 100 GB Tráfico',
    concurrentUsers: 'Hasta 150 usuarios simultáneos',
    desc: 'Operación cloud, SSL y mantenimiento preventivo para webs y tiendas automatizadas de entrada.',
    covers: [
      '10 puntos mensuales para micro-cambios de imagen, textos o banners',
      'Hosting AWS Amplify + SSL + Vigilancia Sentinel 24/7',
      'Backup semanal encriptado AES-256 + 10% dto. en mejoras',
    ],
    notCovered: [
      'NO cubre productos corporativos avanzados ni ERPs multi-módulo',
      'No incluye DBA dedicado ni análisis de datos masivos',
    ],
  },
  {
    id: 'profesional',
    name: 'Plan Profesional Growth',
    badge: 'Más Solicitado',
    popular: true,
    points: 20,
    monthlyDop: 12500,
    storageGb: '50 GB NVMe / 350 GB Tráfico',
    concurrentUsers: 'Hasta 600 usuarios simultáneos',
    desc: 'Ideal para plataformas con panel administrativo activo, base de datos gestionada y respaldos diarios.',
    covers: [
      '20 puntos mensuales acumulables (se suman puntos si añades extras)',
      'Base de datos aislada + Backups diarios Fortress',
      'Alertas preventivas al 80% de consumo + 15% dto. en catálogo',
    ],
    notCovered: [
      'NO cubre arquitecturas corporativas de gran escala',
      'Campañas de marketing externo se cotizan en su área',
    ],
  },
  {
    id: 'enterprise',
    name: 'Plan Enterprise Scale',
    badge: 'Operación Empresarial',
    points: 45,
    monthlyDop: 24000,
    storageGb: '150 GB NVMe / 1 TB Tráfico',
    concurrentUsers: 'Hasta 2,500 usuarios simultáneos',
    desc: 'Soporte continuo, DBA en segundo plano y automatización financiera para sistemas ERP/CRM.',
    covers: [
      '45 puntos mensuales + prioridad en ingeniería',
      'Backups cada 6 horas + optimización DBA preventiva',
      'Automatización Teseo de cobros, cortes y alertas WhatsApp',
    ],
    notCovered: [
      'NO cubre despliegues masivos multi-región especiales',
    ],
  },
  {
    id: 'sovereign',
    name: 'Plan Titanium Sovereign',
    badge: 'Misión Crítica & Alto Impacto',
    points: 95,
    monthlyDop: 42000,
    storageGb: '500 GB+ NVMe / Auto-escalado',
    concurrentUsers: '10,000+ usuarios simultáneos',
    desc: 'Para ecosistemas multi-sucursal o sistemas de alto ahorro operativo que exigen disponibilidad máxima.',
    covers: [
      '95 puntos mensuales + arquitecto dedicado',
      'DBA activo, Data Analysis automatizado y auditoría OWASP',
      '25% descuento permanente + liberación prioritaria de código',
    ],
    notCovered: [
      'Proyectos especiales de consumo extremo se ajustan según uso real',
    ],
  },
];

const TERM_DISCOUNTS = {
  3: 5,
  6: 10,
  12: 15,
};

export function PlanesPage() {
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [campaign, setCampaign] = useState(null);
  const [applyCampaignDiscount, setApplyCampaignDiscount] = useState(false);
  const [systemValue, setSystemValue] = useState(45000);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    let alive = true;
    Promise.all([
      titaniumApi.publicStorefrontPlans().catch(() => null),
      titaniumApi.publicStorefrontCampaign().catch(() => null),
    ]).then(([pRes, cRes]) => {
      if (!alive) return;
      if (Array.isArray(pRes?.plans) && pRes.plans.length > 0) setPlans(pRes.plans.filter((p) => (p.kind || 'plan') === 'plan'));
      if (cRes?.campaign) setCampaign(cRes.campaign);
    });
    return () => { alive = false; };
  }, []);

  const campaignActive = Boolean(campaign?.active && Number(campaign.discountPct) > 0);
  const campaignPct = campaignActive ? Math.min(100, Math.max(0, Number(campaign.discountPct) || 0)) : 0;

  const discountedPrice = (amount) => {
    const base = Number(amount) || 0;
    if (!applyCampaignDiscount || !campaignActive) return base;
    return Math.round(base * (1 - campaignPct / 100));
  };

  const effectiveDiscountPct = (applyCampaignDiscount && campaignActive)
    ? campaignPct
    : (TERM_DISCOUNTS[months] || 5);
  const discountAmount = Math.round(systemValue * (effectiveDiscountPct / 100));
  const finalTotal = systemValue - discountAmount;
  const monthlyQuota = Math.round(finalTotal / months);

  return (
    <EwbLayout>
      <section className="py-14 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#1D4ED8]">
              Planes de Operación, Mantenimiento y Capacidad
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-[#0B132B]">
              Planes transparentes por capacidad real, nunca cobros a ciegas.
            </h1>
            <p className="text-base text-slate-600">
              Elige tu plan operativo según almacenamiento, usuarios simultáneos y puntos mensuales, o solicita tu <strong>plan cotizado a medida</strong>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            {campaignActive && (
              <button
                type="button"
                onClick={() => setApplyCampaignDiscount((v) => !v)}
                className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-extrabold border-2 transition-all ${
                  applyCampaignDiscount
                    ? 'bg-[#10B981] border-[#10B981] text-[#0B132B] shadow-lg shadow-emerald-500/25'
                    : 'bg-white border-[#1D4ED8] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white'
                }`}
              >
                <Tag className="w-4 h-4" />
                {applyCampaignDiscount
                  ? `Descuento de campaña activo (-${campaignPct}%) · Quitar`
                  : `Activar descuento ${campaign.subtitle || 'campaña'} (-${campaignPct}%)`}
              </button>
            )}
            <EwbLink
              to="/cotizar?plan=Plan%20a%20medida"
              className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#0B132B] hover:opacity-95 text-white font-extrabold text-sm shadow-xl shadow-[#1D4ED8]/25 transition-all"
            >
              <Sliders className="w-4 h-4 text-[#10B981]" />
              Cotiza tu propio plan · Paga solo lo justo
            </EwbLink>
          </div>
        </div>
      </section>

      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const base = Number(plan.monthlyDop) || 0;
            const shown = discountedPrice(base);
            const hasCampaignDrop = applyCampaignDiscount && campaignActive && shown < base;
            return (
              <div
                key={plan.id || plan.code}
                className={`rounded-3xl border-2 p-6 flex flex-col justify-between bg-white relative ${
                  plan.popular ? 'border-[#1D4ED8] shadow-xl' : 'border-slate-200'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 right-5 px-3 py-1 rounded-full bg-[#1D4ED8] text-white text-xs font-bold">
                    {plan.badge || 'Destacado'}
                  </span>
                )}
                {hasCampaignDrop && (
                  <span className="absolute -top-3.5 left-5 px-3 py-1 rounded-full bg-[#10B981] text-[#0B132B] text-xs font-black">
                    -{campaignPct}% campaña
                  </span>
                )}
                <div className="space-y-4">
                  <div>
                    <span className="text-xs font-extrabold text-[#1D4ED8]">{plan.badge}</span>
                    <h2 className="text-xl font-black text-[#0B132B] mt-1">{plan.name}</h2>
                    {plan.code && <EwbLink to={`/servicios/${plan.code}`} className="text-[11px] font-bold text-[#1D4ED8] underline">Ver detalle</EwbLink>}
                    <p className="text-xs text-slate-500 mt-1">{plan.desc || plan.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <div className="text-xs text-slate-400 font-bold">
                      {hasCampaignDrop ? 'Mensualidad con descuento de campaña:' : 'Mensualidad base:'}
                    </div>
                    {hasCampaignDrop && (
                      <div className="text-xs text-slate-400 line-through font-semibold">
                        RD$ {base.toLocaleString()} / mes
                      </div>
                    )}
                    {plan.priceLabel || base <= 0 ? (
                      <div className="text-2xl font-black text-[#1D4ED8]">{plan.priceLabel || 'Cotizar plan'}</div>
                    ) : (
                      <div className="text-3xl font-black text-[#0B132B]">
                        RD$ {shown.toLocaleString()}
                        <span className="text-xs font-semibold text-slate-400"> / {plan.period || 'mes'}</span>
                      </div>
                    )}
                    {plan.conditions && <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">{plan.conditions}</p>}
                    <div className="inline-block mt-2 px-3 py-1 rounded-lg bg-[#10B981]/15 text-[#0B132B] text-xs font-extrabold">
                      +{plan.points} puntos / mes
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[#0B132B]">
                      <HardDrive className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      <span>{plan.storageGb}</span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-[#0B132B]">
                      <Users className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span>{plan.concurrentUsers}</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-extrabold uppercase text-[#10B981]">Incluye:</div>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {(plan.covers || []).map((c, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="text-[11px] font-extrabold uppercase text-slate-400">Qué NO cubre:</div>
                    <ul className="space-y-1.5 text-[11px] text-slate-500">
                      {(plan.notCovered || []).map((nc, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <X className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{nc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <EwbLink
                  to={`/cotizar?plan=${encodeURIComponent(hasCampaignDrop ? `${plan.name} (-${campaignPct}% campaña)` : plan.name)}`}
                  className={`mt-6 w-full py-3 rounded-xl text-center text-xs sm:text-sm font-bold block ${
                    plan.popular
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#1e40af]'
                      : 'bg-slate-100 text-[#0B132B] hover:bg-[#0B132B] hover:text-white'
                  }`}
                >
                  Solicitar {plan.name}
                </EwbLink>
              </div>
            );
          })}
        </div>
      </section>

      <section className="py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 border-b border-slate-200">
        <div className="max-w-5xl mx-auto rounded-3xl bg-[#0B132B] text-white p-7 sm:p-10 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/20 text-[#10B981] text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" /> Estrategia de Ahorro a Medida
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">
              ¿Ningún plan fijo encaja contigo? Cotiza tu propio plan.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Nuestro equipo audita tu consumo real de servidores, base de datos y automatizaciones para armarte una tarifa exacta. Paga solo lo justo, nunca pagues de más.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <EwbLink to="/cotizar?plan=Plan%20personalizado" className="px-6 py-4 rounded-2xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] font-extrabold text-xs sm:text-sm text-center inline-flex items-center justify-center gap-2 shadow-lg">
              <MessageCircle className="w-4 h-4" /> Cotiza tu Propio Plan
            </EwbLink>
            <EwbLink to="/nosotros" className="px-6 py-3 rounded-2xl border border-slate-700 hover:border-white text-white font-bold text-xs text-center inline-flex items-center justify-center gap-1.5">
              Solicitar Auditoría Técnica <ArrowRight className="w-3.5 h-3.5" />
            </EwbLink>
          </div>
        </div>
      </section>

      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-5xl mx-auto bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8]">
              <Calculator className="w-4 h-4" /> Simulador de Proyectos y Cuotas
            </div>
            <h2 className="text-2xl font-black text-[#0B132B]">
              {applyCampaignDiscount && campaignActive
                ? `Simulando con descuento de campaña activa (-${campaignPct}%).`
                : 'Simula tu inversión en cuotas de desarrollo.'}
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Valor estimado del proyecto: <strong>RD$ {systemValue.toLocaleString()}</strong>
              </label>
              <input type="range" min={30000} max={250000} step={5000} value={systemValue} onChange={(e) => setSystemValue(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Plazo estimado de pago:</label>
              <div className="grid grid-cols-3 gap-2.5">
                {[3, 6, 12].map((m) => {
                  const pct = (applyCampaignDiscount && campaignActive) ? campaignPct : TERM_DISCOUNTS[m];
                  const active = months === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMonths(m)}
                      className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-extrabold border flex flex-col items-center gap-1 transition-all ${
                        active ? 'bg-[#0B132B] text-white border-[#0B132B] shadow-md' : 'bg-white text-slate-700 border-slate-300 hover:border-[#1D4ED8]'
                      }`}
                    >
                      <span>{m} meses</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${active ? 'bg-[#10B981] text-[#0B132B]' : 'bg-[#10B981]/15 text-[#0B132B]'}`}>
                        -{pct}% dto.
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                *Aplica a proyectos de desarrollo (no acumulable con otras promociones). Las tarifas mensuales de mantenimiento conservan margen neto transparente.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#0B132B] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#10B981]">Resumen Estimado para tu Empresa</span>
              <div className="flex items-baseline justify-between border-b border-slate-800 pb-4">
                <span className="text-sm text-slate-300">Cuota Mensual ({months} meses):</span>
                <span className="text-3xl sm:text-4xl font-black text-white">RD$ {monthlyQuota.toLocaleString()}</span>
              </div>
              <div className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-400"><span>Valor base sin descuento:</span><span>RD$ {systemValue.toLocaleString()}</span></div>
                <div className="flex justify-between font-bold text-[#10B981]">
                  <span>{applyCampaignDiscount && campaignActive ? `Descuento campaña (${effectiveDiscountPct}%):` : `Ahorro por plazo (${effectiveDiscountPct}%):`}</span>
                  <span>- RD$ {discountAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-base font-black pt-3 border-t border-slate-800">
                  <span>INVERSIÓN FINAL:</span><span>RD$ {finalTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <EwbLink to="/nosotros" className="w-full py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-bold text-sm text-center inline-flex items-center justify-center gap-2 shadow-lg">
              Solicitar Auditoría Técnica <ArrowRight className="w-4 h-4" />
            </EwbLink>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}