// src/playground/TestApp.jsx
import React, { useState } from 'react';
import { EwbStoreProvider, useEwbStore } from '../context/EwbStoreContext';
import { Sidebar } from '../components/layout/Sidebar';
import { OverviewDashboard } from '../components/modules/OverviewDashboard';
import { PortafolioCommandCenter } from '../components/modules/PortafolioCommandCenter';
import { ClientesEnterprise } from '../components/modules/ClientesEnterprise';
import EmpleadosEnterprise from '../components/modules/EmpleadosEnterprise';
import { ContabilidadYFacturacion } from '../components/modules/ContabilidadYFacturacion';
import { GestorMotoresCore } from '../components/modules/GestorMotoresCore';
import SentinelDefenseSOC from '../components/modules/SentinelDefenseSOC';
import ClientTopology from '../components/modules/ClientTopology';
import FortressDB from '../components/modules/FortressDB';
import { PrismaDbaConsole } from '../components/modules/PrismaDbaConsole';
import { TopbarUserAndAlerts } from '../components/modules/UserProfileAndNotifications';
import {
  Search, ShieldCheck, Lock, Mail, KeyRound,
  Database, WifiOff, LogOut, ArrowRight, AlertTriangle
} from 'lucide-react';

function TitaniumLoginGate() {
  const { login, backendConnected } = useEwbStore();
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
                placeholder="usuario@telecom.do"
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
                placeholder="••••••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Error de Autenticación</strong>
                <span>{error}. Verifica que `node Servidor/index.js` esté encendido en el puerto 4000.</span>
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
          <span>Credencial Admin Sembrada:</span>
          <code className="font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
            w.perez@telecom.do
          </code>
        </div>
      </div>
    </div>
  );
}

function FortressWorkspaceView({ isAdmin }) {
  const [subView, setSubView] = useState('monitor');

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {isAdmin && (
        <div className="px-6 py-2.5 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubView('monitor')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                subView === 'monitor'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Fortress DB · Monitor Ejecutivo
            </button>

            <button
              type="button"
              onClick={() => setSubView('dba_studio')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                subView === 'dba_studio'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-amber-300/90 hover:text-amber-200 border border-slate-800'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Zona SuperAdmin / DBA Studio</span>
            </button>
          </div>

          <span className="hidden md:inline text-[11px] font-mono text-slate-500">
            Entorno Aislado de Ingeniería · Privilegios ADMIN
          </span>
        </div>
      )}

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        {subView === 'monitor' ? (
          <FortressDB />
        ) : (
          <div className="p-6 max-w-7xl mx-auto w-full">
            <PrismaDbaConsole />
          </div>
        )}
      </div>
    </div>
  );
}

function TestAppContent() {
  const { authUser, logout, backendConnected } = useEwbStore();

  const [activeModule, setActiveModule] = useState(() => {
    return sessionStorage.getItem('titanium_active_mod') || 'overview';
  });
  const [portfolioSubTab, setPortfolioSubTab] = useState('command');
  const [topologyClient, setTopologyClient] = useState(null);
  const [taxConfig, setTaxConfig] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('titanium_tax_config_v1') || 'null');
      return saved || { isrRate: 10, tssRate: 5.91, bonusPct: 12 };
    } catch {
      return { isrRate: 10, tssRate: 5.91, bonusPct: 12 };
    }
  });
const [theme, setTheme] = useState(() => {
  return localStorage.getItem('titanium_system_theme_v1') || 'theme-obsidian';
});

const handleSelectTheme = (nextTheme) => {
  localStorage.setItem('titanium_system_theme_v1', nextTheme);
  setTheme(nextTheme);
};

  const handleThemeChange = (newTheme) => {
    localStorage.setItem('titanium_system_theme_v1', newTheme);
    setTheme(newTheme);
  };

  if (!authUser) {
    return <TitaniumLoginGate />;
  }

  const changeModule = (mod) => {
    const target = (mod === 'db' || mod === 'database') ? 'fortress' : mod;
    sessionStorage.setItem('titanium_active_mod', target);
    setActiveModule(target);
  };

  const handleNavigateModule = (mod, subTab) => {
    setTopologyClient(null);
    changeModule(mod);
    if (subTab) setPortfolioSubTab(subTab);
  };

  const handleOpenTopologyForClient = (clientName) => {
    setTopologyClient(clientName);
    changeModule('topology');
  };

  return (
    <div className={`min-h-screen h-screen bg-slate-950 text-slate-100 flex overflow-hidden font-sans ${theme}`}>
      <Sidebar
        activeModule={activeModule}
        onSelectModule={(mod) => {
          setTopologyClient(null);
          changeModule(mod);
        }}
        activeSubTab={portfolioSubTab}
        onSelectSubTab={setPortfolioSubTab}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 bg-slate-950 border-b border-slate-800/90 px-5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Titanium ERP
            </span>

            <span
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono shrink-0 ${
                backendConnected
                  ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
              title={backendConnected ? 'Conectado a Prisma SQLite (localhost:4000)' : 'Respaldo Local Activo'}
            >
              {backendConnected ? <Database className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {backendConnected ? 'DB Sync' : 'Local'}
            </span>

            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar clientes, proyectos, nodos de red o protocolos..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
              <ShieldCheck className="w-3.5 h-3.5" /> 99.98% SLA
            </span>

            <TopbarUserAndAlerts
  currentTheme={theme}
  onChangeTheme={handleSelectTheme}
  onNavigateModule={setActiveModule}
/>

            <button
              type="button"
              onClick={logout}
              title={`Cerrar sesión (${authUser.name} · ${authUser.role})`}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 text-[11px] font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Salir</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {activeModule === 'overview' && (
            <OverviewDashboard onNavigateModule={handleNavigateModule} />
          )}

          {activeModule === 'portfolio' && (
            <>
              {portfolioSubTab === 'command' && (
                <PortafolioCommandCenter onNavigateSubTab={(sub) => setPortfolioSubTab(sub)} />
              )}
              {portfolioSubTab === 'clients' && (
                <ClientesEnterprise onOpenTopology={handleOpenTopologyForClient} />
              )}
              {portfolioSubTab === 'employees' && (
                <EmpleadosEnterprise
                  initialTab="team"
                  taxConfig={taxConfig}
                  onUpdateTaxConfig={setTaxConfig}
                />
              )}
              {portfolioSubTab === 'accounting' && (
                <ContabilidadYFacturacion taxConfig={taxConfig} />
              )}
            </>
          )}

          {activeModule === 'motors' && (
            <GestorMotoresCore taxConfig={taxConfig} onUpdateTaxConfig={setTaxConfig} />
          )}

          {activeModule === 'sentinel' && <SentinelDefenseSOC />}

          {activeModule === 'topology' && (
            <ClientTopology
              clientName={topologyClient || 'GlobalTech Corp / Banco BHD León'}
              onBack={() => {
                changeModule('portfolio');
                setPortfolioSubTab('clients');
              }}
            />
          )}

          {activeModule === 'fortress' && (
            <FortressWorkspaceView isAdmin={authUser?.role === 'ADMIN'} />
          )}
        </main>
      </div>
    </div>
  );
}

export function TestApp() {
  return (
    <EwbStoreProvider>
      <TestAppContent />
    </EwbStoreProvider>
  );
}

export default TestApp;