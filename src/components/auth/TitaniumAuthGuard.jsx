// src/components/auth/TitaniumAuthGuard.jsx
import React, { useState } from 'react';
import { useEwbStore } from '../../context/EwbStoreContext';
import {
  Lock, Mail, KeyRound, ArrowRight,
  AlertTriangle, Database, WifiOff, LogOut
} from 'lucide-react';

export function TitaniumAuthGuard({ children }) {
  const { authUser, login, logout, backendConnected } = useEwbStore();
  const [email, setEmail] = useState('w.perez@telecom.do');
  const [password, setPassword] = useState('Titanium2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message || 'No se pudo autenticar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  if (!authUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.12),_transparent_55%)] pointer-events-none" />

        <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-6 relative z-10">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <Lock className="w-5 h-5 text-sky-400" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-white tracking-tight">Titanium Core & Sentinel</h1>
                <p className="text-[11px] text-slate-400">Acceso Corporativo Cifrado · JWT RBAC</p>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono border flex items-center gap-1.5 ${
                backendConnected
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${backendConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {backendConnected ? 'API ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-400 font-semibold block mb-1.5">Correo Corporativo</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 font-semibold block mb-1.5">Clave de Seguridad</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2 text-[11px]">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="block">Error de Autenticación</strong>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20"
            >
              <span>{loading ? 'Validando Credenciales JWT...' : 'Ingresar al Núcleo ERP & SOC'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Credencial Admin:</span>
            <code className="font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
              w.perez@telecom.do
            </code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      {/* Indicador discreto de sincronización DB + Botón Salir en esquina inferior derecha */}
      <div className="fixed bottom-3 right-3 z-50 flex items-center gap-2 bg-slate-900/95 border border-slate-800 px-3 py-1.5 rounded-full shadow-xl text-[11px] font-mono">
        <span className={`flex items-center gap-1.5 ${backendConnected ? 'text-sky-300' : 'text-amber-300'}`}>
          {backendConnected ? <Database className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
          {backendConnected ? 'DB Sync' : 'Local'}
        </span>
        <span className="text-slate-700">|</span>
        <span className="text-slate-400 hidden sm:inline">{authUser.name}</span>
        <button
          onClick={logout}
          className="text-rose-400 hover:text-rose-300 flex items-center gap-1 font-sans font-semibold ml-1"
          title="Bloquear sesión"
        >
          <LogOut className="w-3 h-3" /> Salir
        </button>
      </div>
    </>
  );
}