import React, { useEffect, useState } from 'react';
import {
  Building2, Briefcase, ClipboardList, CalendarCheck, Check, ArrowLeft, ArrowRight,
  Send, CheckCircle2, MessageCircle, Video, User,
} from 'lucide-react';
import { titaniumApi } from '@/services/titaniumApi.js';
import { EwbLayout, EwbLink, navigateEwb } from '../EwbLayout.jsx';
import { AuthForm } from '../AuthForm.jsx';
import { getToken, getUser } from '../session.js';
import { getWhatsAppHref } from '../state.js';

const DRAFT_KEY = 'ewb_quote_draft';

const STEPS = [
  { id: 1, label: 'Contacto', hint: 'Datos de contacto y empresa', icon: Building2 },
  { id: 2, label: 'Negocio', hint: 'Perfil del negocio', icon: Briefcase },
  { id: 3, label: 'Visión', hint: 'Diagnóstico y visión del sistema', icon: ClipboardList },
  { id: 4, label: 'Reunión', hint: 'Agenda y confirmación', icon: CalendarCheck },
];

const INDUSTRIES = [
  'Comercio / Retail', 'Restaurante / Cafetería', 'Salud / Clínica', 'Educación', 'Construcción / Ingeniería',
  'Logística / Transporte', 'Servicios profesionales', 'Manufactura / Industria', 'Tecnología / Telecom', 'Otro',
];
const TIME_SLOTS = ['Mañana (9:00 – 12:00)', 'Tarde (2:00 – 5:00)', 'Noche (6:00 – 8:00)'];
const PLATFORMS = ['Meet', 'Zoom', 'WhatsApp'];

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]';
const labelCls = 'block text-xs font-bold text-slate-700 mb-1';

const EMPTY = {
  fullName: '', phone: '', email: '', company: '', location: '',
  industry: '', branches: 1, usersCount: 1,
  painPoints: '', wishes: '', description: '',
  wantsMeeting: false, meetingDate: '', meetingTime: TIME_SLOTS[0], meetingPlatform: 'Meet',
  planInterest: '',
};

function loadDraft() {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') };
  } catch {
    return { ...EMPTY };
  }
}

// Borrador + cuenta + ?plan= / ?producto= de los botones "Cotizar".
function initialForm() {
  const f = loadDraft();
  const q = new URLSearchParams(window.location.search);
  const user = getUser();
  return {
    ...f,
    fullName: f.fullName || user?.name || '',
    email: f.email || user?.email || '',
    company: f.company || user?.company || '',
    planInterest: q.get('plan') || q.get('producto') || f.planInterest,
  };
}

