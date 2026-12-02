// src/components/layout/Sidebar.jsx
import React, { useState } from 'react';
import {
  Home, Briefcase, Shield, Database, Orbit,
  Users, Building2, Receipt, ChevronRight, Activity
} from 'lucide-react';

export const Sidebar = ({ activeModule, onSelectModule, activeSubTab, onSelectSubTab }) => {
  const [portfolioMenuOpen, setPortfolioMenuOpen] = useState(false);

  const handleSubNavigation = (moduleKey, subTabKey) => {
    onSelectModule(moduleKey);
    if (subTabKey && onSelectSubTab) {
      onSelectSubTab(subTabKey);
    }
    setPortfolioMenuOpen(false);
  };

  return (
    <aside
      className="w-16 bg-slate-950 border-r border-slate-800/90 flex flex-col items-center py-4 justify-between relative z-40 shrink-0 select-none"
      onMouseLeave={() => setPortfolioMenuOpen(false)}
    >
      {/* Logo / Pulso Superior */}
      <div className="flex flex-col items-center gap-5 w-full">
        <button
          onClick={() => handleSubNavigation('overview')}
          className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 hover:bg-sky-500/20 transition"
          title="Titanium Core ERP — Vista General"
        >
          <Activity className="w-5 h-5" />
        </button>

        <div className="w-8 h-px bg-slate-800" />

        {/* Navegación Principal */}
        <nav className="flex flex-col items-center gap-3 w-full px-2">
          {/* Inicio / Overview */}
          <button
            onClick={() => handleSubNavigation('overview')}
            title="Inicio & Resumen Ejecutivo"
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition ${
              activeModule === 'overview'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Home className="w-5 h-5" />
          </button>

          {/* Portafolio con Submenús Flotantes */}
          <div
            className="relative w-full flex justify-center"
            onMouseEnter={() => setPortfolioMenuOpen(true)}
          >
            <button
              onClick={() => {
                handleSubNavigation('portfolio', 'command');
                setPortfolioMenuOpen(prev => !prev);
              }}
              title="Portafolio Empresarial (Clientes, Empleados y Contabilidad)"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition relative ${
                activeModule === 'portfolio'
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Briefcase className="w-5 h-5" />
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 absolute right-1.5 bottom-1.5" />
            </button>

            {/* Submenú Flotante Limpio */}
            {portfolioMenuOpen && (
              <div className="absolute left-14 top-0 w-64 bg-slate-900/98 backdrop-blur-md border border-slate-800 rounded-2xl p-2.5 shadow-2xl space-y-1 z-50">
                <div className="px-3 py-1.5 border-b border-slate-800/80 mb-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                    Portafolio Operativo
                  </span>
                </div>

                <button
                  onClick={() => handleSubNavigation('portfolio', 'command')}
                  className={`w-full px-3 py-2 rounded-xl text-xs text-left flex items-center justify-between transition ${
                    activeModule === 'portfolio' && activeSubTab === 'command'
                      ? 'bg-indigo-500/20 text-indigo-300 font-bold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>Centro de Comando</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                <button
                  onClick={() => handleSubNavigation('portfolio', 'clients')}
                  className={`w-full px-3 py-2 rounded-xl text-xs text-left flex items-center justify-between transition ${
                    activeModule === 'portfolio' && activeSubTab === 'clients'
                      ? 'bg-sky-500/20 text-sky-300 font-bold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-sky-400" />
                    Gestión de Clientes
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                <button
                  onClick={() => handleSubNavigation('portfolio', 'employees')}
                  className={`w-full px-3 py-2 rounded-xl text-xs text-left flex items-center justify-between transition ${
                    activeModule === 'portfolio' && activeSubTab === 'employees'
                      ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    Empleados & Proyectos
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                <button
                  onClick={() => handleSubNavigation('portfolio', 'accounting')}
                  className={`w-full px-3 py-2 rounded-xl text-xs text-left flex items-center justify-between transition ${
                    activeModule === 'portfolio' && activeSubTab === 'accounting'
                      ? 'bg-amber-500/20 text-amber-300 font-bold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Receipt className="w-3.5 h-3.5 text-amber-400" />
                    Contabilidad & Facturación
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
              </div>
            )}
          </div>

          {/* Sentinel SOC & Redes */}
          <button
            onClick={() => handleSubNavigation('sentinel')}
            title="Sentinel SOC, Topología & Wireshark DPI"
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition ${
              activeModule === 'sentinel'
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Shield className="w-5 h-5" />
          </button>

          {/* Base de Datos & Auditoría */}
          <button
            onClick={() => handleSubNavigation('fortress')}
            title="Fortress DB & Cumplimiento Legal"
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition ${
              activeModule === 'fortress'
                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Database className="w-5 h-5" />
          </button>
        </nav>
      </div>

      {/* Núcleo Inferior: Constelación de Motores (Reemplaza el icono $) */}
      <div className="flex flex-col items-center gap-3 w-full px-2">
        <div className="w-8 h-px bg-slate-800" />
        <button
          onClick={() => handleSubNavigation('motors')}
          title="Gestor de Motores Core (Teseo & Masa Madre)"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition relative ${
            activeModule === 'motors'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-lg'
              : 'text-slate-400 hover:text-amber-300 hover:bg-slate-900'
          }`}
        >
          <Orbit className="w-5 h-5" />
          <span className="w-2 h-2 rounded-full bg-emerald-400 absolute top-1.5 right-1.5" />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;