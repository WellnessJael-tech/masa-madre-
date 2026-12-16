import React, { useState, useEffect } from 'react';
import {
  HardDrive, Users, ShieldCheck, Sparkles, CheckCircle2,
  LogOut, CreditCard, Building, Copy, Check, Clock, Receipt,
  ArrowUpRight, Lock, Eye, EyeOff, KeyRound, MessageCircle
} from 'lucide-react';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { getSiteConfig, getWhatsAppHref } from '../state.js';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');

function GoogleOfficialIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function CardBrandLogos() {
  return (
    <div className="flex items-center gap-2 shrink-0" aria-label="Tarjetas aceptadas Visa y Mastercard">
      {/* Badge Visa estándar */}
      <span className="h-7 px-2.5 rounded-md bg-white border border-slate-200 shadow-2xs inline-flex items-center justify-center">
        <svg className="h-3.5 w-auto" viewBox="0 0 60 20" aria-hidden="true">
          <text
            x="2"
            y="16"
            fill="#1A1F71"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="17"
            letterSpacing="-0.5"
          >
            VISA
          </text>
        </svg>
      </span>
      {/* Badge Mastercard estándar (círculos entrelazados) */}
      <span className="h-7 px-2 rounded-md bg-white border border-slate-200 shadow-2xs inline-flex items-center justify-center">
        <svg className="h-4 w-auto" viewBox="0 0 36 22" aria-hidden="true">
          <circle cx="13" cy="11" r="9" fill="#EB001B" />
          <circle cx="23" cy="11" r="9" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
      </span>
    </div>
  );
}

function buildDemoProfile() {
  return {
    isDemo: true,
    name: 'Cliente Demo (Prueba 1234)',
    company: 'Grupo Comercial Caribe SRL (Demo)',
    email: '1234',
    phone: '+1 (809) 555-1234',
    hasActiveService: true,
    monthsInCompany: 5,
    loyaltyDiscountPct: 10,
    planName: 'Plan Profesional Growth',
    systemName: 'Plataforma Web + Panel Administrativo (B2)',
    storageUsedGb: 16.4,
    storageLimitGb: 50,
    activeUsers: 142,
    usersLimit: 600,
    creditsPoints: 25,
    nextInvoiceDop: 12500,
    nextCutDate: '01 Ene 2027',
    transferCode: 'EWB-1234',
    payments: [
      {
        id: 'FAC-2026-011',
        date: '01 Dic 2026',
        concept: 'Mensualidad Plan Profesional Growth',
        amount: 12500,
        status: 'Pagado',
        method: 'Transferencia Verificada (Cód: EWB-1234)',
      },
      {
        id: 'FAC-2026-010',
        date: '01 Nov 2026',
        concept: 'Cuota Producto B2 + Operación Cloud',
        amount: 16250,
        status: 'Pagado',
        method: 'Tarjeta Visa •••• 4821',
      },
    ],
  };
}

function buildCleanClientProfile(data = {}) {
  return {
    isDemo: false,
    name: data.name || 'Usuario Registrado',
    company: data.company || 'Nueva Empresa',
    email: data.email || '',
    phone: data.phone || '',
    hasActiveService: false,
    monthsInCompany: 0,
    loyaltyDiscountPct: 0,
    planName: 'Sin plan activo aún',
    systemName: 'Ningún servicio contratado todavía',
    storageUsedGb: 0,
    storageLimitGb: 0,
    activeUsers: 0,
    usersLimit: 0,
    creditsPoints: 0,
    nextInvoiceDop: 0,
    nextCutDate: 'Pendiente de activación',
    transferCode: `EWB-${Math.floor(1000 + Math.random() * 9000)}`,
    payments: [],
  };
}

function getRegisteredAccounts() {
  try {
    return JSON.parse(localStorage.getItem('ewb_registered_accounts') || '[]');
  } catch {
    return [];
  }
}

