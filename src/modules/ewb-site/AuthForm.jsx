import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { titaniumApi } from '@/services/titaniumApi.js';
import { setSession } from './session.js';

export function GoogleOfficialIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm';
const labelCls = 'block text-xs font-bold text-slate-700 mb-1';

/** Inicio de sesión / registro contra Prisma (POST /api/auth/*). `onAuthenticated(user)` al tener sesión. */
export function AuthForm({ onAuthenticated, title, subtitle, defaultMode = 'login' }) {
  const [mode, setMode] = useState(defaultMode);
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await titaniumApi.portalLogin({ email: form.email.trim(), password: form.password })
          : await titaniumApi.portalRegister({ ...form, email: form.email.trim() });
      if (res.user?.role && res.user.role !== 'CLIENT_PORTAL') throw new Error('Esta cuenta es del equipo interno. Usa Titanium ERP.');
      setSession(res);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || 'No se pudo conectar con el servidor.');
    } finally {
      setBusy(false);
    }
  }

  const googleRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!googleClientId) return undefined;
    let cancelled = false;
    const init = () => {
      if (cancelled || !window.google?.accounts?.id || !googleRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          setError('');
          try {
            const res = await titaniumApi.portalGoogle(credential);
            if (res.user?.role && res.user.role !== 'CLIENT_PORTAL') throw new Error('Esta cuenta es del equipo interno. Usa Titanium ERP.');
            setSession(res);
            onAuthenticated(res.user);
          } catch (err) {
            setError(err.message || 'No se pudo iniciar sesión con Google.');
          }
        }
      });
      window.google.accounts.id.renderButton(googleRef.current, { theme: 'outline', size: 'large', text: 'continue_with', locale: 'es', width: googleRef.current.offsetWidth || 320 });
    };
    if (window.google?.accounts?.id) init();
    else {
      let s = document.querySelector('script[data-gsi]');
      if (!s) {
        s = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', async: true, defer: true });
        s.dataset.gsi = '1';
        document.head.appendChild(s);
      }
      s.addEventListener('load', init);
    }
    return () => { cancelled = true; };
  }, [googleClientId, onAuthenticated]);

  return (
    <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-5">
      <div className="text-center space-y-1.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-xs font-extrabold">
          <ShieldCheck className="w-3.5 h-3.5" /> Portal de Clientes EWB
        </span>
        <h1 className="text-2xl font-black text-[#0B132B]">
          {title || (mode === 'login' ? 'Inicia Sesión en tu Cuenta' : 'Crea tu Cuenta Empresarial')}
        </h1>
        <p className="text-xs text-slate-500">
          {subtitle || 'Acceso protegido con contraseña. Supervisa tus servicios, facturas y pagos.'}
        </p>
      </div>

      {googleClientId ? (
        <div ref={googleRef} className="w-full flex justify-center min-h-[44px]" />
      ) : (
        <p className="text-[11px] text-slate-500 text-center bg-slate-50 border border-slate-200 rounded-xl p-2.5">
          El acceso con Google no está disponible: falta configurar VITE_GOOGLE_CLIENT_ID.
        </p>
      )}

      <div className="relative flex py-0.5 items-center">
        <div className="flex-grow border-t border-slate-200" />
        <span className="flex-shrink mx-3 text-[11px] font-bold uppercase text-slate-400">o con credenciales</span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
        {[['login', 'Ya tengo cuenta'], ['register', 'Registrarme']].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => { setMode(id); setError(''); }}
            className={`py-2 rounded-lg text-xs font-extrabold ${mode === id ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-500'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div><label className={labelCls}>Tu Nombre *</label><input required value={form.name} onChange={set('name')} placeholder="Ej. Laura Pérez" className={inputCls} autoComplete="name" /></div>
            <div><label className={labelCls}>Empresa *</label><input required value={form.company} onChange={set('company')} placeholder="Ej. Inversiones del Caribe" className={inputCls} autoComplete="organization" /></div>
            <div><label className={labelCls}>WhatsApp *</label><input required type="tel" value={form.phone} onChange={set('phone')} placeholder="+1 (809) 000-0000" className={inputCls} autoComplete="tel" /></div>
          </>
        )}
        <div>
          <label className={labelCls}>Correo *</label>
          <input required type="email" value={form.email} onChange={set('email')} placeholder="gerencia@empresa.com" className={inputCls} autoComplete="email" />
        </div>
        <div>
          <label className={labelCls}>Contraseña * {mode === 'register' && '(mínimo 8 caracteres)'}</label>
          <div className="relative">
            <input
              required
              minLength={mode === 'register' ? 8 : undefined}
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={set('password')}
              placeholder="••••••••"
              className={`${inputCls} pr-10`}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] disabled:opacity-60 text-white font-bold text-sm shadow-md">
          {busy ? 'Procesando…' : mode === 'login' ? 'Iniciar Sesión Segura' : 'Crear Cuenta Nueva'}
        </button>
      </form>
    </div>
  );
}
