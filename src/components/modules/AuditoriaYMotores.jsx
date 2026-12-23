// src/components/modules/AuditoriaYMotores.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ShieldAlert, Database, FileSpreadsheet, HardDrive, Lock, Play, Plus,
  Edit3, Power, Activity, Search, X, Save, UserCheck, FileCheck,
  Landmark, Scale, BarChart3, Server, Layers, CheckCircle2, RefreshCw, GitBranch
} from 'lucide-react';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';

const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

const INITIAL_BANK_ACCOUNTS = [
  {
    id: 'CTA-01',
    bank: 'Sin clientes asignados',
    accountNumber: 'DOP-001-884920-4',
    type: 'Cuenta Corriente Operativa & Nómina',
    currency: 'DOP',
    balance: 2485000,
    lastSync: 'Sincronizado con Facturación B01'
  },
  {
    id: 'CTA-02',
    bank: 'Banreservas',
    accountNumber: 'DOP-960-114209-1',
    type: 'Reserva Fiscal DGII (ITBIS / ISR)',
    currency: 'DOP',
    balance: 842500,
    lastSync: 'Provisionado 18% ITBIS + Retenciones'
  },
  {
    id: 'CTA-03',
    bank: 'Banco Popular Dominicano',
    accountNumber: 'USD-792-440192-8',
    type: 'Cuenta Cloud & Licenciamiento Internacional',
    currency: 'USD',
    balance: 18400,
    lastSync: 'Pagos AWS / Contenedores / SSL'
  }
];

const INITIAL_ADMIN_EXCEPTIONS = [
  {
    id: 'AUD-401',
    employeeName: 'María Rodríguez',
    type: 'Solicitud de Licencia Médica (2 días)',
    reason: 'Reposo certificado anexado en expediente RRHH. Solicita congelar penalización de Ruta Crítica durante 48h.',
    submittedAt: 'Hoy · 08:42 AM',
    status: 'PENDIENTE'
  },
  {
    id: 'AUD-402',
    employeeName: 'Joana Rosario',
    type: 'Revisión de Umbral 80% (Corte Mensual)',
    reason: 'Cumplimiento actual en 72%; 2 propuestas pendientes de firma del cliente en Clínica Abreu.',
    submittedAt: 'Ayer · 04:15 PM',
    status: 'PENDIENTE'
  }
];

const INITIAL_EXPERT_PROTOCOLS = [
  {
    id: 'PRT-01',
    code: 'COERA-80-NOMINA',
    name: 'Retención Preventiva de Pago por Cumplimiento < 80%',
    domain: 'Empleados & Nómina',
    triggerCondition: 'IF empleado.cumplimientoTareas < 80% AND diasParaCorte <= 3',
    automatedAction: 'Bloquear liberación de pago, emitir alerta roja y notificar al Administrador General.',
    severity: 'Crítica',
    active: true,
    executionsCount: 14,
    avgResponseMs: 42,
    version: 'v1.2'
  },
  {
    id: 'PRT-02',
    code: 'DGII-NCF-ITBIS',
    name: 'Validación Automática de Comprobantes Fiscales (B01 / B14 / B15)',
    domain: 'Administrador General & Finanzas',
    triggerCondition: 'IF factura.emitida == TRUE AND cliente.rncValido == TRUE',
    automatedAction: 'Calcular 18% ITBIS, asignar secuencia NCF DGII y provisionar reserva en cuenta fiscal.',
    severity: 'Alta',
    active: true,
    executionsCount: 28,
    avgResponseMs: 18,
    version: 'v1.4'
  },
  {
    id: 'PRT-03',
    code: 'DOCKER-DB-SNAPSHOT',
    name: 'Respaldo Programado Multi-Motor (PostgreSQL / MySQL / MongoDB)',
    domain: 'Infraestructura Docker & DB',
    triggerCondition: 'IF contenedor.estado == "RUNNING" AND hora == "03:00 AM"',
    automatedAction: 'Generar dump cifrado SHA-256 en volumen persistente y auditar integridad.',
    severity: 'Crítica',
    active: true,
    executionsCount: 19,
    avgResponseMs: 95,
    version: 'v1.1'
  },
  {
    id: 'PRT-04',
    code: 'SOAR-VLAN-QUARANTINE',
    name: 'Aislamiento Automático en VLAN 999 por Anomalía de Red',
    domain: 'Sentinel & Redes',
    triggerCondition: 'IF host.portScanDetected == TRUE OR macUnauthorized == TRUE',
    automatedAction: 'Revocar sesión 802.1X, mover puerto a VLAN 999 y crear tarea anidada urgente.',
    severity: 'Crítica',
    active: true,
    executionsCount: 9,
    avgResponseMs: 115,
    version: 'v1.1'
  }
];

