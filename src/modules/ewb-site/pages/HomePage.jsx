import React, { useState } from 'react';
import {
  Rocket, ArrowRight, Shield, Database, Cpu, Activity,
  Layers, Lock, Zap, Building2, Code2
} from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { EwbCircularSeal, ArchitecturalCrosshairs } from '../EwbBrandKit.jsx';
import { getCampaign } from '../state.js';

const ENGINES = [
  {
    id: 'titanium',
    name: 'Titanium Core ERP',
    shortTitle: 'TITANIUM',
    shortSub: 'Core ERP',
    tag: 'Núcleo Operativo',
    metric: '100% Automatizado',
    desc: 'Control centralizado de clientes, suscripciones, inventarios, proyectos y métricas ejecutivas en tiempo real.',
    icon: Cpu,
  },
  {
    id: 'teseo',
    name: 'Motor Teseo',
    shortTitle: 'TESEO',
    shortSub: 'Finanzas',
    tag: 'Finanzas & Cuotas',
    metric: '0% Error Contable',
    desc: 'Cálculo exacto de financiamiento sin descapitalización, cupones, pagos adelantados, mora y facturación con hash SHA-256.',
    icon: Zap,
  },
  {
    id: 'sentinel',
    name: 'Motor Sentinel',
    shortTitle: 'SENTINEL',
    shortSub: 'Cloud 24/7',
    tag: 'Vigilancia 24/7',
    metric: '< 40ms Latencia',
    desc: 'Monitoreo continuo de disponibilidad, certificados SSL, tráfico anómalo y alertas instantáneas ante caídas.',
    icon: Activity,
  },
  {
    id: 'fortress',
    name: 'Motor Fortress',
    shortTitle: 'FORTRESS',
    shortSub: 'DB & Backups',
    tag: 'Blindaje & Backups',
    metric: 'AES-256-GCM',
    desc: 'Respaldos automáticos programados según tu plan (diario o cada 6h), cifrado de grado bancario y aislamiento de datos.',
    icon: Lock,
  },
  {
    id: 'masamadre',
    name: 'Masa Madre Cloud',
    shortTitle: 'MASA MADRE',
    shortSub: 'Orquestador',
    tag: 'Despliegue Modular',
    metric: 'SLA 99.9%',
    desc: 'Arquitectura desacoplada que permite escalar de una web corporativa (B1) a un ecosistema ERP completo (B4/BK) sin reconstruir.',
    icon: Layers,
  },
];