function Stepper({ current }) {
  return (
    <ol className="flex items-start justify-between gap-1" aria-label="Progreso de la solicitud">
      {STEPS.map((s, i) => {
        const done = current > s.id;
        const active = current === s.id;
        const Icon = s.icon;
        return (
          <li key={s.id} className="flex-1 flex flex-col items-center relative" aria-current={active ? 'step' : undefined}>
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-5 right-1/2 w-full h-0.5 -z-0 ${current >= s.id ? 'bg-[#10B981]' : 'bg-slate-200'}`}
              />
            )}
            <span
              className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                done
                  ? 'bg-[#10B981] border-[#10B981] text-[#0B132B]'
                  : active
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-lg shadow-[#1D4ED8]/30'
                  : 'bg-white border-slate-300 text-slate-400'
              }`}
            >
              {done ? <Check className="w-5 h-5" /> : <Icon className="w-4.5 h-4.5" />}
            </span>
            <span className={`mt-2 text-[11px] font-extrabold ${active ? 'text-[#1D4ED8]' : done ? 'text-[#0B132B]' : 'text-slate-400'}`}>
              <span className="hidden sm:inline">Paso {s.id} · </span>{s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Summary({ form }) {
  const rows = [
    ['Contacto', `${form.fullName} · ${form.phone} · ${form.email}`],
    ['Empresa', `${form.company}${form.location ? ` — ${form.location}` : ''}`],
    ['Rubro', `${form.industry} · ${form.branches} sucursal(es) · ${form.usersCount} usuario(s)`],
    ['Lo que quiere', form.description],
    ['Videollamada', form.wantsMeeting ? `${form.meetingDate} · ${form.meetingTime} · ${form.meetingPlatform}` : 'No solicitada'],
  ];
  return (
    <dl className="rounded-2xl border border-slate-200 bg-slate-50 divide-y divide-slate-200 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="px-4 py-2.5 grid sm:grid-cols-4 gap-1">
          <dt className="text-xs font-extrabold text-slate-500">{k}</dt>
          <dd className="sm:col-span-3 text-[#0B132B] whitespace-pre-wrap break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CotizarPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [needAuth, setNeedAuth] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'number' ? Number(e.target.value) : e.target.value }));
  const [minDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));

  function validate(n) {
    if (n === 1) {
      if (!form.fullName.trim() || !form.company.trim()) return 'Indica tu nombre completo y el nombre de la empresa.';
      if (form.phone.replace(/\D/g, '').length < 10) return 'Ingresa un teléfono / WhatsApp válido (con código de área).';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Ingresa un correo válido.';
    }
    if (n === 2) {
      if (!form.industry) return 'Selecciona a qué se dedica tu negocio.';
      if (form.branches < 1 || form.usersCount < 1) return 'Sucursales y usuarios deben ser al menos 1.';
    }
    if (n === 3 && form.description.trim().length < 10) return 'Cuéntanos con tus palabras qué quieres que haga tu sistema (mínimo una frase).';
    if (n === 4 && form.wantsMeeting && (!form.meetingDate || !form.meetingPlatform)) return 'Elige fecha y plataforma para tu videollamada.';
    return '';
  }

  function next() {
    const msg = validate(step);
    setError(msg);
    if (!msg) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function submit() {
    const msg = validate(4);
    setError(msg);
    if (msg) return;
    if (!getToken()) {
      setNeedAuth(true);
      return;
    }
    setSending(true);
    try {
      const res = await titaniumApi.createQuote(getToken(), form);
      sessionStorage.removeItem(DRAFT_KEY);
      setResult(res);
    } catch (err) {
      if (/sesión/i.test(err.message)) setNeedAuth(true);
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  // ── Confirmación ──
  if (result) {
    const waOk = result.notifications?.client === 'ENVIADO';
    return (
      <EwbLayout>
        <section className="py-14 px-4 ewb-grid-dots min-h-[70vh] flex items-center justify-center">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl text-center space-y-4">
            <span className="w-14 h-14 rounded-full bg-[#10B981]/15 text-[#10B981] inline-flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </span>
            <h1 className="text-2xl font-black text-[#0B132B]">¡Solicitud enviada!</h1>
            <p className="text-sm text-slate-600">
              Tu cotización <strong className="text-[#1D4ED8]">{result.quote.code}</strong> quedó registrada. Analizaremos tu propuesta y
              confirmaremos tu reunión en breve{waOk ? '; te enviamos un aviso por WhatsApp' : ''}.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <EwbLink to="/portal" className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold">Ver mis cotizaciones</EwbLink>
              <a href={getWhatsAppHref(`Hola EWB, acabo de enviar la cotización ${result.quote.code}.`)} target="_blank" rel="noreferrer" className="px-5 py-2.5 rounded-xl bg-[#10B981] text-[#0B132B] text-xs font-extrabold inline-flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4" /> Escribir por WhatsApp
              </a>
            </div>
          </div>
        </section>
      </EwbLayout>
    );
  }

  return (
    <EwbLayout>
      <section className="py-12 px-4 sm:px-6 lg:px-8 ewb-grid-dots min-h-[80vh]">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-xs font-extrabold">
              <ClipboardList className="w-3.5 h-3.5" /> Solicitud de Cotización
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-[#0B132B]">Cuéntanos qué necesita tu negocio</h1>
            <p className="text-sm text-slate-600">
              Son 4 pasos cortos{form.planInterest ? <> · Interés: <strong>{form.planInterest}</strong></> : null}. Tu avance se guarda mientras completas el formulario.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-7">
            <Stepper current={step} />

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">{error}</div>
            )}

            {needAuth ? (
              <div className="flex flex-col items-center gap-4">
                <p className="text-sm text-slate-600 text-center max-w-md">
                  Para enviar tu solicitud y dar seguimiento desde tu cuenta, inicia sesión o crea una. Tus respuestas se conservan.
                </p>
                <AuthForm
                  defaultMode="register"
                  title="Crea tu cuenta para enviar"
                  subtitle="Así podrás ver el estado de tu cotización y tus propuestas."
                  onAuthenticated={() => { setNeedAuth(false); setError(''); setTimeout(submit, 0); }}
                />
                <button type="button" onClick={() => setNeedAuth(false)} className="text-xs font-bold text-slate-500 hover:underline">Volver al formulario</button>
              </div>
            ) : (
              <>
                {step === 1 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2"><label className={labelCls}>Nombre completo *</label><input value={form.fullName} onChange={set('fullName')} className={inputCls} autoComplete="name" /></div>
                    <div><label className={labelCls}>Teléfono / WhatsApp *</label><input type="tel" value={form.phone} onChange={set('phone')} placeholder="+1 (809) 000-0000" className={inputCls} autoComplete="tel" /></div>
                    <div><label className={labelCls}>Correo *</label><input type="email" value={form.email} onChange={set('email')} className={inputCls} autoComplete="email" /></div>
                    <div><label className={labelCls}>Nombre de la empresa *</label><input value={form.company} onChange={set('company')} className={inputCls} autoComplete="organization" /></div>
                    <div><label className={labelCls}>Ubicación</label><input value={form.location} onChange={set('location')} placeholder="Ciudad / Provincia" className={inputCls} /></div>
                  </div>
                )}

                {step === 2 && (
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-3">
                      <label className={labelCls}>¿A qué se dedica tu negocio? *</label>
                      <select value={form.industry} onChange={set('industry')} className={inputCls}>
                        <option value="">Selecciona…</option>
                        {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
                      </select>
                    </div>
                    <div><label className={labelCls}>Cantidad de sucursales</label><input type="number" min="1" value={form.branches} onChange={set('branches')} className={inputCls} /></div>
                    <div><label className={labelCls}>Empleados / usuarios (aprox.)</label><input type="number" min="1" value={form.usersCount} onChange={set('usersCount')} className={inputCls} /></div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <div><label className={labelCls}>¿En qué procesos pierdes más tiempo hoy?</label><textarea rows={3} value={form.painPoints} onChange={set('painPoints')} placeholder="Ej. inventario en Excel, cobros manuales, cotizaciones…" className={inputCls} /></div>
                    <div><label className={labelCls}>¿Qué te gustaría tener?</label><textarea rows={3} value={form.wishes} onChange={set('wishes')} placeholder="Ej. tienda en línea, panel por roles, facturación automática…" className={inputCls} /></div>
                    <div><label className={labelCls}>Describe todo lo que quieres que haga tu sistema *</label><textarea rows={8} value={form.description} onChange={set('description')} placeholder="Cuéntanos con el mayor detalle posible: usuarios, módulos, reportes, integraciones, plazos…" className={inputCls} /></div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                      <input type="checkbox" checked={form.wantsMeeting} onChange={(e) => setForm((f) => ({ ...f, wantsMeeting: e.target.checked }))} className="mt-1 w-4 h-4 accent-[#1D4ED8]" />
                      <span>
                        <span className="block text-sm font-extrabold text-[#0B132B] inline-flex items-center gap-1.5"><Video className="w-4 h-4 text-[#1D4ED8]" /> Quiero una videollamada o encuentro (opcional)</span>
                        <span className="block text-xs text-slate-500">Confirmaremos la fecha por WhatsApp o correo.</span>
                      </span>
                    </label>

                    {form.wantsMeeting && (
                      <div className="grid sm:grid-cols-3 gap-4">
                        <div><label className={labelCls}>Fecha sugerida *</label><input type="date" min={minDate} value={form.meetingDate} onChange={set('meetingDate')} className={inputCls} /></div>
                        <div><label className={labelCls}>Horario sugerido</label>
                          <select value={form.meetingTime} onChange={set('meetingTime')} className={inputCls}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</select>
                        </div>
                        <div><label className={labelCls}>Plataforma *</label>
                          <select value={form.meetingPlatform} onChange={set('meetingPlatform')} className={inputCls}>{PLATFORMS.map((t) => <option key={t}>{t}</option>)}</select>
                        </div>
                      </div>
                    )}

                    <div>
                      <h2 className="text-sm font-black text-[#0B132B] mb-2 inline-flex items-center gap-1.5"><User className="w-4 h-4 text-[#10B981]" /> Resumen antes de enviar</h2>
                      <Summary form={form} />
                      {!getToken() && <p className="mt-2 text-[11px] text-slate-500">Al enviar te pediremos iniciar sesión o crear tu cuenta (tus datos se conservan).</p>}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => (step === 1 ? navigateEwb('/') : setStep((s) => s - 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <ArrowLeft className="w-4 h-4" /> {step === 1 ? 'Cancelar' : 'Atrás'}
                  </button>
                  {step < 4 ? (
                    <button type="button" onClick={next} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-sm font-bold shadow-md">
                      Siguiente <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button type="button" onClick={submit} disabled={sending} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 disabled:opacity-60 text-[#0B132B] text-sm font-extrabold shadow-md">
                      <Send className="w-4 h-4" /> {sending ? 'Enviando…' : 'Enviar solicitud'}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}
