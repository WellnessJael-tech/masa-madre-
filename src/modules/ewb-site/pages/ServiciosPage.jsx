import React, { useState } from 'react';
import {
  Download, CheckCircle2, XCircle, ArrowRight, Sparkles, TrendingUp, MessageCircle, Server
} from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { getWhatsAppHref } from '../state.js';

const CORE_PRODUCTS = [
  {
    code: 'B1',
    badge: 'Producto B1 · Arranque Automatizado',
    name: 'Sistema Web / E-Commerce Automatizado Base',
    rangeLabel: 'RD$ 30,000 – RD$ 45,000',
    minBaseDop: 30000,
    founderMinDop: 15000,
    releaseMonths: 12,
    summary: 'Landing page de alta conversión o tienda online conectada a flujos automatizados de pedidos, citas y WhatsApp.',
    includes: [
      'Diseño web arquitectónico responsive (móvil y escritorio)',
      'Flujo automatizado de pedidos, reservas o cotizaciones',
      'Despliegue en AWS Amplify con SSL y latencia <40ms',
    ],
    excludes: [
      'NO incluye panel administrativo propio (se gestiona ligero)',
      'NO incluye contabilidad fiscal, nómina ni inventario multi-sucursal',
    ],
    upgradePath: 'Al crecer tu operación, subes a B2 pagando solo la diferencia menos descuento por antigüedad.',
  },
  {
    code: 'B2',
    badge: 'Producto B2 · Control & Panel Admin',
    name: 'Plataforma Web + Panel Administrativo Completo',
    rangeLabel: 'RD$ 45,000 – RD$ 75,000',
    minBaseDop: 45000,
    founderMinDop: 22500,
    releaseMonths: 14,
    popular: true,
    summary: 'Todo lo de B1 más tu centro de control para administrar pedidos, clientes, gráficas y cambiar banners o fotos sin costo extra.',
    includes: [
      'Todo lo incluido en el Producto B1',
      'Panel Administrativo para gestionar pedidos, estados y clientes',
      'Gráficas en tiempo real + edición libre de banners y catálogo',
    ],
    excludes: [
      'NO incluye contabilidad fiscal completa (NCF/DGII) ni nómina',
      'Límite estándar de hasta 5 roles administrativos',
    ],
    upgradePath: 'Cuando necesites ERP interno y facturación automatizada, asciendes a B3 con descuento de fidelidad.',
  },
  {
    code: 'B3',
    badge: 'Producto B3 · Operación Empresarial',
    name: 'Sistema Interno ERP / CRM a Medida',
    rangeLabel: 'RD$ 90,000 – RD$ 160,000',
    minBaseDop: 90000,
    founderMinDop: 45000,
    releaseMonths: 18,
    summary: 'Software operativo centralizado para controlar inventarios, facturación, cobros recurrentes, empleados y sucursales.',
    includes: [
      'Módulos ERP/CRM diseñados exactamente para tu flujo',
      'Control de inventarios, facturación y alertas de cobro/mora',
      'Permisos por departamento y bitácora de auditoría inmutable',
    ],
    excludes: [
      'NO incluye App móvil nativa iOS/Android',
      'Integraciones bancarias o ERPs externos se cotizan por tamaño',
    ],
    upgradePath: 'Para integrar App móvil, APIs públicas y múltiples unidades, evolucionas a B4.',
  },
  {
    code: 'B4 / BK',
    badge: 'Productos B4 & Especial BK',
    name: 'Suite Integral (Web + ERP + App) y Sistemas de Alto Impacto',
    rangeLabel: 'RD$ 180,000+ / Cotización BK',
    minBaseDop: 180000,
    founderMinDop: 90000,
    releaseMonths: 24,
    summary: 'Ecosistemas completos o plataformas especiales (BK) que manejan tráfico masivo o generan ahorros millonarios a la empresa.',
    includes: [
      'Web Storefront + ERP Corporativo + App / APIs conectadas',
      'Delimitación exacta por consumo, tráfico y ahorro generado',
      'Cluster de base de datos cifrado AES-256 y liberación de código',
    ],
    excludes: [
      'Costos de licencias de terceros (pasarelas, SMS masivos, etc.)',
    ],
    upgradePath: 'Se cotiza directamente mediante Auditoría Técnica de 1 hora.',
  },
];