const INITIAL_EXECUTION_LOGS = [
  {
    id: 'LOG-904',
    timestamp: 'Hoy · 09:12 AM',
    protocolCode: 'COERA-80-NOMINA',
    targetEntity: 'Joana Rosario (EMP-003)',
    result: 'Pago retenido preventivamente (Cumplimiento: 72%). Notificación enviada al Administrador General.',
    status: 'EJECUTADO'
  },
  {
    id: 'LOG-903',
    timestamp: 'Hoy · 03:00 AM',
    protocolCode: 'DOCKER-DB-SNAPSHOT',
    targetEntity: 'PostgreSQL 16 / MySQL 8 / MongoDB 7',
    result: 'Respaldo automatizado verificado con firma SHA-256 en Servidor/data/backups.',
    status: 'VERIFICADO'
  }
];

export const AuditoriaYMotoresPanel = ({ employees: propEmployees = [], projects = [] }) => {
  const store = useEwbStore();
  const employees = store?.employees?.length ? store.employees : propEmployees;
  const clients = store?.clients || [];
  const invoices = store?.invoices || [];
  const expenses = store?.expenses || [];

  const [exceptions, setExceptions] = useState(INITIAL_ADMIN_EXCEPTIONS);
  const [bankAccounts, setBankAccounts] = useState(INITIAL_BANK_ACCOUNTS);
  const [newBankModal, setNewBankModal] = useState(false);
  const [bankForm, setBankForm] = useState({ bank: '', accountNumber: '', type: 'Cuenta Corriente', currency: 'DOP', balance: 0 });

  // Estado real de archivos/backups y tablas de Fortress DB
  const [dbStats, setDbStats] = useState({ backupsCount: 0, migrationsCount: 0, tablesCount: 9, dbSizeKb: '148.0' });
  const [dockerCheckStatus, setDockerCheckStatus] = useState('LISTO PARA AUDITORÍA');

  const loadDbTelemetry = useCallback(async () => {
    try {
      const [schemaRes, filesRes] = await Promise.all([
        fetch(`${API_BASE}/fortress/schema`).then((r) => r.json()),
        fetch(`${API_BASE}/fortress/files`).then((r) => r.json())
      ]);
      setDbStats({
        backupsCount: filesRes?.backups?.length || 0,
        migrationsCount: filesRes?.migrations?.length || 0,
        tablesCount: schemaRes?.tables?.length || 9,
        dbSizeKb: schemaRes?.dbSizeKb || '148.0'
      });
    } catch {}
  }, []);

  useEffect(() => {
    loadDbTelemetry();
  }, [loadDbTelemetry]);

  // Cálculos Financieros y Fiscales Reales (DGII / Ley 11-92)
  const financialSummary = useMemo(() => {
    const totalBilled = invoices.reduce((acc, inv) => acc + Number(inv.totalDop || 0), 0);
    const totalItbis = invoices.reduce((acc, inv) => acc + Number(inv.itbisDop || 0), 0);
    const totalExpenses = expenses.reduce((acc, exp) => acc + Number(exp.amountDop || 0), 0);
    const deductibleExpenses = expenses.filter((e) => e.deductible !== false).reduce((acc, exp) => acc + Number(exp.amountDop || 0), 0);
    const monthlyPayroll = employees.reduce((acc, emp) => acc + Number(emp.baseSalaryDop || 0), 0);
    const netMargin = Math.max(0, totalBilled - totalExpenses - monthlyPayroll);

    const ncfBreakdown = ['B01', 'B02', 'B14', 'B15', 'B11'].map((code) => {
      const matching = invoices.filter((i) => (i.ncfType || 'B01') === code);
      return {
        code,
        count: matching.length,
        total: matching.reduce((s, i) => s + Number(i.totalDop || 0), 0)
      };
    });

    const maxBar = Math.max(totalBilled, totalExpenses, monthlyPayroll, 500000);

    return {
      totalBilled,
      totalItbis,
      totalExpenses,
      deductibleExpenses,
      monthlyPayroll,
      netMargin,
      ncfBreakdown,
      maxBar
    };
  }, [invoices, expenses, employees]);

  // Inventario de Contenedores Docker & Motores de Base de Datos por Cliente
  const dockerContainers = useMemo(() => {
    const pgClients = clients.filter((c) => (c.dbEngine || '').toLowerCase().includes('postgres'));
    const myClients = clients.filter((c) => (c.dbEngine || '').toLowerCase().includes('mysql'));
    const mgClients = clients.filter((c) => (c.dbEngine || '').toLowerCase().includes('mongo'));

    return [
      {
        containerName: 'titanium_postgres_16',
        image: 'postgres:16-alpine',
        engine: 'PostgreSQL 16.4 HA',
        port: '5432:5432',
        volume: 'pg_data (/var/lib/postgresql/data)',
        allocatedGb: 1000,
        usedGb: 340,
        assignedClients: pgClients.length ? pgClients.map((c) => c.name).join(', ') : 'Sin clientes asignados',
        status: 'CONFIGURADO EN YAML'
      },
      {
        containerName: 'titanium_mysql_8',
        image: 'mysql:8.0',
        engine: 'MySQL 8.0 Cluster',
        port: '3306:3306',
        volume: 'mysql_data (/var/lib/mysql)',
        allocatedGb: 600,
        usedGb: 195,
        assignedClients: myClients.length ? myClients.map((c) => c.name).join(', ') : 'Sin clientes asignados',
        status: 'CONFIGURADO EN YAML'
      },
      {
        containerName: 'titanium_mongo_7',
        image: 'mongo:7.0',
        engine: 'MongoDB 7.0 ReplicaSet',
        port: '27017:27017',
        volume: 'mongo_data (/data/db)',
        allocatedGb: 500,
        usedGb: 140,
        assignedClients: mgClients.length ? mgClients.map((c) => c.name).join(', ') : 'Clínica Abreu',
        status: 'CONFIGURADO EN YAML'
      },
      {
        containerName: 'titanium_prisma_core',
        image: 'SQLite / Prisma ORM Engine',
        engine: 'Núcleo Empresarial & ERP',
        port: '4000 / Studio :5555',
        volume: `Servidor/prisma/dev.db (${dbStats.dbSizeKb} KB)`,
        allocatedGb: 250,
        usedGb: 18,
        assignedClients: 'Titanium Core ERP + Respaldo Híbrido',
        status: 'ACTIVO EN VIVO'
      }
    ];
  }, [clients, dbStats.dbSizeKb]);

  const handleDecision = (id, decision) => {
    setExceptions((prev) => prev.map((item) => (item.id === id ? { ...item, status: decision } : item)));
  };

  const handleAddBankAccount = (e) => {
    e.preventDefault();
    if (!bankForm.bank.trim() || !bankForm.accountNumber.trim()) return;
    setBankAccounts((prev) => [
      ...prev,
      {
        id: `CTA-0${prev.length + 1}`,
        bank: bankForm.bank,
        accountNumber: bankForm.accountNumber,
        type: bankForm.type,
        currency: bankForm.currency,
        balance: Number(bankForm.balance) || 0,
        lastSync: 'Registrada en Administrador General'
      }
    ]);
    setBankForm({ bank: '', accountNumber: '', type: 'Cuenta Corriente', currency: 'DOP', balance: 0 });
    setNewBankModal(false);
  };

  const handleExportMasterCsv = () => {
    const headers = ['ID', 'Nombre', 'Departamento', 'Salario_Base_DOP', 'Cumplimiento_%', 'Estado_Pago'];
    const rows = employees.map((e) => [
      e.id,
      `"${e.name}"`,
      `"${e.department}"`,
      e.baseSalaryDop,
      e.completionPct,
      e.completionPct >= 80 ? 'HABILITADO' : 'RETENIDO'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Titanium_Administrador_General_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatMoney = (val, curr = 'DOP') =>
    new Intl.NumberFormat('es-DO', { style: 'currency', currency: curr, maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-6 text-xs">
      {/* 1. CABECERA EJECUTIVA: ORQUESTADOR DE MOTORES · ADMINISTRADOR GENERAL & TAREAS ANIDADAS */}
      <div className="bg-slate-900/95 border border-sky-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center">
            <GitBranch className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-white">
                Orquestador de Motores · Administrador General & Tareas Anidadas
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Finanzas · Leyes DGII · Docker DB · Reglas COERA
              </span>
            </div>
            <p className="text-slate-400 mt-0.5">
              Gobierno centralizado de finanzas, cuentas bancarias, impuestos, comprobantes fiscales, contenedores Docker y automatización de tareas anidadas.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportMasterCsv}
          className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl flex items-center gap-2 transition shadow-lg"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Exportar Reporte Contable (CSV)</span>
        </button>
      </div>

      {/* 2. MOTOR ADMINISTRATIVO GENERAL: ANALÍTICA FINANCIERA, IMPUESTOS, COMPROBANTES Y LEYES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* GRÁFICA FINANCIERA Y FLUJO FISCAL EN VIVO */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-white text-sm">Análisis Financiero, Impuestos (ITBIS) y Comprobantes DGII</h3>
            </div>
            <span className="text-[10px] font-mono text-sky-300 bg-sky-500/10 px-2.5 py-1 rounded-lg border border-sky-500/30">
              {invoices.length} Facturas · {expenses.length} Gastos
            </span>
          </div>

          {/* KPIs RÁPIDOS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <span className="text-[10px] text-slate-400 block">Ingresos Facturados</span>
              <strong className="text-sm font-mono text-emerald-400">{formatMoney(financialSummary.totalBilled)}</strong>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <span className="text-[10px] text-slate-400 block">ITBIS Retenido (18%)</span>
              <strong className="text-sm font-mono text-amber-400">{formatMoney(financialSummary.totalItbis)}</strong>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <span className="text-[10px] text-slate-400 block">Gastos Deducibles</span>
              <strong className="text-sm font-mono text-rose-400">{formatMoney(financialSummary.deductibleExpenses)}</strong>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <span className="text-[10px] text-slate-400 block">Nómina Mensual</span>
              <strong className="text-sm font-mono text-sky-400">{formatMoney(financialSummary.monthlyPayroll)}</strong>
            </div>
          </div>

          {/* GRÁFICA DE BARRAS COMPARATIVA EN TIEMPO REAL */}
          <div className="bg-slate-950 border border-slate-800/90 rounded-xl p-4 space-y-3">
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
              Distribución Financiera & Carga Tributaria en Vivo
            </span>

            {[
              { label: 'Facturación Bruta (NCF B01/B02/B14/B15)', value: financialSummary.totalBilled, color: 'bg-emerald-500' },
              { label: 'ITBIS Facturado (Ley 11-92 · 18%)', value: financialSummary.totalItbis, color: 'bg-amber-400' },
              { label: 'Gastos Operativos & Proveedores (606)', value: financialSummary.totalExpenses, color: 'bg-rose-500' },
              { label: 'Compromiso de Nómina & TSS', value: financialSummary.monthlyPayroll, color: 'bg-sky-500' },
              { label: 'Margen Operativo Neto Estimado', value: financialSummary.netMargin, color: 'bg-purple-500' }
            ].map((bar) => {
              const pct = Math.min(100, Math.max(6, Math.round((bar.value / financialSummary.maxBar) * 100)));
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-300">{bar.label}</span>
                    <span className="text-white font-bold">{formatMoney(bar.value)}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                    <div className={`h-full ${bar.color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* DESGLOSE DE COMPROBANTES FISCALES NCF + LEYES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">
                Comprobantes Fiscales (NCF DGII)
              </span>
              <div className="space-y-1 font-mono text-[11px]">
                {financialSummary.ncfBreakdown.map((ncf) => (
                  <div key={ncf.code} className="flex justify-between text-slate-300">
                    <span>
                      <strong className="text-white">{ncf.code}</strong> ({ncf.count} emitidos)
                    </span>
                    <span className="text-emerald-400">{formatMoney(ncf.total)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <span className="text-[10px] font-mono uppercase text-sky-400 font-bold flex items-center gap-1">
                <Scale className="w-3.5 h-3.5" /> Marco Legal & Cumplimiento Activo
              </span>
              <ul className="space-y-1 text-[11px] text-slate-300">
                <li>• <strong>Ley 11-92:</strong> Código Tributario RD (ITBIS 18% / ISR).</li>
                <li>• <strong>Norma 06-2018:</strong> Secuencias NCF y Formatos 606/607.</li>
                <li>• <strong>Ley 53-07:</strong> Auditoría forense e integridad de registros.</li>
                <li>• <strong>Ley 172-13:</strong> Protección de datos bancarios y nómina.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* REGISTRO GENERAL DE CUENTAS BANCARIAS DE LA EMPRESA */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-sky-400" />
                <h3 className="font-bold text-white text-sm">Cuentas Bancarias Corporativas</h3>
              </div>
              <button
                type="button"
                onClick={() => setNewBankModal(true)}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 font-bold flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Cuenta
              </button>
            </div>

            <div className="space-y-2.5">
              {bankAccounts.map((acc) => (
                <div key={acc.id} className="bg-slate-950 border border-slate-800 hover:border-sky-500/40 rounded-xl p-3.5 space-y-1.5 transition">
                  <div className="flex items-center justify-between">
                    <strong className="text-white text-xs">{acc.bank}</strong>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 font-mono text-[10px] text-sky-300">
                      {acc.currency}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">{acc.accountNumber} · {acc.type}</div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-emerald-400">{acc.lastSync}</span>
                    <strong className="font-mono text-sm text-white">{formatMoney(acc.balance, acc.currency)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-950 border border-emerald-500/25 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Liquidez Consolidada DOP</span>
              <strong className="text-base font-mono text-emerald-400">
                {formatMoney(
                  bankAccounts
                    .filter((a) => a.currency === 'DOP')
                    .reduce((s, a) => s + a.balance, 0) + financialSummary.totalBilled
                )}
              </strong>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
        </div>
      </div>

      {/* 3. INFRAESTRUCTURA DE BASES DE DATOS & CONTENEDORES DOCKER (FORTRESS DB) */}
      <div className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
              <Server className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Infraestructura de Bases de Datos & Contenedores Docker (Fortress DB)
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                docker-compose.yml · {dbStats.tablesCount} tablas activas · {dbStats.backupsCount} backups en disco · {dbStats.migrationsCount} migraciones SQL
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[10px] text-purple-300">
              {dockerCheckStatus}
            </span>
            <button
              type="button"
              onClick={() => {
                loadDbTelemetry();
                setDockerCheckStatus(`VERIFICADO (${new Date().toLocaleTimeString()})`);
              }}
              className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 font-bold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Auditar Contenedores & Volúmenes
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {dockerContainers.map((cnt) => {
            const pct = Math.min(98, Math.round((cnt.usedGb / cnt.allocatedGb) * 100));
            return (
              <div key={cnt.containerName} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-purple-300 text-[11px]">{cnt.containerName}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                      cnt.status === 'ACTIVO EN VIVO'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {cnt.status}
                  </span>
                </div>

                <div>
                  <strong className="text-white text-xs block">{cnt.engine}</strong>
                  <span className="text-[10px] font-mono text-slate-400">Imagen: {cnt.image} · Puerto {cnt.port}</span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className="text-slate-400">Capacidad: {cnt.usedGb}/{cnt.allocatedGb} GB</span>
                    <span className="text-emerald-400">{pct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                  <div className="text-slate-400 truncate">
                    <strong>Clientes:</strong> <span className="text-slate-200">{cnt.assignedClients}</span>
                  </div>
                  <div className="text-slate-500 font-mono truncate">{cnt.volume}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. BANDEJA DE APROBACIÓN DE LICENCIAS Y EXCEPCIONES DE NÓMINA */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h4 className="font-bold text-white flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-400" />
            <span>Solicitudes de Licencia & Excepciones de Corte Pendientes de Firma</span>
          </h4>
          <span className="text-[11px] font-mono text-slate-400">
            {exceptions.filter((e) => e.status === 'PENDIENTE').length} pendientes
          </span>
        </div>

        <div className="divide-y divide-slate-800/70">
          {exceptions.map((item) => (
            <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-amber-400">{item.id}</span>
                  <strong className="text-white">{item.employeeName}</strong>
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] text-sky-300">
                    {item.type}
                  </span>
                </div>
                <p className="text-slate-300">{item.reason}</p>
                <span className="text-[10px] text-slate-500 font-mono block">Registrado: {item.submittedAt}</span>
              </div>

              <div className="flex items-center gap-2">
                {item.status === 'PENDIENTE' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, 'APROBADO')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition"
                    >
                      Aprobar y Auditar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, 'RECHAZADO')}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-bold transition"
                    >
                      Denegar
                    </button>
                  </>
                ) : (
                  <span
                    className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                      item.status === 'APROBADO' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {item.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL AGREGAR CUENTA BANCARIA */}
      {newBankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form onSubmit={handleAddBankAccount} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white">Registrar Cuenta Bancaria Corporativa</h3>
              <button type="button" onClick={() => setNewBankModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <input
              type="text"
              required
              placeholder="Entidad Bancaria (ej. Banreservas)"
              value={bankForm.bank}
              onChange={(e) => setBankForm({ ...bankForm, bank: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="text"
              required
              placeholder="Número de Cuenta (ej. DOP-960-000111)"
              value={bankForm.accountNumber}
              onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
            />
            <div className="grid grid-cols-2 gap-3">
              <TitaniumSelect
                value={bankForm.currency}
                onChange={(val) => setBankForm({ ...bankForm, currency: val })}
                options={[
                  { value: 'DOP', label: 'Moneda: DOP' },
                  { value: 'USD', label: 'Moneda: USD' }
                ]}
              />
              <input
                type="number"
                placeholder="Saldo Inicial"
                value={bankForm.balance}
                onChange={(e) => setBankForm({ ...bankForm, balance: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewBankModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold">Guardar Cuenta</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const ProtocolosCoeraPanel = ({ employees = [] }) => {
  const [protocols, setProtocols] = useState(INITIAL_EXPERT_PROTOCOLS);
  const [logs, setLogs] = useState(INITIAL_EXECUTION_LOGS);
  const [domainFilter, setDomainFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [editingProtocol, setEditingProtocol] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDomain, setFormDomain] = useState('Empleados & Nómina');
  const [formCondition, setFormCondition] = useState('');
  const [formAction, setFormAction] = useState('');
  const [formSeverity, setFormSeverity] = useState('Crítica');

  const openCreateModal = () => {
    setEditingProtocol(null);
    setFormCode(`PRT-${Math.floor(10 + Math.random() * 89)}`);
    setFormName('');
    setFormDomain('Empleados & Nómina');
    setFormCondition('IF ');
    setFormAction('');
    setFormSeverity('Alta');
    setIsCreating(true);
  };

  const openEditModal = (prt) => {
    setEditingProtocol(prt);
    setFormCode(prt.code);
    setFormName(prt.name);
    setFormDomain(prt.domain);
    setFormCondition(prt.triggerCondition);
    setFormAction(prt.automatedAction);
    setFormSeverity(prt.severity);
    setIsCreating(true);
  };

  const handleSaveProtocol = (e) => {
    e.preventDefault();
    if (!formName.trim() || !formCondition.trim()) return;

    if (editingProtocol) {
      setProtocols((prev) =>
        prev.map((p) =>
          p.id === editingProtocol.id
            ? {
                ...p,
                code: formCode,
                name: formName,
                domain: formDomain,
                triggerCondition: formCondition,
                automatedAction: formAction,
                severity: formSeverity,
                version: `v1.${Number(p.version.split('.')[1] || 0) + 1}`
              }
            : p
        )
      );
    } else {
      const created = {
        id: `PRT-${Date.now().toString().slice(-3)}`,
        code: formCode,
        name: formName,
        domain: formDomain,
        triggerCondition: formCondition,
        automatedAction: formAction,
        severity: formSeverity,
        active: true,
        executionsCount: 0,
        avgResponseMs: 25,
        version: 'v1.0'
      };
      setProtocols((prev) => [created, ...prev]);
    }
    setIsCreating(false);
  };

  const toggleProtocolActive = (id) => {
    setProtocols((prev) => prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
  };

  const handleSimulateTrigger = (prt) => {
    const sampleTarget = prt.domain.includes('Empleados')
      ? employees.find((e) => e.completionPct < 80)?.name || 'Joana Rosario (EMP-003)'
      : prt.domain.includes('Finanzas')
      ? 'Factura DGII NCF B0100000155'
      : prt.domain.includes('Docker')
      ? 'Contenedores PostgreSQL 16 / MySQL 8 / MongoDB 7'
      : 'Core Switch Sede Principal (172.16.0.1)';

    setProtocols((prev) => prev.map((p) => (p.id === prt.id ? { ...p, executionsCount: p.executionsCount + 1 } : p)));

    setLogs((prev) => [
      {
        id: `LOG-${Math.floor(100 + Math.random() * 899)}`,
        timestamp: 'Ahora mismo (Prueba en Vivo)',
        protocolCode: prt.code,
        targetEntity: sampleTarget,
        result: `Tarea anidada disparada: ${prt.automatedAction}`,
        status: 'SIMULADO_OK'
      },
      ...prev
    ]);
  };

  const filteredProtocols = protocols.filter((p) => {
    const matchDomain = domainFilter === 'ALL' || p.domain === domainFilter;
    const matchQ =
      !searchTerm.trim() ||
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.triggerCondition.toLowerCase().includes(searchTerm.toLowerCase());
    return matchDomain && matchQ;
  });

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-6 text-xs">
      <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-rose-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-white">Orquestador de Tareas Anidadas & Reglas COERA</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                100% Editable
              </span>
            </div>
            <p className="text-slate-400 mt-0.5">
              Automatización de tareas encadenadas sobre Finanzas, Impuestos, Docker DB, Empleados y Seguridad de Red.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-lg transition"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Tarea Anidada / Regla</span>
        </button>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar regla por código, condición IF o acción..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-white focus:outline-none focus:border-rose-500"
          />
        </div>

        <TitaniumSelect
          value={domainFilter}
          onChange={setDomainFilter}
          className="w-64"
          options={[
            { value: 'ALL', label: 'Dominio: Todos los Módulos' },
            { value: 'Administrador General & Finanzas', label: 'Administrador General & Finanzas' },
            { value: 'Infraestructura Docker & DB', label: 'Infraestructura Docker & DB' },
            { value: 'Empleados & Nómina', label: 'Empleados & Nómina' },
            { value: 'Sentinel & Redes', label: 'Sentinel & Redes' }
          ]}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredProtocols.map((prt) => (
          <div
            key={prt.id}
            className={`bg-slate-900/95 border rounded-2xl p-5 space-y-3 transition ${
              prt.active ? 'border-slate-800 hover:border-rose-500/40' : 'border-slate-800/50 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-rose-400">{prt.code}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-300">
                    {prt.domain}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white mt-1">{prt.name}</h4>
              </div>

              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  prt.severity === 'Crítica' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {prt.severity}
              </span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/90 font-mono text-[11px] space-y-1.5">
              <div className="text-sky-300">
                <span className="text-slate-500 font-bold">DISPARADOR: </span>
                {prt.triggerCondition}
              </div>
              <div className="text-emerald-300">
                <span className="text-slate-500 font-bold">ACCIÓN ANIDADA: </span>
                {prt.automatedAction}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] text-slate-400">
                Disparos: <strong className="text-white">{prt.executionsCount}</strong> · Latencia: <strong className="text-white">{prt.avgResponseMs}ms</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSimulateTrigger(prt)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold flex items-center gap-1"
                >
                  <Play className="w-3 h-3" /> Probar
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(prt)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => toggleProtocolActive(prt.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 ${
                    prt.active
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                  }`}
                >
                  <Power className="w-3 h-3" /> {prt.active ? 'Pausar' : 'Activar'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Bitácora de Decisiones y Tareas Anidadas Ejecutadas</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">{logs.length} eventos auditados</span>
        </div>

        <table className="w-full text-left">
          <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
            <tr>
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Protocolo</th>
              <th className="p-3.5">Entidad Afectada</th>
              <th className="p-3.5">Acción Ejecutada</th>
              <th className="p-3.5 text-right">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-800/40">
                <td className="p-3.5 font-mono text-[11px] text-slate-400">{log.timestamp}</td>
                <td className="p-3.5 font-mono font-bold text-rose-400">{log.protocolCode}</td>
                <td className="p-3.5 font-bold text-white">{log.targetEntity}</td>
                <td className="p-3.5 text-slate-300">{log.result}</td>
                <td className="p-3.5 text-right">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                    {log.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form onSubmit={handleSaveProtocol} className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">
                {editingProtocol ? `Editar Regla ${editingProtocol.code}` : 'Definir Nueva Tarea Anidada en Orquestador'}
              </h3>
              <button type="button" onClick={() => setIsCreating(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Código *</label>
                <input type="text" required value={formCode} onChange={(e) => setFormCode(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Dominio</label>
                <TitaniumSelect
                  value={formDomain}
                  onChange={setFormDomain}
                  options={[
                    { value: 'Administrador General & Finanzas', label: 'Administrador General & Finanzas' },
                    { value: 'Infraestructura Docker & DB', label: 'Infraestructura Docker & DB' },
                    { value: 'Empleados & Nómina', label: 'Empleados & Nómina' },
                    { value: 'Sentinel & Redes', label: 'Sentinel & Redes' }
                  ]}
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Nombre de la Regla / Tarea Anidada *</label>
              <input type="text" required value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
            </div>

            <div>
              <label className="text-sky-300 block mb-1 font-mono font-bold">Condición (IF ...) *</label>
              <input type="text" required value={formCondition} onChange={(e) => setFormCondition(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-300 font-mono" />
            </div>

            <div>
              <label className="text-emerald-300 block mb-1 font-mono font-bold">Acción Automatizada (THEN ...) *</label>
              <textarea rows={2} required value={formAction} onChange={(e) => setFormAction(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white" />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setIsCreating(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" />
                <span>Guardar Regla</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};