export function HomePage() {
  const campaign = getCampaign();
  const [selectedId, setSelectedId] = useState('teseo');
  const selectedEngine = ENGINES.find((e) => e.id === selectedId) || ENGINES[0];

  return (
    <EwbLayout>
      {/* HERO ARCHITECTURAL + MOTION GRAPHICS DE TARJETAS */}
      <section className="relative ewb-grid-dots border-b border-slate-200 overflow-hidden">
        <ArchitecturalCrosshairs />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Izquierda: Propuesta de Valor */}
            <div className="lg:col-span-6 space-y-7 ewb-reveal">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-[#0B132B] text-xs font-bold">
                  <Rocket className="w-4 h-4 text-[#1D4ED8]" />
                  {campaign.title || 'Campaña Empresas Fundadoras 2026'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-300 text-slate-700 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping" />
                  50% DTO. Activo + {campaign.slotsRemaining ?? 6} cupos $0
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-black tracking-tight text-[#0B132B] leading-[1.06]">
                Ingeniería de Software que Opera en{' '}
                <span className="text-[#1D4ED8]">Piloto Automático.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Construimos desde plataformas web automatizadas (<strong>B1</strong>) hasta ecosistemas ERP corporativos con APIs e inteligencia de datos (<strong>B4 / BK</strong>), con opción de{' '}
                <strong className="text-[#0B132B]">propiedad del código fuente</strong> al cumplir tu plazo acordado.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
                <EwbLink
                  to="/campana"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-bold text-sm sm:text-base shadow-lg shadow-[#1D4ED8]/25 transition-all hover:-translate-y-0.5"
                >
                  <Rocket className="w-5 h-5" />
                  Postular a Campaña Fundadores
                </EwbLink>

                <EwbLink
                  to="/servicios"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-white hover:bg-slate-50 text-[#0B132B] border-2 border-[#0B132B] font-bold text-sm sm:text-base transition-all hover:-translate-y-0.5"
                >
                  Lleva tu empresa al siguiente nivel
                  <ArrowRight className="w-5 h-5 text-[#1D4ED8]" />
                </EwbLink>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 max-w-lg">
                <div>
                  <div className="text-2xl font-black text-[#0B132B]">99.9%</div>
                  <div className="text-xs font-medium text-slate-500">Disponibilidad SLA</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-[#1D4ED8]">B1 → BK</div>
                  <div className="text-xs font-medium text-slate-500">Escalabilidad Exacta</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-[#10B981]">AES-256</div>
                  <div className="text-xs font-medium text-slate-500">Backups Cifrados</div>
                </div>
              </div>
            </div>

            {/* Derecha: Diagrama Original de Tarjetas Rectangulares con Pulsos Animados */}
            <div className="lg:col-span-6">
              <div className="bg-white/90 backdrop-blur border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-xl space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Arquitectura Conectada · Selecciona un motor
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#10B981]">
                    <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" /> En Línea
                  </span>
                </div>

                {/* Lienzo Interactivo con Tarjetas Rectangulares y Líneas SVG */}
                <div className="relative h-[300px] sm:h-[320px] rounded-2xl ewb-grid-dots border border-slate-200/80 overflow-hidden select-none">
                  {/* Líneas discontinuas animadas detrás de las tarjetas */}
                  <svg viewBox="0 0 500 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                    {/* Superior Izquierda (TESEO) */}
                    <path
                      d="M 165 65 L 185 65 L 235 140"
                      fill="none"
                      stroke={selectedId === 'teseo' ? '#1D4ED8' : '#10B981'}
                      strokeWidth={selectedId === 'teseo' ? '3' : '2'}
                      className="ewb-animate-dash"
                    />
                    {/* Superior Derecha (SENTINEL) */}
                    <path
                      d="M 335 65 L 315 65 L 265 140"
                      fill="none"
                      stroke={selectedId === 'sentinel' ? '#1D4ED8' : '#10B981'}
                      strokeWidth={selectedId === 'sentinel' ? '3' : '2'}
                      className="ewb-animate-dash"
                    />
                    {/* Inferior Izquierda (FORTRESS) */}
                    <path
                      d="M 165 255 L 185 255 L 235 180"
                      fill="none"
                      stroke={selectedId === 'fortress' ? '#1D4ED8' : '#94A3B8'}
                      strokeWidth={selectedId === 'fortress' ? '3' : '2'}
                      className="ewb-animate-dash"
                    />
                    {/* Inferior Derecha (MASA MADRE) */}
                    <path
                      d="M 335 255 L 315 255 L 265 180"
                      fill="none"
                      stroke={selectedId === 'masamadre' ? '#1D4ED8' : '#10B981'}
                      strokeWidth={selectedId === 'masamadre' ? '3' : '2'}
                      className="ewb-animate-dash"
                    />
                  </svg>

                  {/* Tarjeta Superior Izquierda: TESEO */}
                  <button
                    type="button"
                    onClick={() => setSelectedId('teseo')}
                    className={`absolute top-4 left-3 sm:left-5 w-[142px] sm:w-[162px] p-3 sm:p-3.5 rounded-2xl text-left transition-all bg-white ${
                      selectedId === 'teseo'
                        ? 'border-2 border-[#1D4ED8] ring-4 ring-[#10B981]/20 shadow-md'
                        : 'border border-slate-200 hover:border-[#1D4ED8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${selectedId === 'teseo' ? 'bg-[#1D4ED8]' : 'bg-[#10B981]'}`} />
                      <span className="font-black text-xs sm:text-sm text-[#0B132B] tracking-tight">TESEO</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 pl-4">Finanzas</div>
                  </button>

                  {/* Tarjeta Superior Derecha: SENTINEL */}
                  <button
                    type="button"
                    onClick={() => setSelectedId('sentinel')}
                    className={`absolute top-4 right-3 sm:right-5 w-[142px] sm:w-[162px] p-3 sm:p-3.5 rounded-2xl text-left transition-all bg-white ${
                      selectedId === 'sentinel'
                        ? 'border-2 border-[#1D4ED8] ring-4 ring-[#10B981]/20 shadow-md'
                        : 'border border-slate-200 hover:border-[#1D4ED8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${selectedId === 'sentinel' ? 'bg-[#1D4ED8]' : 'bg-[#10B981]'}`} />
                      <span className="font-black text-xs sm:text-sm text-[#0B132B] tracking-tight">SENTINEL</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 pl-4">Cloud 24/7</div>
                  </button>

                  {/* Tarjeta Central: TITANIUM Core ERP */}
                  <button
                    type="button"
                    onClick={() => setSelectedId('titanium')}
                    className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[166px] sm:w-[186px] p-4 rounded-2xl text-left transition-all bg-[#0B132B] text-white shadow-xl ${
                      selectedId === 'titanium'
                        ? 'border-2 border-[#1D4ED8] ring-4 ring-[#1D4ED8]/25 scale-105'
                        : 'border-2 border-[#1D4ED8]/70 hover:scale-105'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                      <span className="font-black text-xs sm:text-sm tracking-wide">TITANIUM</span>
                    </div>
                    <div className="text-xs text-sky-300 font-semibold mt-0.5 pl-4">Core ERP</div>
                  </button>

                  {/* Tarjeta Inferior Izquierda: FORTRESS */}
                  <button
                    type="button"
                    onClick={() => setSelectedId('fortress')}
                    className={`absolute bottom-4 left-3 sm:left-5 w-[142px] sm:w-[162px] p-3 sm:p-3.5 rounded-2xl text-left transition-all bg-white ${
                      selectedId === 'fortress'
                        ? 'border-2 border-[#1D4ED8] ring-4 ring-[#10B981]/20 shadow-md'
                        : 'border border-slate-200 hover:border-[#1D4ED8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${selectedId === 'fortress' ? 'bg-[#1D4ED8]' : 'bg-[#10B981]'}`} />
                      <span className="font-black text-xs sm:text-sm text-[#0B132B] tracking-tight">FORTRESS</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 pl-4">DB & Backups</div>
                  </button>

                  {/* Tarjeta Inferior Derecha: MASA MADRE */}
                  <button
                    type="button"
                    onClick={() => setSelectedId('masamadre')}
                    className={`absolute bottom-4 right-3 sm:right-5 w-[142px] sm:w-[162px] p-3 sm:p-3.5 rounded-2xl text-left transition-all bg-white ${
                      selectedId === 'masamadre'
                        ? 'border-2 border-[#1D4ED8] ring-4 ring-[#10B981]/20 shadow-md'
                        : 'border border-slate-200 hover:border-[#1D4ED8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${selectedId === 'masamadre' ? 'bg-[#1D4ED8]' : 'bg-[#10B981]'}`} />
                      <span className="font-black text-xs sm:text-sm text-[#0B132B] tracking-tight">MASA MADRE</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 pl-4">Orquestador</div>
                  </button>
                </div>

                {/* Detalle Inferior del Motor Seleccionado */}
                <div className="p-4 rounded-2xl bg-[#0B132B] text-white space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                        {selectedEngine.tag}
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold">{selectedEngine.name}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-xs font-bold shrink-0">
                      {selectedEngine.metric}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {selectedEngine.desc}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECCIÓN 2: ESCALABILIDAD B1 -> B4 + BK */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#1D4ED8]">
              Arquitectura Empresarial
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#0B132B]">
              Empieza ligero hoy y escala a ERP completo sin botar tu inversión.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-3xl border border-slate-200 bg-slate-50/60 hover:border-[#1D4ED8] transition-all space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-[#0B132B]">Ascenso B1 → B2 → B3 → B4</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Inicia con un sistema automatizado B1 y, cuando tu negocio crezca, sube a B2 (con panel administrativo completo) o B3/B4 pagando <strong>solo la diferencia</strong> menos descuento por antigüedad.
              </p>
            </div>

            <div className="p-7 rounded-3xl border border-slate-200 bg-slate-50/60 hover:border-[#1D4ED8] transition-all space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                <Code2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-[#0B132B]">Código Fuente al Cumplir Plazo</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Financia tu sistema sin descapitalizarte (ahorras más si liquidas rápido). Al cumplir el tiempo acordado, obtienes el <strong>código fuente prácticamente gratis</strong>.
              </p>
            </div>

            <div className="p-7 rounded-3xl border border-slate-200 bg-slate-50/60 hover:border-[#1D4ED8] transition-all space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#0B132B] text-white flex items-center justify-center">
                <Database className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-[#0B132B]">Consola Cloud del Cliente</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Supervisa tus servicios vivos, consumo de servidor, alertas de capacidad, reportes de seguridad y canje de puntos mensuales desde tu cuenta.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECCIÓN 3: SOBRE NOSOTROS (QUIÉNES SOMOS, CÓMO NACIMOS Y CÓMO TRABAJAMOS) */}
      <section id="nosotros" className="py-16 ewb-grid-lines border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 shadow-sm space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-3 flex justify-center">
                <EwbCircularSeal className="w-40 h-40 sm:w-44 sm:h-44 ewb-animate-float" />
              </div>
              <div className="lg:col-span-9 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  <Building2 className="w-4 h-4" /> Sobre Nosotros · EWB Systems
                </div>
                <h3 className="text-2xl sm:text-3xl font-black text-[#0B132B]">
                  “Ingeniería exacta para que el dueño dirija su empresa, no su servidor.”
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  <strong>EWB (Efficient Workflow Builder)</strong> nació para resolver un problema real: muchas empresas pagan sistemas lentos, hojas de Excel desconectadas o desarrollos caros sin soporte. Unificamos desarrollo web, ERPs operativos, automatización financiera y gestión cloud bajo un mismo estándar transparente.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">01 · Cómo nacimos</span>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Construimos herramientas reales primero para operaciones reales en República Dominicana: cobros verificables, respaldos cifrados y paneles claros sin complicaciones técnicas.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#10B981]">02 · Cómo trabajamos</span>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Empezamos con una <strong>Auditoría Técnica</strong> de tus procesos, cotizamos por alcance exacto, desplegamos por etapas y vigilamos tu sistema 24/7 con respaldos automatizados.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B132B]">03 · Seguridad y pagos</span>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Tus pagos con tarjeta los procesa directamente Stripe bajo estándar PCI-DSS (EWB nunca almacena tu tarjeta ni CVV), y las transferencias se validan con comprobante SHA-256 en tu portal.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <EwbLink
                to="/nosotros"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-sm font-bold transition-colors"
              >
                Solicitar Auditoría de mi Empresa <ArrowRight className="w-4 h-4" />
              </EwbLink>
              <EwbLink
                to="/servicios"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-sm font-bold transition-colors"
              >
                Explorar Servicios
              </EwbLink>
              <EwbLink
                to="/planes"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 hover:border-[#0B132B] text-[#0B132B] text-sm font-bold transition-colors"
              >
                Ver Planes de Operación
              </EwbLink>
            </div>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}