const MICRO_MAINTENANCE_POINTS = [
  { task: 'Cambiar foto de banner, galería o textos de sección', pts: '2 pts', sizeLimit: 'Hasta 5 imágenes optimizadas', refDop: 'RD$ 1,500' },
  { task: 'Ajuste de paleta de colores, tipografía o botones CTA', pts: '3 pts', sizeLimit: '1 vista o componente', refDop: 'RD$ 2,200' },
  { task: 'Crear nueva landing page promocional o formulario', pts: '8 pts', sizeLimit: '1 página estática conectada', refDop: 'RD$ 6,500' },
  { task: 'Auditoría de velocidad móvil y limpieza de base de datos', pts: '12 pts', sizeLimit: 'Bases de datos hasta 50 GB', refDop: 'RD$ 9,000' },
  { task: 'Integración de Base de Datos Gestionada y Topología', pts: '45 pts', sizeLimit: 'Requiere plan con bolsa acumulada', refDop: 'RD$ 28,000' },
  { task: 'Módulo CRM / API Externa o ERP a Medida', pts: '60+ pts / Cotizado', sizeLimit: 'Se cotiza según tamaño y alcance', refDop: 'Cotización exacta' },
];

export function ServiciosPage() {
  const [founderDiscountActive, setFounderDiscountActive] = useState(true);
  const [hasActiveSub, setHasActiveSub] = useState(false);

  function downloadCatalogDoc() {
    const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"/><title>EWB SYSTEMS — Productos (B1–BK) y Tabla de Micro-Mantenimiento</title>
<style>body{font-family:Arial,sans-serif;color:#0B132B;max-width:860px;margin:32px auto;padding:0 20px;line-height:1.5}
h1{border-bottom:3px solid #1D4ED8;padding-bottom:10px}h2{color:#1D4ED8;margin-top:26px}
table{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px}th,td{border:1px solid #CBD5E1;padding:9px;text-align:left}
th{background:#0B132B;color:#fff}.box{background:#F8FAFC;border-left:4px solid #10B981;padding:12px;margin-top:18px;font-size:13px}</style>
</head><body>
<h1>EWB SYSTEMS — Catálogo de Productos y Tabla de Puntos</h1>
<p><strong>Nota Comercial:</strong> Los sistemas completos (B1–BK) se cotizan según tamaño y consumo. Durante la Campaña Empresas Fundadoras aplica un <strong>50% de descuento</strong> sobre el valor mínimo base.</p>
<h2>1. Productos Base (B1 – BK)</h2>
<table><thead><tr><th>Nivel</th><th>Producto</th><th>Rango Estimado</th><th>Con 50% Fundador</th><th>Límites</th></tr></thead><tbody>
${CORE_PRODUCTS.map(p => `<tr><td><strong>${p.code}</strong></td><td>${p.name}</td><td>${p.rangeLabel}</td><td>Desde RD$ ${p.founderMinDop.toLocaleString()}</td><td>${p.excludes[0]}</td></tr>`).join('')}
</tbody></table>
<h2>2. Tabla de Micro-Mantenimiento y Mejoras Canjeables por Puntos</h2>
<table><thead><tr><th>Cambio / Servicio</th><th>Costo en Puntos</th><th>Límite de Tamaño</th><th>Valor Referencial</th></tr></thead><tbody>
${MICRO_MAINTENANCE_POINTS.map(m => `<tr><td><strong>${m.task}</strong></td><td>${m.pts}</td><td>${m.sizeLimit}</td><td>${m.refDop}</td></tr>`).join('')}
</tbody></table>
<div class="box"><strong>Documento 2 — Hoja de Evolución:</strong> Cada cotización incluye un mapa de mejoras futuras que puedes desbloquear con descuentos acumulados por antigüedad y puntos.</div>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'EWB-Productos-y-MicroMantenimiento-Puntos.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <EwbLayout>
      <section className="py-14 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#1D4ED8]">
              Productos (B1 – BK) & Micro-Mantenimiento por Puntos
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-[#0B132B]">
              Productos cotizados a tu medida con descuentos acumulables.
            </h1>
            <p className="text-base text-slate-600">
              Cada cotización incluye tu alcance exacto y una segunda hoja de mejoras futuras que puedes activar usando tus puntos mensuales.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadCatalogDoc}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white font-bold text-sm shadow-lg transition-all shrink-0"
          >
            <Download className="w-4 h-4 text-[#10B981]" />
            Descargar Especificaciones y Puntos
          </button>
        </div>
      </section>

      {/* SIMULADOR DE DESCUENTOS */}
      <section className="py-6 px-4 sm:px-6 lg:px-8 bg-[#0B132B] text-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#10B981]">
              Descuentos Activos en Productos
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Activa tus beneficios para ver el valor mínimo base sin contar extras:
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFounderDiscountActive(!founderDiscountActive)}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                founderDiscountActive
                  ? 'bg-[#10B981] text-[#0B132B] border-[#10B981]'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              {founderDiscountActive ? '50% Campaña Fundadores Activo' : 'Aplicar 50% Campaña Fundadores'}
            </button>

            <button
              type="button"
              onClick={() => setHasActiveSub(!hasActiveSub)}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                hasActiveSub
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              {hasActiveSub ? 'Suscriptor Activo (-15% Extra)' : '+ Simular Suscripción Activa (-15%)'}
            </button>
          </div>
        </div>
      </section>

      {/* TARJETAS DE PRODUCTOS B1 - BK */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-7">
          {CORE_PRODUCTS.map((prod) => {
            let computedMin = prod.minBaseDop;
            if (founderDiscountActive) computedMin = Math.round(computedMin * 0.5);
            if (hasActiveSub) computedMin = Math.round(computedMin * 0.85);

            return (
              <div
                key={prod.code}
                className={`rounded-3xl border-2 p-7 flex flex-col justify-between bg-white shadow-sm ${
                  prod.popular ? 'border-[#1D4ED8]' : 'border-slate-200'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-xs font-extrabold">
                      {prod.badge}
                    </span>
                    <span className="text-xs font-bold text-slate-500">Cotizado por tamaño</span>
                  </div>

                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#0B132B]">{prod.name}</h2>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{prod.summary}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-xs font-bold text-slate-500">
                      Rango estimado: <span className="text-[#0B132B]">{prod.rangeLabel}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-black text-[#1D4ED8]">
                        Desde RD$ {computedMin.toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">(valor mínimo sin extras)</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#10B981]">Qué incluye:</div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                      {prod.includes.map((inc, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Límites explícitos:</div>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {prod.excludes.map((exc, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <XCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <span>{exc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#0B132B] flex items-start gap-2">
                    <TrendingUp className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{prod.upgradePath}</span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-bold text-slate-500">
                    Código fuente libre a los {prod.releaseMonths} meses
                  </span>
                  <a
                    href={getWhatsAppHref(`Hola EWB, quiero cotizar un producto nivel ${prod.code} (${prod.name}).`)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#10B981]" /> Cotizar {prod.code}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TABLA DE MICRO-MANTENIMIENTO Y MEJORAS POR PUNTOS */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black text-[#0B132B]">
                Tabla de Micro-Mantenimiento y Cambios por Puntos
              </h2>
              <p className="text-sm text-slate-600">
                Así consumes los puntos que genera tu plan mensual. Los sistemas grandes se cotizan según tamaño.
              </p>
            </div>
            <EwbLink to="/planes" className="text-sm font-bold text-[#1D4ED8] hover:underline">
              Ver cuántos puntos da cada plan →
            </EwbLink>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0B132B] text-white">
                  <th className="py-3.5 px-5 font-bold">Cambio o Mantenimiento</th>
                  <th className="py-3.5 px-5 font-bold">Puntos</th>
                  <th className="py-3.5 px-5 font-bold">Límite de Tamaño</th>
                  <th className="py-3.5 px-5 font-bold">Valor Referencial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {MICRO_MAINTENANCE_POINTS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5 font-semibold text-[#0B132B]">{row.task}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-md bg-[#10B981]/15 text-[#0B132B] font-extrabold text-xs">
                        {row.pts}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-slate-500 text-xs">{row.sizeLimit}</td>
                    <td className="py-3.5 px-5 text-slate-700 font-bold">{row.refDop}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}
