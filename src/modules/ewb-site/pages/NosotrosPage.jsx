import React, { useState } from 'react';
import {
  Building2, MessageCircle, Video, UserCheck, Send, CheckCircle2,
  ArrowRight, Clock, MapPin, ShieldAlert
} from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { EwbCircularSeal, ArchitecturalCrosshairs } from '../EwbBrandKit.jsx';
import { getWhatsAppHref, getWhatsAppDisplay } from '../state.js';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');

const ALLOWED_SLOTS = [
  '09:30 AM',
  '10:30 AM',
  '11:30 AM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM (Último turno antes de 6:00 PM)',
];

const SAFE_VENUE_TYPES = [
  'Oficina Oficial de su Empresa (Zona Céntrica Santo Domingo)',
  'Centro Comercial / Plaza Pública (Ágora, BlueMall, Sambil, Galería 360)',
  'Restaurante o Café Ejecutivo en el Centro de la Ciudad',
];

export function NosotrosPage() {
  const [meetingMode, setMeetingMode] = useState('virtual'); // 'virtual' | 'presencial'
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState(ALLOWED_SLOTS[0]);
  const [venueType, setVenueType] = useState(SAFE_VENUE_TYPES[0]);
  const [venueName, setVenueName] = useState('');

  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    interest: 'Evaluación Técnica y Cotización de Proyecto',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);


  const [submitError, setSubmitError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    const location =
      meetingMode === 'presencial'
        ? `${venueType}${venueName ? ` — ${venueName}` : ''}`
        : 'Sesión Virtual (1 hora)';
    try {
      const res = await fetch(`${API_BASE}/api/leads/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name, company: form.company, email: form.email, phone: form.phone, interest: form.interest,
          need: `${form.notes}\n\nReunión (${meetingMode}): ${meetingDate} ${meetingTime} — ${location}`,
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'No se pudo enviar.');
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || 'No se pudo enviar. Intenta de nuevo o escríbenos por WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  }

  const bookingWhatsAppHref = getWhatsAppHref(
    meetingMode === 'presencial'
      ? `Hola EWB SYSTEMS, envío una SOLICITUD DE REUNIÓN PRESENCIAL (1 hora) dentro de Santo Domingo.\n• Fecha: ${
          meetingDate || 'Por coordinar'
        }\n• Horario: ${meetingTime}\n• Punto de encuentro autorizado: ${venueType}${
          venueName ? ` (${venueName})` : ''
        }\n• Empresa / Contacto: ${form.company || form.name || 'Cliente Web'}`
      : `Hola EWB SYSTEMS, solicito agendar una EVALUACIÓN TÉCNICA VIRTUAL (1 hora).\n• Fecha: ${
          meetingDate || 'Por coordinar'
        }\n• Horario: ${meetingTime}\n• Empresa / Contacto: ${form.company || form.name || 'Cliente Web'}`
  );

  return (
    <EwbLayout>
      {/* SOBRE NOSOTROS */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#1D4ED8]">
              <Building2 className="w-4 h-4" /> Auditoría Técnica Empresarial · WhatsApp: {getWhatsAppDisplay() || "número no configurado"}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-[#0B132B] leading-tight">
              Audita tu empresa y recibe un plan técnico exacto antes de invertir.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Completa el formulario de auditoría aquí abajo o solicita una sesión virtual o presencial de 1 hora. Si quieres conocer quiénes somos y cómo nacimos, visita la sección <strong>Sobre Nosotros</strong> en{' '}
              <EwbLink to="/#nosotros" className="text-[#1D4ED8] font-bold underline">Inicio</EwbLink>.
            </p>
          </div>
          <div className="lg:col-span-4 flex justify-center">
            <EwbCircularSeal className="w-44 h-44" />
          </div>
        </div>
      </section>

      {/* FORMULARIO + SOLICITUD VIRTUAL / PRESENCIAL */}
      <section className="relative py-16 px-4 sm:px-6 lg:px-8 ewb-grid-dots">
        <ArchitecturalCrosshairs />
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Formulario de Evaluación Técnica */}
          <div className="lg:col-span-7 bg-white/95 backdrop-blur border border-slate-200 rounded-3xl p-7 sm:p-10 shadow-xl">
            <h2 className="text-2xl font-black text-[#0B132B]">Agendar Evaluación Técnica (Sesión de 1 Hora)</h2>
            <p className="text-sm text-slate-500 mt-1 mb-6">
              Completa tus datos para preparar tu diagnóstico técnico y enviarte la propuesta exacta.
            </p>

            {submitted ? (
              <div className="p-8 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/30 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-[#10B981] mx-auto" />
                <h3 className="text-xl font-black text-[#0B132B]">Solicitud Registrada en Titanium ERP</h3>
                <p className="text-sm text-slate-600">
                  Hemos recibido la solicitud de <strong>{form.company || form.name}</strong>. Confirma tu horario directo en nuestro WhatsApp oficial para recibir el pase de sesión.
                </p>
                <a
                  href={bookingWhatsAppHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] text-[#0B132B] text-xs font-extrabold shadow-md"
                >
                  <MessageCircle className="w-4 h-4" /> Confirmar en WhatsApp ({getWhatsAppDisplay() || "número no configurado"})
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {submitError && (
                  <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">{submitError}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Completo *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Ej. Carlos Martínez"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Empresa / Negocio *</label>
                    <input
                      type="text"
                      required
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      placeholder="Ej. Grupo Comercial RD"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Correo Corporativo *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="nombre@empresa.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp / Teléfono *</label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+1 (809) 000-0000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">¿Qué deseas evaluar o cotizar?</label>
                  <select
                    value={form.interest}
                    onChange={(e) => setForm({ ...form, interest: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option>Evaluación Técnica y Cotización de Proyecto</option>
                    <option>Campaña Empresas Fundadoras ($0 Desarrollo Base)</option>
                    <option>Producto B1 / B2 (Web o Tienda + Panel Admin)</option>
                    <option>Producto B3 / B4 / BK (ERP, APIs o Sistema a Medida)</option>
                    <option>Cotizar mi Propio Plan de Operación / DBA</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Detalles de tu operación</label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Cuéntanos qué procesos quieres automatizar..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#1D4ED8]/20"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Registrando solicitud...' : 'Enviar Solicitud de Evaluación Técnica'}
                </button>
              </form>
            )}
          </div>

          {/* TARJETA DE RESERVA VIRTUAL vs SOLICITUD PRESENCIAL */}
          <div className="lg:col-span-5 space-y-5">
            <div
              className={`bg-white rounded-3xl p-7 space-y-5 shadow-md border-2 transition-all duration-300 ${
                meetingMode === 'presencial' ? 'border-red-500 shadow-red-500/10' : 'border-slate-200'
              }`}
            >
              {/* Switch Burbuja Animada entre Virtual y Presencial */}
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                    meetingMode === 'presencial'
                      ? 'bg-red-50 text-red-600 ring-2 ring-red-500'
                      : 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                  }`}
                >
                  {meetingMode === 'presencial' ? (
                    <UserCheck className="w-6 h-6" />
                  ) : (
                    <Video className="w-6 h-6" />
                  )}
                </div>

                <div className="relative inline-flex items-center bg-slate-100 p-1 rounded-full border border-slate-200">
                  <div
                    className={`absolute top-1 bottom-1 w-[108px] rounded-full transition-all duration-300 ease-out shadow-sm ${
                      meetingMode === 'presencial'
                        ? 'translate-x-[108px] bg-red-600'
                        : 'translate-x-0 bg-[#1D4ED8]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setMeetingMode('virtual')}
                    className={`relative z-10 w-[108px] py-1.5 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 transition-colors ${
                      meetingMode === 'virtual' ? 'text-white' : 'text-slate-600'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" /> Virtual
                  </button>
                  <button
                    type="button"
                    onClick={() => setMeetingMode('presencial')}
                    className={`relative z-10 w-[108px] py-1.5 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 transition-colors ${
                      meetingMode === 'presencial' ? 'text-white' : 'text-slate-600'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Presencial
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-black text-[#0B132B]">
                  {meetingMode === 'presencial'
                    ? 'Solicitar Reunión Presencial (Sujeta a Aprobación)'
                    : 'Agendar Evaluación Virtual 1 a 1'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  Sesión estratégica de <strong>1 hora</strong> para revisar todas tus preguntas, arquitectura técnica y presupuesto exacto.
                </p>
              </div>

              {/* Aviso de Política de Movilidad y Seguridad para Reunión Presencial */}
              {meetingMode === 'presencial' && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-950 space-y-1.5">
                  <div className="font-black text-red-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" /> Política de Cobertura y Seguridad Presencial:
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    Por protocolo operativo y de seguridad, <strong>no realizamos traslados fuera de Santo Domingo ni hacia sectores residenciales periféricos o zonas de riesgo</strong>. Las reuniones presenciales se realizan únicamente en <strong>oficinas corporativas oficiales, centros comerciales (plazas) o restaurantes céntricos</strong> de alta concurrencia.
                  </p>
                </div>
              )}

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fecha deseada:</label>
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" /> Horario permitido (9:00 AM a 6:00 PM):
                  </label>
                  <select
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    {ALLOWED_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>

                {meetingMode === 'presencial' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-red-800 mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> Modalidad de Punto Autorizado (Santo Domingo):
                      </label>
                      <select
                        value={venueType}
                        onChange={(e) => setVenueType(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-red-300 text-xs font-semibold bg-white"
                      >
                        {SAFE_VENUE_TYPES.map((v) => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ¿En qué oficina, plaza o restaurante céntrico nos reuniríamos? *
                      </label>
                      <input
                        type="text"
                        value={venueName}
                        onChange={(e) => setVenueName(e.target.value)}
                        placeholder="Ej. Ágora Mall, Torre Empresarial Piantini, Restaurante..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </>
                )}
              </div>

              <a
                href={bookingWhatsAppHref}
                target="_blank"
                rel="noreferrer"
                className={`w-full py-3.5 rounded-xl text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md ${
                  meetingMode === 'presencial'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#0B132B] hover:bg-[#1D4ED8]'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                {meetingMode === 'presencial'
                  ? 'Enviar Solicitud Presencial por WhatsApp'
                  : 'Agendar Evaluación Virtual por WhatsApp'}{' '}
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}
