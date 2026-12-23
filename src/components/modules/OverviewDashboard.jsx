// src/components/modules/OverviewDashboard.jsx
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  Briefcase, Shield, Database, ArrowRight,
  TrendingUp, CheckCircle2, AlertTriangle, Network,
  GitBranch, Activity
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';
import { titaniumApi } from '../../services/titaniumApi';
import { ResumenCobros } from './AdminOperaciones';

const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

export const OverviewDashboard = ({ onNavigateModule }) => {
  const {
    clients = [],
    employees = [],
    invoices = [],
    expenses = [],
    sentinelIncidents = [],
    backupTickets = [],
    bearTraps = [],
    authToken,
    backendConnected
  } = useEwbStore();

  const [adminSummary, setAdminSummary] = useState(null);
  const [dbHealthStats, setDbHealthStats] = useState({
    tablesCount: 0,
    backupsCount: 0,
    migrationsCount: 0
  });

  const fetchOverview = useCallback(async () => {
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      const [schemaRes, filesRes] = await Promise.all([
        fetch(`${API_BASE}/fortress/schema`, { headers }).then((r) => r.json()).catch(() => null),
        fetch(`${API_BASE}/fortress/files`, { headers }).then((r) => r.json()).catch(() => null)
      ]);
      setDbHealthStats({
        tablesCount: schemaRes?.tables?.length || 0,
        backupsCount: filesRes?.backups?.length || 0,
        migrationsCount: filesRes?.migrations?.length || 0
      });
    } catch {
      // ignore offline
    }

    if (authToken) {
      try {
        const summary = await titaniumApi.adminSummary(authToken);
        setAdminSummary(summary);
      } catch {
        setAdminSummary(null);
      }
    }
  }, [authToken]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const liveMetrics = useMemo(() => {
    const activeClients = clients.filter((c) => c.status === 'ACTIVO');
    const pendingClients = clients.filter((c) => c.status !== 'ACTIVO');

    const billedFromInvoices = invoices.reduce((acc, inv) => acc + Number(inv.totalDop || 0), 0);
    const collectedDop = Number(adminSummary?.billing?.collectedDop ?? billedFromInvoices);
    const expectedMonthlyDop = Number(adminSummary?.billing?.expectedMonthlyDop ?? activeClients.reduce((acc, c) => acc + Number(c.monthlyFee || 0), 0));
    const totalExpenses = expenses.reduce((acc, exp) => acc + Number(exp.amountDop || 0), 0);

    const netMarginPct = collectedDop > 0
      ? Math.round(((collectedDop - totalExpenses) / collectedDop) * 100)
      : 0;

    const atRiskEmployees = employees.filter((e) => (e.completionPct ?? 85) < 80);
    const teamAvg = employees.length > 0
      ? Math.round(employees.reduce((acc, e) => acc + (e.completionPct ?? 85), 0) / employees.length)
      : 0;

    const openIncidents = sentinelIncidents.filter((i) => i.status !== 'RESUELTO' && i.status !== 'MITIGADO');
    const openBackups = backupTickets.filter((b) => b.status !== 'COMPLETADO');
    const trappedHits = bearTraps.reduce((acc, t) => acc + (Number(t.hitsCount) || 0), 0);

    const diagnostics = [];

    if (employees.length === 0) {
      diagnostics.push({
        level: 'OK',
        area: 'Equipo & Nómina',
        title: 'Sin colaboradores cargados todavía',
        detail: 'Registra personal en Portafolio → Empleados cuando actives nómina.',
        actionLabel: 'Ir a Equipo',
        targetModule: 'portfolio',
        targetSub: 'employees'
      });
    } else if (atRiskEmployees.length > 0) {
      diagnostics.push({
        level: 'WARN',
        area: 'Equipo & Nómina',
        title: `${atRiskEmployees.length} colaborador(es) bajo umbral 80%`,
        detail: atRiskEmployees.map((e) => `${e.name} (${e.completionPct}%)`).join(', '),
        actionLabel: 'Revisar Equipo',
        targetModule: 'portfolio',
        targetSub: 'employees'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Equipo & Nómina',
        title: 'Equipo sobre umbral meta ≥ 80%',
        detail: `${employees.length} colaborador(es) · promedio ${teamAvg}%.`,
        actionLabel: 'Ver Equipo',
        targetModule: 'portfolio',
        targetSub: 'employees'
      });
    }

    if (pendingClients.length > 0) {
      diagnostics.push({
        level: 'WARN',
        area: 'Clientes & Contratos',
        title: `${pendingClients.length} cliente(s) en validación o suspensión`,
        detail: pendingClients.slice(0, 3).map((c) => c.name).join(', '),
        actionLabel: 'Gestionar Clientes',
        targetModule: 'portfolio',
        targetSub: 'clients'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Clientes & Contratos',
        title: activeClients.length > 0 ? `${activeClients.length} cliente(s) activos` : 'Sin clientes pendientes',
        detail: activeClients.length > 0 ? 'Todos en estado ACTIVO.' : 'Agrega clientes desde CRM o Clientes.',
        actionLabel: 'Ver Cartera',
        targetModule: 'portfolio',
        targetSub: 'clients'
      });
    }

    if (openIncidents.length > 0) {
      diagnostics.push({
        level: 'CRIT',
        area: 'Sentinel SOC & Red',
        title: `${openIncidents.length} incidente(s) activo(s)`,
        detail: openIncidents[0]?.type || 'Incidente abierto en monitoreo.',
        actionLabel: 'Abrir SOC',
        targetModule: 'sentinel'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Sentinel SOC & Red',
        title: 'Sin incidentes abiertos',
        detail: `${bearTraps.length} señuelo(s) registrado(s) · ${trappedHits} evento(s).`,
        actionLabel: 'Ver Sentinel',
        targetModule: 'sentinel'
      });
    }

    if (openBackups.length > 0) {
      diagnostics.push({
        level: 'WARN',
        area: 'Fortress DB & Respaldos',
        title: `${openBackups.length} respaldo(s) pendiente(s)`,
        detail: `${dbHealthStats.backupsCount} backup(s) registrados en servidor.`,
        actionLabel: 'Ir a Fortress DB',
        targetModule: 'fortress'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Fortress DB & Respaldos',
        title: 'Sin tickets de respaldo pendientes',
        detail: `${dbHealthStats.tablesCount} tablas · ${dbHealthStats.backupsCount} backups.`,
        actionLabel: 'Abrir Fortress DB',
        targetModule: 'fortress'
      });
    }

    return {
      collectedDop,
      expectedMonthlyDop,
      totalExpenses,
      netMarginPct,
      activeCount: activeClients.length,
      pendingCount: pendingClients.length,
      teamAvg,
      trappedHits,
      diagnostics,
      alertsCount: diagnostics.filter((d) => d.level !== 'OK').length
    };
  }, [clients, employees, invoices, expenses, sentinelIncidents, backupTickets, bearTraps, dbHealthStats, adminSummary]);

  const monthlySeries = useMemo(() => {
    const map = new Map();
    for (const inv of invoices) {
      const m = String(inv.issueDate || '').slice(0, 7);
      if (!m) continue;
      map.set(m, (map.get(m) || 0) + Number(inv.totalDop || 0));
    }
    const entries = Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-6);
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);
    return entries.map(([month, total]) => ({
      month,
      total,
      pct: Math.max(6, Math.round((total / maxVal) * 100))
    }));
  }, [invoices]);

  const engineSummary = useMemo(() => {
    const grouped = new Map();
    for (const c of clients) {
      const eng = c.dbEngine || 'PostgreSQL 16';
      grouped.set(eng, (grouped.get(eng) || 0) + 1);
    }
    return Array.from(grouped.entries()).map(([engine, count]) => ({ engine, count }));
  }, [clients]);

  const fmtDop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Panel Ejecutivo — Titanium ERP &amp; Sentinel
          </h1>
          <p className="text-slate-400 mt-0.5">
            Datos reales sincronizados desde PostgreSQL (sin métricas simuladas).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full font-mono text-[11px] flex items-center gap-1.5 border ${
              liveMetrics.alertsCount > 0
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            {liveMetrics.alertsCount > 0 ? `${liveMetrics.alertsCount} Punto(s) por Revisar` : 'Sin alertas críticas'}
          </span>

          <span className={`px-3 py-1 rounded-full font-mono text-[11px] flex items-center gap-1.5 border ${
            backendConnected ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
          }`}>
            <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {backendConnected ? 'PostgreSQL en línea' : 'Sin conexión'}
          </span>
        </div>
      </div>

      <ResumenCobros />

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
            Estado Operativo Real
          </span>
          <span className="text-[11px] text-slate-500">Clic para ir directo al módulo</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {liveMetrics.diagnostics.map((item, idx) => (
            <div
              key={idx}
              onClick={() => onNavigateModule?.(item.targetModule, item.targetSub)}
              className={`cursor-pointer rounded-xl p-3.5 border transition flex flex-col justify-between space-y-2 ${
                item.level === 'CRIT'
                  ? 'bg-rose-950/30 border-rose-500/40 hover:border-rose-400'
                  : item.level === 'WARN'
                  ? 'bg-amber-950/25 border-amber-500/40 hover:border-amber-400'
                  : 'bg-slate-950 border-slate-800 hover:border-emerald-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">{item.area}</span>
                {item.level === 'OK' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className={`w-4 h-4 ${item.level === 'CRIT' ? 'text-rose-400' : 'text-amber-400'}`} />
                )}
              </div>

              <div>
                <strong className={`block text-xs ${item.level === 'CRIT' ? 'text-rose-300' : item.level === 'WARN' ? 'text-amber-300' : 'text-white'}`}>
                  {item.title}
                </strong>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.detail}</p>
              </div>

              <div className="pt-1 flex items-center justify-between text-[10px] font-bold text-sky-400">
                <span>{item.actionLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="font-bold text-sky-400 flex items-center gap-2 text-sm">
              <Briefcase className="w-4 h-4" /> Finanzas &amp; Cartera (Teseo)
            </span>
            <button type="button" onClick={() => onNavigateModule?.('portfolio', 'command')} className="text-[11px] text-slate-300 hover:text-sky-400 font-semibold flex items-center gap-1 transition">
              Gestionar Portafolio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Cobrado Mes</span>
              <strong className="text-base font-extrabold text-emerald-400 font-mono mt-1 block">{fmtDop(liveMetrics.collectedDop)}</strong>
              <span className="text-[10px] text-slate-500">Esperado: {fmtDop(liveMetrics.expectedMonthlyDop)}</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Cartera</span>
              <strong className="text-base font-extrabold text-white font-mono mt-1 block">{liveMetrics.activeCount} Act. · {liveMetrics.pendingCount} Esp.</strong>
              <span className="text-[10px] text-slate-500">Total: {clients.length} clientes</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Gastos</span>
              <strong className="text-base font-extrabold text-amber-300 font-mono mt-1 block">{fmtDop(liveMetrics.totalExpenses)}</strong>
              <span className="text-[10px] text-slate-500">Margen: {liveMetrics.netMarginPct}%</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="font-bold text-rose-400 flex items-center gap-2 text-sm">
              <Shield className="w-4 h-4" /> Sentinel SOC &amp; Redes
            </span>
            <button type="button" onClick={() => onNavigateModule?.('sentinel')} className="text-[11px] text-slate-300 hover:text-rose-400 font-semibold flex items-center gap-1 transition">
              Abrir Sentinel <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Incidentes</span>
              <strong className="text-base font-extrabold text-rose-400 font-mono mt-1 block">{sentinelIncidents.length}</strong>
              <span className="text-[10px] text-slate-500">Registrados en BD</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">BearTraps</span>
              <strong className="text-base font-extrabold text-indigo-400 font-mono mt-1 block">{bearTraps.length}</strong>
              <span className="text-[10px] text-slate-500">{liveMetrics.trappedHits} eventos</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Clientes / Sedes</span>
              <strong className="text-base font-extrabold text-sky-400 font-mono mt-1 block">{clients.length}</strong>
              <span className="text-[10px] text-slate-500">En monitoreo lógico</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">Facturación Real por Mes</h3>
              <p className="text-[11px] text-slate-400">Calculado únicamente desde facturas emitidas en PostgreSQL.</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-4 h-4" /> Margen {liveMetrics.netMarginPct}%
            </span>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
              Aún no hay facturas emitidas. Cuando registres facturas en Contabilidad, aparecerán aquí.
            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4">
              <div className="h-40 flex items-end justify-around gap-4 border-b border-slate-800 pb-2">
                {monthlySeries.map((item) => (
                  <div key={item.month} className="flex-1 h-full flex flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-mono text-slate-400">{Math.round(item.total / 1000)}k</span>
                    <div style={{ height: `${item.pct}%` }} className="w-8 bg-blue-600 rounded-t" title={`${item.month}: ${fmtDop(item.total)}`} />
                  </div>
                ))}
              </div>
              <div className="flex justify-around pt-2 font-mono text-[11px] text-slate-400">
                {monthlySeries.map((item) => <span key={item.month}>{item.month}</span>)}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="font-bold text-amber-400 flex items-center gap-1.5 text-sm">
                <GitBranch className="w-4 h-4" /> Control Rápido
              </span>
              <button type="button" onClick={() => onNavigateModule?.('motors')} className="text-[11px] text-slate-300 hover:text-amber-400 font-semibold">
                Motores →
              </button>
            </div>
            <button type="button" onClick={() => onNavigateModule?.('storefront')} className="w-full p-3 rounded-xl bg-slate-950 hover:border-blue-500 border border-slate-800 text-left transition">
              <strong className="text-blue-400 block">EWB Storefront &amp; Campaña</strong>
              <span className="text-[11px] text-slate-400">Precios, cupos, badges y cuentas bancarias.</span>
            </button>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px]">
              <strong className="text-slate-200 block">Fortress &amp; Migraciones</strong>
              <span className="text-slate-400">{dbHealthStats.tablesCount} tablas · {dbHealthStats.migrationsCount} migraciones</span>
            </div>
          </div>

          <button type="button" onClick={() => onNavigateModule?.('sentinel')} className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold flex items-center justify-center gap-1.5 transition">
            <Network className="w-4 h-4" />
            <span>Ir a Topologías (Sentinel)</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <span className="font-bold text-purple-400 flex items-center gap-2 text-sm">
            <Database className="w-4 h-4" /> Motores de Base de Datos por Clientes Activos
          </span>
          <button type="button" onClick={() => onNavigateModule?.('fortress')} className="text-[11px] text-slate-300 hover:text-purple-400 font-semibold flex items-center gap-1 transition">
            Abrir Fortress DB <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {engineSummary.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-400">
            No hay clientes registrados todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {engineSummary.map((row) => (
              <div key={row.engine} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <strong className="text-white">{row.engine}</strong>
                <span className="font-mono font-bold text-emerald-400">{row.count} cliente(s)</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OverviewDashboard;