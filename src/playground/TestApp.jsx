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
import { EwbStorefrontAdmin } from '../components/modules/EwbStorefrontAdmin';
import SentinelDefenseSOC from '../components/modules/SentinelDefenseSOC';
import ClientTopology from '../components/modules/ClientTopology';
import FortressDB from '../components/modules/FortressDB';
import { PrismaDbaConsole } from '../components/modules/PrismaDbaConsole';
import { TopbarUserAndAlerts } from '../components/modules/UserProfileAndNotifications';
import {
  Search, ShieldCheck, Mail, KeyRound,
  Database, WifiOff, LogOut, ArrowRight, AlertTriangle
} from 'lucide-react';

function TitaniumLogo({ className = 'w-11 h-11' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className={className} role="img" aria-label="Titanium ERP">
      <polygon points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5" fill="#0F172A" stroke="#334155" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12.5 13.5 H35.5 L33.5 18.5 H14.5 Z" fill="#F8FAFC" />
      <rect x="21" y="18.5" width="6" height="3" fill="#2563EB" />
      <path d="M21 21.5 H27 V33 L24 36 L21 33 Z" fill="#F8FAFC" />
    </svg>
  );
}

function TitaniumLoginGate() {
  const { login, backendConnected } = useEwbStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <TitaniumLogo className="w-11 h-11 shrink-0" />
            <div>
              <h1 className="text-base font-extrabold text-white tracking-[0.12em]">
                TITANIUM <span className="text-blue-500">ERP</span>
              </h1>
              <p className="text-[11px] text-slate-400">Núcleo Operativo · Acceso JWT</p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono border flex items-center gap-1.5 ${
              backendConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${backendConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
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
                placeholder="admin@ewbstorefront.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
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
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Error de Autenticación</strong>
                <span>{error}. Verifica que el servidor esté en línea y que VITE_API_URL apunte a él.</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl transition flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Validando Credenciales...' : 'Ingresar a Titanium ERP'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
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
  const { authUser, logout, backendConnected, clients = [] } = useEwbStore();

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

  const activeClients = clients.filter((c) => c.status === 'ACTIVO');
  const avgSla = activeClients.length > 0
    ? (activeClients.reduce((sum, c) => sum + (Number(c.slaPct) || 99.9), 0) / activeClients.length).toFixed(2)
    : null;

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
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs font-bold tracking-wider flex items-center gap-2 shrink-0">
              <TitaniumLogo className="w-4 h-4" />
              <span>TITANIUM <span className="text-blue-500">ERP</span></span>
            </span>

            <span
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono shrink-0 ${
                backendConnected
                  ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
              title={backendConnected ? `Conectado al servidor (${(import.meta.env.VITE_API_URL || 'localhost:4000').replace(/^https?:\/\//, '')})` : 'Servidor no disponible'}
            >
              {backendConnected ? <Database className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {backendConnected ? 'Servidor OK' : 'Sin conexión'}
            </span>

            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar clientes, proyectos, nodos de red..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
              <ShieldCheck className="w-3.5 h-3.5" />
              {avgSla ? `${avgSla}% SLA` : `${clients.length} clientes`}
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

          {activeModule === 'storefront' && <EwbStorefrontAdmin />}

          {activeModule === 'motors' && (
            <GestorMotoresCore taxConfig={taxConfig} onUpdateTaxConfig={setTaxConfig} />
          )}

          {activeModule === 'sentinel' && <SentinelDefenseSOC />}

          {activeModule === 'topology' && (
            <ClientTopology
              clientName={topologyClient || activeClients[0]?.name || 'Sin cliente seleccionado'}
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