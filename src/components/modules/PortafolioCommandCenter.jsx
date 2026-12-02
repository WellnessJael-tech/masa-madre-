// src/components/modules/PortafolioCommandCenter.jsx
import React, { useMemo } from 'react';
import {
  TrendingUp, Users, Building2, Receipt, AlertCircle,
  CheckCircle2, Clock, ArrowRight, FileCheck2, Sparkles
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';

const MONTHLY_DIAGNOSTIC = [
  { month: 'Jul', revenue: 68, expenses: 42, efficiency: 78 },
  { month: 'Ago', revenue: 74, expenses: 45, efficiency: 82 },
  { month: 'Sep', revenue: 71, expenses: 54, efficiency: 75 },
  { month: 'Oct', revenue: 85, expenses: 46, efficiency: 88 },
  { month: 'Nov', revenue: 94, expenses: 44, efficiency: 92 }
];

export const PortafolioCommandCenter = ({
  employees = [],
  projects = [],
  onNavigateSubTab
}) => {
  const { clients = [], employees: storeEmployees = [] } = useEwbStore();

  const effectiveEmployees = employees.length > 0 ? employees : storeEmployees;

  const stats = useMemo(() => {
    const totalEmployees = effectiveEmployees.length || 3;
    const aboveThreshold = effectiveEmployees.filter(e => (e.completionPct ?? 80) >= 80).length;
    const avgLoad = Math.round(
      effectiveEmployees.reduce((acc, e) => acc + (e.completionPct ?? 85), 0) / totalEmployees
    );

    const activeClients = clients.filter(c => c.status === 'ACTIVO');
    const pendingClients = clients.filter(c => c.status !== 'ACTIVO');

    // Liquidez base + igualas de nuevos clientes agregados
    const extraClientsFee = activeClients
      .filter(c => !['CLI-101', 'CLI-201'].includes(c.id))
      .reduce((acc, c) => acc + (Number(c.monthlyFee) || 0), 0);

    const netLiquidityDop = 4289056 + extraClientsFee;

    return {
      totalEmployees,
      aboveThreshold,
      avgLoad,
      activeCount: activeClients.length || 2,
      pendingCount: pendingClients.length || 2,
      pendingClients,
      netLiquidityDop
    };
  }, [effectiveEmployees, clients]);

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-6 text-xs">
      
      {/* TÍTULO EJECUTIVO */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Centro de Comando Ejecutivo del Portafolio
          </h1>
          <p className="text-slate-400 mt-0.5">
            Visión consolidada de liquidez, rentabilidad operativa, vigencia de contratos y carga del equipo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[11px]">
            Corte Operativo: Noviembre 2026
          </span>
        </div>
      </div>

      {/* FILA 1: 4 TARJETAS KPI LIMPIAS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] text-slate-400 font-semibold block">Liquidez Neta Disponible</span>
          <span className="text-2xl font-extrabold text-emerald-400 font-mono block">
            RD$ {stats.netLiquidityDop.toLocaleString()}
          </span>
          <span className="text-[11px] text-emerald-300 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +12.4% flujo libre tras provisiones
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] text-slate-400 font-semibold block">Rentabilidad Neta del Mes</span>
          <span className="text-2xl font-extrabold text-white font-mono block">+18.4%</span>
          <span className="text-[11px] text-sky-300">Margen operativo frente a mes anterior</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] text-slate-400 font-semibold block">Cartera Activa & Vigencia</span>
          <span className="text-2xl font-extrabold text-white font-mono block">
            {stats.activeCount} Activos · {stats.pendingCount} Espera
          </span>
          <span className="text-[11px] text-amber-300">
            {stats.pendingCount} expedientes en validación de firmas
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] text-slate-400 font-semibold block">Carga Operativa del Equipo</span>
          <span className="text-2xl font-extrabold text-sky-400 font-mono block">{stats.avgLoad}%</span>
          <span className="text-[11px] text-slate-400">
            {stats.aboveThreshold} de {stats.totalEmployees} sobre umbral meta ≥ 80%
          </span>
        </div>
      </div>

      {/* FILA 2: RADIOGRAFÍA FINANCIERA + DIAGNÓSTICO + ACCESOS A SUB-MÓDULOS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Gráfica Central Combinada + Factores de Impacto (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">Radiografía Financiera y Eficiencia Operativa</h3>
              <p className="text-[11px] text-slate-400">
                Cruce mensual de ingresos facturados, gastos/herramientas y cumplimiento de Ruta Crítica (CPM).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Ingresos
              </span>
              <span className="flex items-center gap-1.5 text-amber-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Gastos & Herramientas
              </span>
              <span className="flex items-center gap-1.5 text-sky-300">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Eficiencia CPM
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Barras Limpias */}
            <div className="md:col-span-7 bg-slate-950 border border-slate-800/80 rounded-xl p-4">
              <div className="h-44 flex items-end justify-around gap-3 border-b border-slate-800 pb-2">
                {MONTHLY_DIAGNOSTIC.map(item => (
                  <div key={item.month} className="flex-1 h-full flex flex-col items-center justify-end gap-1">
                    <div className="w-full h-full flex items-end justify-center gap-1.5">
                      <div
                        style={{ height: `${item.revenue}%` }}
                        className="w-4 bg-emerald-500/90 rounded-t transition-all"
                        title={`Ingresos ${item.month}: ${item.revenue}%`}
                      />
                      <div
                        style={{ height: `${item.expenses}%` }}
                        className="w-4 bg-amber-500/85 rounded-t transition-all"
                        title={`Gastos/Herramientas ${item.month}: ${item.expenses}%`}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-around pt-2 font-mono text-[11px] text-slate-400">
                {MONTHLY_DIAGNOSTIC.map(item => (
                  <div key={item.month} className="text-center">
                    <span className="block text-slate-300">{item.month}</span>
                    <span className="text-[10px] text-sky-400">{item.efficiency}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Diagnóstico Ejecutivo de Rentabilidad / Fugas */}
            <div className="md:col-span-5 bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-white text-xs border-b border-slate-800 pb-2">
                Factores de Impacto del Mes
              </h4>
              <ul className="space-y-2.5 text-[11px] text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Ingresos Cartera:</strong> Subieron +10.5% por renovación de arquitectura VK en Banco BHD.</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span><strong>Gastos & Herramientas:</strong> Licencias cloud y servidores al día (sin desviación presupuestaria).</span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span><strong>Riesgo CPM:</strong> 1 expediente comercial bajo umbral 80% con factura retenida preventivamente.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Columna Derecha: 3 Sub-módulos Limpios con Acceso Directo (4 cols) */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-3">
          <button
            onClick={() => onNavigateSubTab?.('clients')}
            className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-sky-500/40 rounded-2xl p-4 text-left transition group space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2 text-sm">
                <Building2 className="w-4 h-4 text-sky-400" /> Gestión de Clientes
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 transition" />
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="text-emerald-400 font-bold">{stats.activeCount} Contratos Vigentes</span>
              <span className="text-amber-300">{stats.pendingCount} en Validación Legal</span>
            </div>
          </button>

          <button
            onClick={() => onNavigateSubTab?.('employees')}
            className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-4 text-left transition group space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-emerald-400" /> Empleados & Proyectos
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition" />
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="text-sky-300 font-bold">{projects.length || 2} Proyectos CPM</span>
              <span className="text-slate-400">{stats.totalEmployees} colaboradores activos</span>
            </div>
          </button>

          <button
            onClick={() => onNavigateSubTab?.('accounting')}
            className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-4 text-left transition group space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2 text-sm">
                <Receipt className="w-4 h-4 text-amber-400" /> Contabilidad & Facturación
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition" />
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="text-emerald-400 font-bold">Cortes DGII al día</span>
              <span className="text-slate-400">Doble factura activa</span>
            </div>
          </button>
        </div>
      </div>

      {/* FILA 3: CONSOLA DE INTELIGENCIA OPERATIVA + RADAR DE CONTRATOS EN ESPERA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Bitácora Ejecutiva de RRHH y Operaciones</span>
          </h3>
          <div className="divide-y divide-slate-800/70 text-[11px]">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-200"><strong className="text-sky-400">RRHH:</strong> María Rodríguez solicitó licencia médica (2 días).</span>
              <span className="text-slate-500 font-mono">Hoy · 08:42 AM</span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-200"><strong className="text-amber-400">Validación Legal:</strong> Clínica Abreu subió contrato pendiente de firmas.</span>
              <span className="text-slate-500 font-mono">Hoy · 07:15 AM</span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-200"><strong className="text-emerald-400">Auditoría:</strong> Acta de cumplimiento entregada a Banco BHD León.</span>
              <span className="text-slate-500 font-mono">Ayer · 05:30 PM</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-amber-400" />
              <span>Radar de Prospectos en Validación de Contrato</span>
            </h3>
            <button
              onClick={() => onNavigateSubTab?.('clients')}
              className="text-[11px] text-sky-400 hover:underline font-semibold"
            >
              Revisar documentos →
            </button>
          </div>
          <div className="space-y-2.5 text-[11px]">
            {stats.pendingClients.length > 0 ? (
              stats.pendingClients.slice(0, 3).map(pc => (
                <div key={pc.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <strong className="text-white block">
                      {pc.name} — {(pc.services || []).join(' + ') || 'Arquitectura Empresarial'}
                    </strong>
                    <span className="text-slate-400">
                      Reuniones: {pc.meetingsCount || 1}/3 · {pc.contractFile ? `Archivo: ${pc.contractFile}` : 'Documento técnico en revisión'}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 font-bold">
                    {pc.status === 'EN_VALIDACION' ? 'En Validación' : pc.status}
                  </span>
                </div>
              ))
            ) : (
              <>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <strong className="text-white block">Clínica Abreu — ERP Médico + Portal Citas (V3)</strong>
                    <span className="text-slate-400">Reuniones: 2/3 · Documento técnico subido (Falta firma cliente)</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 font-bold">En Validación</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <strong className="text-white block">Grupo Ramos — Auditoría Redes & Ciberseguridad (VK)</strong>
                    <span className="text-slate-400">Reuniones: 1/3 · Cotización y Ruta Crítica en revisión</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 font-bold">Pre-Cotización</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortafolioCommandCenter;