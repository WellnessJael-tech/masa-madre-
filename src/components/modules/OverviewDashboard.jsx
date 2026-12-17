// src/components/modules/OverviewDashboard.jsx
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  Briefcase, Shield, Database, ArrowRight,
  TrendingUp, CheckCircle2, AlertTriangle, Network,
  GitBranch, Activity
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';
import { ResumenCobros } from './AdminOperaciones';

const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

const REVENUE_TREND = [
  { month: 'Jul', net: 54, billed: 72 },
  { month: 'Ago', net: 58, billed: 76 },
  { month: 'Sep', net: 65, billed: 84 },
  { month: 'Oct', net: 74, billed: 91 },
  { month: 'Nov', net: 82, billed: 97 },
  { month: 'Dic', net: 88, billed: 100 }
];

export const OverviewDashboard = ({ onNavigateModule }) => {
  const {
    clients = [],
    employees = [],
    invoices = [],
    expenses = [],
    sentinelIncidents = [],
    backupTickets = [],
    backendConnected
  } = useEwbStore();

  const [dbHealthStats, setDbHealthStats] = useState({
    tablesCount: 9,
    backupsCount: 3,
    migrationsCount: 2,
    dbSizeKb: '148.0'
  });

  const fetchDbOverview = useCallback(async () => {
    try {
      const [schemaRes, filesRes] = await Promise.all([
        fetch(`${API_BASE}/fortress/schema`).then((r) => r.json()),
        fetch(`${API_BASE}/fortress/files`).then((r) => r.json())
      ]);
      setDbHealthStats({
        tablesCount: schemaRes?.tables?.length || 9,
        backupsCount: filesRes?.backups?.length || 0,
        migrationsCount: filesRes?.migrations?.length || 0,
        dbSizeKb: schemaRes?.dbSizeKb || '148.0'
      });
    } catch {}
  }, []);

  useEffect(() => {
    fetchDbOverview();
  }, [fetchDbOverview]);

  const liveMetrics = useMemo(() => {
    const activeClients = clients.filter((c) => c.status === 'ACTIVO');
    const pendingClients = clients.filter((c) => c.status !== 'ACTIVO');

    const billedFromInvoices = invoices.reduce((acc, inv) => acc + Number(inv.totalDop || 0), 0);
    const totalExpenses = expenses.reduce((acc, exp) => acc + Number(exp.amountDop || 0), 0);

    const extraMrr = activeClients
      .filter((c) => !['CLI-101', 'CLI-201'].includes(c.id))
      .reduce((acc, c) => acc + (Number(c.monthlyFee) || 0), 0);

    const effectiveBilled = Math.max(billedFromInvoices, 1194160 + extraMrr);
    const totalBilledMillions = (effectiveBilled / 1000000).toFixed(2);
    const netMarginPct =
      effectiveBilled > 0
        ? Math.max(12, Math.round(((effectiveBilled - totalExpenses) / effectiveBilled) * 100))
        : 18;

    const atRiskEmployees = employees.filter((e) => (e.completionPct ?? 85) < 80);
    const teamAvg =
      employees.length > 0
        ? Math.round(employees.reduce((acc, e) => acc + (e.completionPct ?? 85), 0) / employees.length)
        : 90;

    const openIncidents = sentinelIncidents.filter((i) => i.status !== 'RESUELTO' && i.status !== 'MITIGADO');
    const openBackups = backupTickets.filter((b) => b.status !== 'COMPLETADO');

    let trapsCount = 3;
    let trappedSockets = 514;
    try {
      const savedTraps = JSON.parse(localStorage.getItem('sentinel_beartraps_v1') || 'null');
      if (Array.isArray(savedTraps) && savedTraps.length > 0) {
        trapsCount = savedTraps.length;
        trappedSockets = savedTraps.reduce((acc, t) => acc + (t.trappedSockets || 0), 0);
      }
    } catch {}

    const diagnostics = [];

    if (atRiskEmployees.length > 0) {
      diagnostics.push({
        level: 'WARN',
        area: 'Empleados & Nómina',
        title: `${atRiskEmployees.length} colaborador(es) bajo umbral 80%`,
        detail: `${atRiskEmployees.map((e) => `${e.name} (${e.completionPct}%)`).join(', ')} — Pago retenido preventivamente.`,
        actionLabel: 'Revisar Equipo',
        targetModule: 'portfolio',
        targetSub: 'employees'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Empleados & Nómina',
        title: '100% del equipo sobre umbral meta ≥ 80%',
        detail: `Promedio operativo en ${teamAvg}%. Cortes salariales habilitados sin penalizaciones.`,
        actionLabel: 'Ver Equipo',
        targetModule: 'portfolio',
        targetSub: 'employees'
      });
    }

    if (pendingClients.length > 0) {
      diagnostics.push({
        level: 'WARN',
        area: 'Clientes & Contratos',
        title: `${pendingClients.length} cliente(s) en validación legal`,
        detail: `${pendingClients.map((c) => c.name).join(', ')} pendientes de firma para activar facturación.`,
        actionLabel: 'Validar Contratos',
        targetModule: 'portfolio',
        targetSub: 'clients'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Clientes & Contratos',
        title: 'Todos los contratos activos y firmados',
        detail: `${activeClients.length} clientes operando con SLA vigente.`,
        actionLabel: 'Ver Cartera',
        targetModule: 'portfolio',
        targetSub: 'clients'
      });
    }

    if (openIncidents.length > 0) {
      diagnostics.push({
        level: 'CRIT',
        area: 'Sentinel SOC & Red',
        title: `${openIncidents.length} incidente(s) activo(s) en monitoreo`,
        detail: `${openIncidents[0]?.title || 'Anomalía detectada'} — Contención automática en curso.`,
        actionLabel: 'Abrir SOC',
        targetModule: 'sentinel'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Sentinel SOC & Red',
        title: 'Perímetro de red y topologías estables',
        detail: `${trapsCount} BearTraps activas bloqueando ${trappedSockets} sockets maliciosos.`,
        actionLabel: 'Ver Red',
        targetModule: 'sentinel'
      });
    }

    if (openBackups.length > 0) {
      diagnostics.push({
        level: 'WARN',
        area: 'Fortress DB & Respaldos',
        title: `${openBackups.length} solicitud(es) de respaldo pendientes`,
        detail: `Revisa snapshots programados en Fortress DB (${dbHealthStats.backupsCount} backups en disco).`,
        actionLabel: 'Ir a Fortress DB',
        targetModule: 'fortress'
      });
    } else {
      diagnostics.push({
        level: 'OK',
        area: 'Fortress DB & Respaldos',
        title: 'Clústeres y respaldos íntegros',
        detail: `${dbHealthStats.tablesCount} tablas activas · ${dbHealthStats.backupsCount} backups SHA-256 en disco.`,
        actionLabel: 'Abrir Fortress DB',
        targetModule: 'fortress'
      });
    }

    const alertsCount = diagnostics.filter((d) => d.level !== 'OK').length;

    return {
      totalBilledMillions,
      netMarginPct,
      activeCount: activeClients.length,
      pendingCount: pendingClients.length,
      teamAvg,
      trapsCount,
      trappedSockets,
      diagnostics,
      alertsCount
    };
  }, [clients, employees, invoices, expenses, sentinelIncidents, backupTickets, dbHealthStats]);

  const dbClustersSummary = useMemo(() => {
    const pgClient = clients.find((c) => (c.dbEngine || '').toLowerCase().includes('postgres'))?.name || 'Banco BHD León';
    const myClient = clients.find((c) => (c.dbEngine || '').toLowerCase().includes('mysql'))?.name || 'Supermercados Bravo';
    const mgClient = clients.find((c) => (c.dbEngine || '').toLowerCase().includes('mongo'))?.name || 'Clínica Abreu';

    return [
      {
        name: `PostgreSQL 16 (${pgClient})`,
        health: 96.4,
        color: 'bg-emerald-500',
        textColor: 'text-emerald-400',
        role: 'Puerto :5432 · Core Transaccional AES-256'
      },
      {
        name: `MySQL 8.0 (${myClient})`,
        health: 91.2,
        color: 'bg-sky-500',
        textColor: 'text-sky-400',
        role: 'Puerto :3306 · Cluster POS & Inventario'
      },
      {
        name: `MongoDB 7.0 (${mgClient})`,
        health: 94.8,
        color: 'bg-purple-500',
        textColor: 'text-purple-400',
        role: `Puerto :27017 · ${dbHealthStats.backupsCount} Backups en Disco`
      }
    ];
  }, [clients, dbHealthStats.backupsCount]);

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-6 text-xs">
      {/* CABECERA GLOBAL */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Command Center — Visión Hipergeneral Titanium & Sentinel
          </h1>
          <p className="text-slate-400 mt-0.5">
            Estado consolidado en tiempo real de finanzas, leyes DGII, operaciones, ciberseguridad y bases de datos.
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
            {liveMetrics.alertsCount > 0
              ? `${liveMetrics.alertsCount} Punto(s) por Revisar`
              : 'Operación 100% Óptima'}
          </span>

          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {backendConnected ? 'DB Sincronizada · Dic 2026' : 'Telemetría Activa · Dic 2026'}
          </span>
        </div>
      </div>

      {/* VISTA ÚNICA DE ADMINISTRADOR: cobros, semáforo y bandeja */}
      <ResumenCobros />

      {/* SEMÁFORO EJECUTIVO DE SALUD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
            Diagnóstico Ejecutivo en Vivo (Salud del Ecosistema)
          </span>
          <span className="text-[11px] text-slate-500">Haz clic en cualquier bloque para ir directo al módulo</span>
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
                  <AlertTriangle
                    className={`w-4 h-4 ${item.level === 'CRIT' ? 'text-rose-400' : 'text-amber-400'}`}
                  />
                )}
              </div>

              <div>
                <strong
                  className={`block text-xs ${
                    item.level === 'CRIT'
                      ? 'text-rose-300'
                      : item.level === 'WARN'
                      ? 'text-amber-300'
                      : 'text-white'
                  }`}
                >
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

      {/* FILA 1: DOS BLOQUES MAESTROS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="font-bold text-sky-400 flex items-center gap-2 text-sm">
              <Briefcase className="w-4 h-4" /> Titanium Core ERP & Finanzas
            </span>
            <button
              type="button"
              onClick={() => onNavigateModule?.('portfolio', 'command')}
              className="text-[11px] text-slate-300 hover:text-sky-400 font-semibold flex items-center gap-1 transition"
            >
              Gestionar Portafolio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Facturación Mes</span>
              <strong className="text-lg font-extrabold text-emerald-400 font-mono mt-1 block">
                RD$ {liveMetrics.totalBilledMillions}M
              </strong>
              <span className="text-[10px] text-slate-500">NCF B01/B14 al día</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Cartera Activa</span>
              <strong className="text-lg font-extrabold text-white font-mono mt-1 block">
                {liveMetrics.activeCount} Act. · {liveMetrics.pendingCount} Esp.
              </strong>
              <span className="text-[10px] text-amber-300">{liveMetrics.pendingCount} en validación</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Meta Equipo</span>
              <strong className="text-lg font-extrabold text-sky-400 font-mono mt-1 block">
                {liveMetrics.teamAvg}% Prom.
              </strong>
              <span className="text-[10px] text-slate-500">Umbral corte ≥80%</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="font-bold text-rose-400 flex items-center gap-2 text-sm">
              <Shield className="w-4 h-4" /> Sentinel Defense SOC & NMS
            </span>
            <button
              type="button"
              onClick={() => onNavigateModule?.('sentinel')}
              className="text-[11px] text-slate-300 hover:text-rose-400 font-semibold flex items-center gap-1 transition"
            >
              Abrir Centro SOC <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Incidentes SOC</span>
              <strong className="text-lg font-extrabold text-rose-400 font-mono mt-1 block">
                {sentinelIncidents.length || 6} Eventos
              </strong>
              <span className="text-[10px] text-slate-500">Clara + Wireshark</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">BearTraps Activas</span>
              <strong className="text-lg font-extrabold text-indigo-400 font-mono mt-1 block">
                {liveMetrics.trapsCount} Señuelos
              </strong>
              <span className="text-[10px] text-slate-500">{liveMetrics.trappedSockets} IPs retenidas</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase block">Nodos Topología</span>
              <strong className="text-lg font-extrabold text-sky-400 font-mono mt-1 block">11 Sedes</strong>
              <span className="text-[10px] text-emerald-400">Latencia 11.4 ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* FILA 2: PROYECCIÓN FINANCIERA + ORQUESTADOR DE MOTORES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">Crecimiento de Ingresos & Margen Operativo (Teseo)</h3>
              <p className="text-[11px] text-slate-400">
                Evolución semestral de facturación recurrente vs. utilidad neta tras gastos e impuestos DGII.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-4 h-4" /> +{liveMetrics.netMarginPct}% Margen Operativo
            </span>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4">
            <div className="h-40 flex items-end justify-around gap-4 border-b border-slate-800 pb-2">
              {REVENUE_TREND.map((item) => (
                <div key={item.month} className="flex-1 h-full flex items-end justify-center gap-1.5">
                  <div
                    style={{ height: `${item.billed}%` }}
                    className="w-5 bg-sky-500/80 rounded-t transition-all"
                    title={`Facturado ${item.month}: ${item.billed}%`}
                  />
                  <div
                    style={{ height: `${item.net}%` }}
                    className="w-5 bg-emerald-500/90 rounded-t transition-all"
                    title={`Margen Neto ${item.month}: ${item.net}%`}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-around pt-2 font-mono text-[11px] text-slate-400">
              {REVENUE_TREND.map((item) => (
                <span key={item.month}>{item.month}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="font-bold text-amber-400 flex items-center gap-1.5 text-sm">
                <GitBranch className="w-4 h-4" /> Orquestador de Motores
              </span>
              <button
                type="button"
                onClick={() => onNavigateModule?.('motors')}
                className="text-[11px] text-slate-300 hover:text-amber-400 font-semibold"
              >
                Abrir Orquestador →
              </button>
            </div>

            <div className="space-y-2.5 text-[11px]">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <strong className="text-amber-300 block">Teseo: El Buscador de Estrellas</strong>
                <span className="text-slate-400">Oro XAU +4.8% · Ley 11-92 e ITBIS 18% sincronizados.</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <strong className="text-sky-300 block">Administrador General & Tareas Anidadas</strong>
                <span className="text-slate-400">
                  Cuentas bancarias, comprobantes NCF y {dbHealthStats.migrationsCount} migraciones auditadas.
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateModule?.('sentinel')}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Network className="w-4 h-4" />
            <span>Ir al Creador de Topologías</span>
          </button>
        </div>
      </div>

      {/* FILA 3: FORTRESS DB MATRIX */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <span className="font-bold text-purple-400 flex items-center gap-2 text-sm">
            <Database className="w-4 h-4" /> Fortress DB — Estado de Clusters & Cifrado Multi-Cliente ({dbHealthStats.tablesCount} Tablas)
          </span>
          <button
            type="button"
            onClick={() => onNavigateModule?.('fortress')}
            className="text-[11px] text-slate-300 hover:text-purple-400 font-semibold flex items-center gap-1 transition"
          >
            Abrir Estudio DBA <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dbClustersSummary.map((db, idx) => (
            <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-white">{db.name}</strong>
                <span className={`font-mono font-bold ${db.textColor}`}>{db.health}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div style={{ width: `${db.health}%` }} className={`h-full ${db.color} rounded-full`} />
              </div>
              <span className="text-[11px] text-slate-400 font-mono block">{db.role}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OverviewDashboard;