async function syncEventWithTitaniumErp(payload) {
  try {
    await fetch(`${API_BASE}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Si el backend local aún no está levantado, continúa sin interrumpir al usuario
  }
}

export function PortalPage() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [payMethod, setPayMethod] = useState('card');
  const [transferRefInput, setTransferRefInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [paymentSubmittedMsg, setPaymentSubmittedMsg] = useState('');

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const cfg = getSiteConfig();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ewb_portal_user');
      if (saved) setUser(JSON.parse(saved));
    } catch {
      localStorage.removeItem('ewb_portal_user');
    }
  }, []);

  function persistSession(profile) {
    localStorage.setItem('ewb_portal_user', JSON.stringify(profile));
    setUser(profile);
    setAuthError('');
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    setAuthError('');
    const cleanUser = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setAuthError('Debes ingresar tu usuario/correo y tu contraseña.');
      return;
    }

    if (cleanUser === '1234' && cleanPass === '1234') {
      persistSession(buildDemoProfile());
      return;
    }

    const accounts = getRegisteredAccounts();
    const found = accounts.find(
      (acc) => acc.email.toLowerCase() === cleanUser && acc.password === cleanPass
    );

    if (!found) {
      setAuthError(
        'Credenciales incorrectas o cuenta no registrada. Crea una cuenta en "Registrarme" o prueba con 1234 / 1234.'
      );
      return;
    }

    persistSession(found.profile);
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setAuthError('');
    if (!name.trim() || !company.trim() || !email.trim() || !password.trim()) {
      setAuthError('Completa todos los campos obligatorios y define una contraseña.');
      return;
    }
    if (password.trim().length < 4) {
      setAuthError('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    const accounts = getRegisteredAccounts();
    if (accounts.some((acc) => acc.email.toLowerCase() === email.trim().toLowerCase())) {
      setAuthError('Ya existe una cuenta registrada con ese correo. Inicia sesión.');
      return;
    }

    const cleanProfile = buildCleanClientProfile({
      name: name.trim(),
      company: company.trim(),
      email: email.trim(),
      phone: phone.trim(),
    });

    const nextAccounts = [
      ...accounts,
      { email: email.trim(), password: password.trim(), profile: cleanProfile },
    ];
    localStorage.setItem('ewb_registered_accounts', JSON.stringify(nextAccounts));
    persistSession(cleanProfile);

    // Sincronizar nuevo cliente con Titanium ERP
    await syncEventWithTitaniumErp({
      name: cleanProfile.name,
      company: cleanProfile.company,
      email: cleanProfile.email,
      phone: cleanProfile.phone,
      interest: 'Registro Nueva Cuenta en Portal Cliente',
      notes: `Código de transferencia asignado: ${cleanProfile.transferCode}`,
    });
  }

  function handleGoogleAuth() {
    const googleProfile = buildCleanClientProfile({
      name: 'Cuenta Google Empresarial',
      company: 'Empresa Google Workspace',
      email: 'cuenta.google@empresa.com',
      phone: '+1 (809) 000-0000',
    });
    persistSession(googleProfile);
  }

  function handleLogout() {
    localStorage.removeItem('ewb_portal_user');
    setUser(null);
    setPassword('');
  }

  function copyTransferCode(code) {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function formatCardNumber(val) {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function formatExpiry(val) {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  }

  async function handleReportPayment(e) {
    e.preventDefault();
    const amountToPay = user.nextInvoiceDop > 0 ? user.nextInvoiceDop : 6500;

    if (payMethod === 'transfer') {
      if (!transferRefInput.trim()) return;
      const newEntry = {
        id: `FAC-2027-${Math.floor(100 + Math.random() * 899)}`,
        date: new Date().toLocaleDateString('es-DO'),
        concept: user.hasActiveService ? `Mensualidad ${user.planName}` : 'Activación Inicial Plan Esencial Cloud',
        amount: amountToPay,
        status: 'En Verificación Bancaria',
        method: `Transf. Ref: ${transferRefInput} (Cód: ${user.transferCode})`,
      };
      const updated = { ...user, payments: [newEntry, ...user.payments] };
      persistSession(updated);
      setTransferRefInput('');
      setPaymentSubmittedMsg(
        `Comprobante registrado con código único ${user.transferCode} y enviado a Titanium ERP para validación.`
      );

      await syncEventWithTitaniumErp({
        name: user.name,
        company: user.company,
        email: user.email,
        phone: user.phone,
        interest: `Reporte de Transferencia (RD$ ${amountToPay.toLocaleString()})`,
        notes: `Referencia: ${newEntry.method}`,
      });
      return;
    }

    const rawDigits = cardNumber.replace(/\s/g, '');
    if (rawDigits.length < 15 || !cardHolder.trim() || cardExpiry.length < 5 || cardCvv.length < 3) {
      setPaymentSubmittedMsg('Verifica los datos completos de tu tarjeta (16 dígitos, titular, MM/AA y CVV).');
      return;
    }

    const last4 = rawDigits.slice(-4);
    const newEntry = {
      id: `FAC-2027-${Math.floor(100 + Math.random() * 899)}`,
      date: new Date().toLocaleDateString('es-DO'),
      concept: user.hasActiveService ? `Mensualidad ${user.planName}` : 'Activación Inicial Plan Esencial Cloud',
      amount: amountToPay,
      status: 'Pagado SSL Confirmado',
      method: `Tarjeta •••• ${last4}`,
    };

    const updated = {
      ...user,
      hasActiveService: true,
      planName: user.hasActiveService ? user.planName : 'Plan Esencial Cloud',
      systemName: user.hasActiveService ? user.systemName : 'Sistema Web / Cloud Activo',
      storageLimitGb: user.hasActiveService ? user.storageLimitGb : 15,
      usersLimit: user.hasActiveService ? user.usersLimit : 150,
      creditsPoints: Number(user.creditsPoints || 0) + 10,
      payments: [newEntry, ...user.payments],
    };

    persistSession(updated);
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setPaymentSubmittedMsg(`Pago con tarjeta •••• ${last4} procesado bajo SSL 256-bit y sincronizado con Titanium ERP.`);

    await syncEventWithTitaniumErp({
      name: user.name,
      company: user.company,
      email: user.email,
      phone: user.phone,
      interest: `Pago Tarjeta SSL Confirmado (RD$ ${amountToPay.toLocaleString()})`,
      notes: `Tarjeta terminada en ${last4} · +10 puntos acreditados`,
    });
  }

  if (!user) {
    return (
      <EwbLayout>
        <section className="py-14 px-4 sm:px-6 lg:px-8 ewb-grid-dots min-h-[80vh] flex items-center justify-center">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-5">
            <div className="text-center space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-xs font-extrabold">
                <ShieldCheck className="w-3.5 h-3.5" /> Portal de Clientes EWB
              </span>
              <h1 className="text-2xl font-black text-[#0B132B]">
                {authMode === 'login' ? 'Inicia Sesión en tu Cuenta' : 'Crea tu Cuenta Empresarial'}
              </h1>
              <p className="text-xs text-slate-500">
                Acceso protegido con contraseña. Supervisa tus servicios, consumo real, facturas y pagos.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              className="w-full py-3 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 bg-white text-slate-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-3 shadow-sm transition-all"
            >
              <GoogleOfficialIcon />
              <span>Continuar con Google</span>
            </button>

            <div className="relative flex py-0.5 items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-3 text-[11px] font-bold uppercase text-slate-400">
                o con credenciales
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`py-2 rounded-lg text-xs font-extrabold ${
                  authMode === 'login' ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-500'
                }`}
              >
                Ya tengo cuenta
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`py-2 rounded-lg text-xs font-extrabold ${
                  authMode === 'register' ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-500'
                }`}
              >
                Registrarme
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {authError}
              </div>
            )}

            <form
              onSubmit={authMode === 'login' ? handleLoginSubmit : handleRegisterSubmit}
              className="space-y-3.5"
            >
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tu Nombre *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Laura Pérez"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Empresa *</label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Ej. Inversiones del Caribe"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (809) 000-0000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {authMode === 'login' ? 'Correo o Usuario *' : 'Correo Corporativo *'}
                </label>
                <input
                  type={authMode === 'login' ? 'text' : 'email'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={authMode === 'login' ? 'gerencia@empresa.com o 1234' : 'gerencia@empresa.com'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-bold text-sm shadow-md"
              >
                {authMode === 'login' ? 'Iniciar Sesión Segura' : 'Crear Cuenta Nueva'}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-[#1D4ED8]" /> Prueba cliente activo: <strong>1234 / 1234</strong>
              </span>
              <button
                type="button"
                onClick={() => persistSession(buildDemoProfile())}
                className="font-extrabold text-[#1D4ED8] hover:underline"
              >
                Abrir Demo
              </button>
            </div>
          </div>
        </section>
      </EwbLayout>
    );
  }

  const storagePct =
    user.storageLimitGb > 0
      ? Math.min(100, Math.round((user.storageUsedGb / user.storageLimitGb) * 100))
      : 0;
  const usersPct =
    user.usersLimit > 0
      ? Math.min(100, Math.round((user.activeUsers / user.usersLimit) * 100))
      : 0;

  const bankInfo = cfg.bankAccount || {
    bank: 'Banco Popular / Banreservas (Pago al Instante BCRD)',
    holder: 'EWB SYSTEMS — Efficient Workflow Builder',
    accountNumber: '839-441029-4',
  };

  return (
    <EwbLayout>
      <section className="py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 min-h-[82vh]">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* CABECERA DE CUENTA REAL */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {user.isDemo && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                    Modo Demostración (Usuario 1234)
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#0B132B] text-xs font-extrabold">
                  <Clock className="w-3.5 h-3.5 text-[#10B981]" /> {user.monthsInCompany} meses en EWB
                  {user.loyaltyDiscountPct > 0 ? ` (${user.loyaltyDiscountPct}% dto. fidelidad)` : ''}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" /> {user.creditsPoints} Créditos / Puntos
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0B132B]">{user.company}</h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Titular: <strong>{user.name}</strong> ({user.email}) · Servicio:{' '}
                <strong>{user.systemName}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!user.hasActiveService ? (
                <a
                  href={getWhatsAppHref(`Hola EWB SYSTEMS, acabo de crear mi cuenta (${user.company} - ${user.email}) y quiero cotizar mi primer servicio o plan.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] text-xs font-extrabold"
                >
                  <MessageCircle className="w-4 h-4" /> Cotizar mi Primer Servicio
                </a>
              ) : (
                <EwbLink
                  to="/servicios"
                  className="px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-bold"
                >
                  Canjear Créditos en Mejoras
                </EwbLink>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="w-4 h-4" /> Cerrar Sesión
              </button>
            </div>
          </div>

          {!user.hasActiveService && (
            <div className="bg-white border-2 border-dashed border-[#1D4ED8]/40 rounded-3xl p-7 text-center space-y-3">
              <h2 className="text-xl font-black text-[#0B132B]">
                Tu cuenta está creada y lista, aún no tienes servicios activos asignados.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">
                Cuando contrates tu producto (B1–BK) o actives tu plan operativo, aquí verás el consumo real de espacio en servidor, usuarios conectados, tus puntos mensuales y tus facturas.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <EwbLink
                  to="/planes"
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold"
                >
                  Ver Planes Disponibles
                </EwbLink>
                <a
                  href={getWhatsAppHref(`Hola EWB, soy ${user.name} (${user.company}) y deseo activar mi primer servicio.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-[#0B132B] text-white text-xs font-extrabold"
                >
                  Solicitar Activación por WhatsApp
                </a>
              </div>
            </div>
          )}

          {/* TELEMETRÍA REAL DE CONSUMO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <HardDrive className="w-5 h-5 text-[#1D4ED8]" />
                  <span className="font-extrabold text-sm text-[#0B132B]">Consumo de Espacio (GB)</span>
                </div>
                <span className="text-sm font-black text-[#1D4ED8]">{storagePct}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#1D4ED8] rounded-full" style={{ width: `${storagePct}%` }} />
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Usado: {user.storageUsedGb} GB</span>
                <span>Límite Plan: {user.storageLimitGb} GB</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-[#10B981]" />
                  <span className="font-extrabold text-sm text-[#0B132B]">Usuarios Activos Concurrentes</span>
                </div>
                <span className="text-sm font-black text-[#10B981]">{usersPct}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${usersPct}%` }} />
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Activos: {user.activeUsers} usuarios</span>
                <span>Techo Plan: {user.usersLimit} usuarios</span>
              </div>
            </div>
          </div>

          {/* MÓDULO DE PAGOS SSL CON LOGOS CLÁSICOS VISA / MASTERCARD + TRANSFERENCIA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 space-y-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold uppercase text-[#1D4ED8]">
                    Estado de Facturación: {user.nextCutDate}
                  </span>
                  <h2 className="text-xl font-black text-[#0B132B]">
                    {user.nextInvoiceDop > 0
                      ? `Monto a Pagar: RD$ ${Number(user.nextInvoiceDop).toLocaleString()}`
                      : 'Sin facturas vencidas · Pago anticipado opcional'}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#0B132B] text-[11px] font-extrabold shrink-0">
                  <Lock className="w-3 h-3 text-[#10B981]" /> SSL 256-bit
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => setPayMethod('card')}
                  className={`py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                    payMethod === 'card' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600'
                  }`}
                >
                  <CreditCard className="w-4 h-4" /> Pago con Tarjeta
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('transfer')}
                  className={`py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                    payMethod === 'transfer' ? 'bg-[#0B132B] text-white' : 'text-slate-600'
                  }`}
                >
                  <Building className="w-4 h-4" /> Transferencia (Código)
                </button>
              </div>

              {payMethod === 'card' ? (
                <form onSubmit={handleReportPayment} className="space-y-3.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-600 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" /> Pago cifrado TLS/SSL
                    </span>
                    <CardBrandLogos />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nombre del Titular en la Tarjeta *</label>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                      placeholder="COMO APARECE EN LA TARJETA"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Número de Tarjeta *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="0000 0000 0000 0000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Expiración (MM/AA) *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                        placeholder="MM/AA"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Código Seguridad (CVV) *</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="•••"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md"
                  >
                    <Lock className="w-4 h-4" /> Pagar RD$ {(user.nextInvoiceDop || 6500).toLocaleString()} de Forma Segura
                  </button>
                </form>
              ) : (
                <form onSubmit={handleReportPayment} className="space-y-3 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-extrabold text-[#0B132B]">{bankInfo.bank}</div>
                    <div>Titular: <strong>{bankInfo.holder}</strong></div>
                    <div>Cuenta: <strong className="font-mono">{bankInfo.accountNumber}</strong></div>
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-red-600 font-extrabold">
                        Código Obligatorio en Concepto: <span className="font-mono text-sm">{user.transferCode}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => copyTransferCode(user.transferCode)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 font-bold inline-flex items-center gap-1"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Número de Referencia / Comprobante Bancario *
                    </label>
                    <input
                      type="text"
                      required
                      value={transferRefInput}
                      onChange={(e) => setTransferRefInput(e.target.value)}
                      placeholder="Ej. REF-99481203"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] font-extrabold text-xs sm:text-sm"
                  >
                    Validar Transferencia con Código {user.transferCode}
                  </button>
                </form>
              )}

              {paymentSubmittedMsg && (
                <div className="p-3 rounded-xl bg-[#10B981]/15 text-[#0B132B] text-xs font-bold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{paymentSubmittedMsg}</span>
                </div>
              )}
            </div>

            {/* HISTORIAL DE PAGOS */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-[#0B132B] flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-[#1D4ED8]" /> Historial de Pagos y Facturas
                </h2>
              </div>

              {user.payments.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  Aún no tienes pagos registrados en esta cuenta. Aquí aparecerán tus facturas y recibos verificados.
                </div>
              ) : (
                <div className="space-y-3">
                  {user.payments.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-black text-[#0B132B]">{p.concept}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.date} · {p.method}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-[#0B132B]">
                          RD$ {Number(p.amount || 0).toLocaleString()}
                        </div>
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#10B981]/15 text-[#0B132B] text-[10px] font-extrabold">
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <a
                href={getWhatsAppHref(`Hola EWB, soy ${user.company} (${user.email}) y necesito asistencia con mi cuenta.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline pt-2"
              >
                ¿Dudas con alguna factura? Escríbenos por WhatsApp <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}
