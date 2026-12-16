import React from 'react';
import { Rocket, CheckCircle2, Megaphone, Award, ArrowRight, MessageCircle } from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { getCampaign, getWhatsAppHref } from '../state.js';

export function CampanaPage() {
  const campaign = getCampaign();
  const totalSlots = campaign.totalDirectSlots || 6;
  const remaining = campaign.slotsRemaining ?? 4;
  const used = totalSlots - remaining;

  return (
    <EwbLayout>
      <section className="py-16 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[#0B132B] text-xs font-extrabold">
            <Rocket className="w-4 h-4 text-[#1D4ED8]" /> Edición Limitada 2026 · {remaining} de {totalSlots} Cupos Directos Disponibles
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-[#0B132B] leading-tight">
            Campaña Empresas Fundadoras: Desarrollo Base $0 + 50% de Descuento General.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Seleccionamos únicamente <strong>6 empresas fundadoras directas</strong> para construir su sistema operativo o plataforma web sin cobrar costo inicial de desarrollo (solo asumes tu plan de operación cloud). Además, todas las demás empresas reciben un <strong>50% de descuento fundador</strong> sobre el valor base.
          </p>

          {/* Barra visual de los 6 cupos exactos */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-black text-[#0B132B]">Estado en Vivo de los 6 Cupos Directos:</span>
              <span className="text-xs font-extrabold text-[#1D4ED8]">{used} asignados · {remaining} disponibles</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {[
                { label: 'Cupo #1', status: 'Asignado', note: 'MUDOM (Mudanzas Dominicana)' },
                { label: 'Cupo #2', status: 'Mención Honorífica', note: 'Proyecto Fundador Familiar' },
                { label: 'Cupo #3', status: 'Disponible', open: true },
                { label: 'Cupo #4', status: 'Disponible', open: true },
                { label: 'Cupo #5', status: 'Disponible', open: true },
                { label: 'Cupo #6', status: 'Disponible', open: true },
              ].map((slot, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border text-center space-y-1 ${
                    slot.open
                      ? 'bg-[#10B981]/10 border-[#10B981] text-[#0B132B]'
                      : 'bg-[#0B132B] border-[#0B132B] text-white'
                  }`}
                >
                  <div className="text-xs font-black">{slot.label}</div>
                  <div className={`text-[11px] font-bold ${slot.open ? 'text-[#10B981]' : 'text-sky-300'}`}>
                    {slot.status}
                  </div>
                  {slot.note && <div className="text-[10px] text-slate-300 leading-tight">{slot.note}</div>}
                </div>
              ))}
            </div>
          </div>

          {/* Sorteo de 10 cupos adicionales en Megaphone */}
          <div className="bg-[#0B132B] text-white rounded-3xl p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#10B981]">
                <Megaphone className="w-4 h-4" /> Segunda Fase · Sorteo Oficial en Megaphone
              </div>
              <h2 className="text-2xl font-black">
                +10 Cupos Adicionales se sortearán en nuestro Megaphone al cerrar los 6 primeros.
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Apenas se completen los 6 cupos directos, anunciaremos el sorteo de <strong>10 cupos extra</strong> entre quienes sigan nuestra cuenta oficial y comenten la palabra clave de la campaña.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col gap-3">
              <a
                href={getWhatsAppHref('Hola EWB SYSTEMS, quiero postular mi empresa a uno de los cupos disponibles de la Campaña Empresas Fundadoras.')}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 px-5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] font-extrabold text-xs sm:text-sm text-center inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" /> Postular por WhatsApp
              </a>
              <EwbLink
                to="/nosotros"
                className="w-full py-3 px-5 rounded-xl border border-slate-700 hover:border-white text-white font-bold text-xs sm:text-sm text-center inline-flex items-center justify-center gap-2"
              >
                Agendar Sesión de Evaluación <ArrowRight className="w-4 h-4" />
              </EwbLink>
            </div>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}

