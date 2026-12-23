// src/components/modules/GestorMotoresCore.jsx
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Sparkles, Search, Landmark, CheckCircle2, Cpu,
  ArrowUpRight, Scale, Lock, BarChart3, Server,
  Plus, X, RefreshCw, GitBranch
} from 'lucide-react';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';

const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

const CANDLE_SERIES = {
  XAU: {
    label: 'Oro Institucional (XAU / Reserva Refugio)',
    currentPrice: 'US$ 2,684.50 / oz',
    changePct: '+4.8%',
    recommendation: 'Acumulación gradual del 15% de excedentes de liquidez para blindar reservas frente a inflación.',
    candles: [
      { period: 'Sem 1', open: 2540, close: 2575, high: 2590, low: 2530 },
      { period: 'Sem 2', open: 2575, close: 2560, high: 2588, low: 2545 },
      { period: 'Sem 3', open: 2560, close: 2610, high: 2625, low: 2555 },
      { period: 'Sem 4', open: 2610, close: 2645, high: 2660, low: 2602 },
      { period: 'Sem 5', open: 2645, close: 2630, high: 2655, low: 2618 },
      { period: 'Sem 6', open: 2630, close: 2684, high: 2695, low: 2625 }
    ]
  },
  CORP: {
    label: 'Cartera Tecnológica & Infraestructura B2B',
    currentPrice: 'ROI 24.6% Anual',
    changePct: '+6.2%',
    recommendation: 'Reinversión prioritaria en nodos de monitoreo Sentinel y licencias bajo custodia encriptada (+65% margen).',
    candles: [
      { period: 'Sem 1', open: 180, close: 192, high: 198, low: 176 },
      { period: 'Sem 2', open: 192, close: 205, high: 210, low: 189 },
      { period: 'Sem 3', open: 205, close: 198, high: 209, low: 194 },
      { period: 'Sem 4', open: 198, close: 218, high: 224, low: 196 },
      { period: 'Sem 5', open: 218, close: 231, high: 236, low: 215 },
      { period: 'Sem 6', open: 231, close: 246, high: 252, low: 228 }
    ]
  },
  BONDS: {
    label: 'Bonos Soberanos & Letras Banco Central (RD$)',
    currentPrice: 'Tasa 10.25% Fija',
    changePct: '+1.4%',
    recommendation: 'Instrumento óptimo para estacionar provisiones de Regalía Pascual y reservas fiscales trimestrales.',
    candles: [
      { period: 'Sem 1', open: 100.2, close: 100.6, high: 100.8, low: 100.1 },
      { period: 'Sem 2', open: 100.6, close: 100.9, high: 101.1, low: 100.5 },
      { period: 'Sem 3', open: 100.9, close: 101.2, high: 101.4, low: 100.8 },
      { period: 'Sem 4', open: 101.2, close: 101.0, high: 101.3, low: 100.9 },
      { period: 'Sem 5', open: 101.0, close: 101.6, high: 101.8, low: 101.0 },
      { period: 'Sem 6', open: 101.6, close: 102.1, high: 102.3, low: 101.5 }
    ]
  }
};

const DUAL_LEDGER_RECORDS = [
  { id: 'FAC-TESEO-8821', client: 'Sin clientes asignados', rnc: '1-01-00012-4', ncf: 'B0100000152', gross: 418900, deductibleSaved: 63800, drivePath: '/Drive/Contabilidad_DGII/B01/Comprobante_8821.pdf' },
  { id: 'FAC-TESEO-8822', client: 'Sin clientes asignados', rnc: '1-01-74829-1', ncf: 'B0100000153', gross: 360195, deductibleSaved: 54900, drivePath: '/Drive/Contabilidad_DGII/B01/Comprobante_8822.pdf' },
  { id: 'FAC-TESEO-8823', client: 'Constructora Cibao S.R.L.', rnc: '1-30-88412-9', ncf: 'B0100000154', gross: 340000, deductibleSaved: 51850, drivePath: '/Drive/Contabilidad_DGII/B01/Comprobante_8823.pdf' }
];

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

export const GestorMotoresCore = ({ taxConfig, onUpdateTaxConfig }) => {
  const { clients = [], employees = [], invoices = [], expenses = [] } = useEwbStore();

  // 'teseo' | 'admin_general' | 'docker_db'
  const [activeEngine, setActiveEngine] = useState('teseo');
  const [selectedAsset, setSelectedAsset] = useState('XAU');
  const [teseoSearch, setTeseoSearch] = useState('');

  // Cuentas Bancarias Corporativas
  const [bankAccounts, setBankAccounts] = useState(INITIAL_BANK_ACCOUNTS);
  const [newBankModal, setNewBankModal] = useState(false);
  const [bankForm, setBankForm] = useState({ bank: '', accountNumber: '', type: 'Cuenta Corriente', currency: 'DOP', balance: 0 });

  // Telemetría Real de Fortress DB & Docker
  const [dbStats, setDbStats] = useState({ backupsCount: 0, migrationsCount: 0, tablesCount: 9, dbSizeKb: '148.0' });
  const [dockerAuditTime, setDockerAuditTime] = useState('Sincronizado con Fortress DB');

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

  // Parámetros fiscales (Teseo)
  const [isrRate, setIsrRate] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('titanium_tax_config_v1') || 'null');
      return saved?.isrRate ?? taxConfig?.isrRate ?? 10;
    } catch {
      return taxConfig?.isrRate ?? 10;
    }
  });
  const [tssRate, setTssRate] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('titanium_tax_config_v1') || 'null');
      return saved?.tssRate ?? taxConfig?.tssRate ?? 5.91;
    } catch {
      return taxConfig?.tssRate ?? 5.91;
    }
  });
  const [bonusPct, setBonusPct] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('titanium_tax_config_v1') || 'null');
      return saved?.bonusPct ?? taxConfig?.bonusPct ?? 12;
    } catch {
      return taxConfig?.bonusPct ?? 12;
    }
  });
  const [fiscalSaved, setFiscalSaved] = useState(false);

  const assetData = CANDLE_SERIES[selectedAsset];

  const candleBounds = useMemo(() => {
    const highs = assetData.candles.map((c) => c.high);
    const lows = assetData.candles.map((c) => c.low);
    return { max: Math.max(...highs), min: Math.min(...lows) };
  }, [assetData]);

  const mergedLedgerRecords = useMemo(() => {
    const baseClients = new Set(DUAL_LEDGER_RECORDS.map((r) => r.client.toLowerCase()));
    const dynamicRecords = clients
      .filter((c) => c.status === 'ACTIVO' && !baseClients.has(c.name.toLowerCase()))
      .map((c, idx) => {
        const gross = Number(c.monthlyFee) || 150000;
        const deductibleSaved = Math.round(gross * 0.152);
        const seq = 8824 + idx;
        return {
          id: `FAC-TESEO-${seq}`,
          client: c.name,
          rnc: c.rnc || '1-31-00000-0',
          ncf: `B0100000${155 + idx}`,
          gross,
          deductibleSaved,
          drivePath: `/Drive/Contabilidad_DGII/B01/Comprobante_${seq}.pdf`
        };
      });

    return [...DUAL_LEDGER_RECORDS, ...dynamicRecords];
  }, [clients]);

  const totalTaxSaved = useMemo(
    () => mergedLedgerRecords.reduce((acc, r) => acc + r.deductibleSaved, 0),
    [mergedLedgerRecords]
  );

  const filteredLedger = useMemo(() => {
    const q = teseoSearch.toLowerCase().trim();
    if (!q) return mergedLedgerRecords;
    return mergedLedgerRecords.filter(
      (r) =>
        r.client.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.ncf.toLowerCase().includes(q) ||
        r.rnc.includes(q)
    );
  }, [mergedLedgerRecords, teseoSearch]);

  // Cálculos del Administrador General (Finanzas, Leyes, Comprobantes, Gastos)
  const adminFinancials = useMemo(() => {
    const totalBilled = invoices.reduce((acc, inv) => acc + Number(inv.totalDop || 0), 0);
    const totalItbis = invoices.reduce((acc, inv) => acc + Number(inv.itbisDop || 0), 0);
    const totalExpenses = expenses.reduce((acc, exp) => acc + Number(exp.amountDop || 0), 0);
    const deductibleExpenses = expenses
      .filter((e) => e.deductible !== false)
      .reduce((acc, exp) => acc + Number(exp.amountDop || 0), 0);
    const monthlyPayroll = employees.reduce((acc, emp) => acc + Number(emp.baseSalaryDop || 0), 0);
    const netMargin = Math.max(0, totalBilled - totalExpenses - monthlyPayroll);
    const maxBar = Math.max(totalBilled, totalExpenses, monthlyPayroll, 500000);

    const ncfBreakdown = ['B01', 'B02', 'B14', 'B15', 'B11'].map((code) => {
      const matching = invoices.filter((i) => (i.ncfType || 'B01') === code);
      return {
        code,
        count: matching.length,
        total: matching.reduce((s, i) => s + Number(i.totalDop || 0), 0)
      };
    });

    return { totalBilled, totalItbis, totalExpenses, deductibleExpenses, monthlyPayroll, netMargin, maxBar, ncfBreakdown };
  }, [invoices, expenses, employees]);

  // Inventario Docker & Motores por Cliente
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
        status: 'DOCKER YAML LISTO'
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
        status: 'DOCKER YAML LISTO'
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
        status: 'DOCKER YAML LISTO'
      },
      {
        containerName: 'titanium_prisma_core',
        image: 'SQLite / Prisma ORM Engine',
        engine: 'Núcleo Empresarial & ERP',
        port: '4000 / Studio :5555',
        volume: `Servidor/prisma/dev.db (${dbStats.dbSizeKb} KB)`,
        allocatedGb: 250,
        usedGb: 18,
        assignedClients: 'Titanium Core ERP + Fallback Multi-Motor',
        status: 'ACTIVO EN VIVO'
      }
    ];
  }, [clients, dbStats.dbSizeKb]);

  const handleSaveFiscalMotor = (e) => {
    e.preventDefault();
    const updated = {
      isrRate: Number(isrRate),
      tssRate: Number(tssRate),
      bonusPct: Number(bonusPct)
    };
    try {
      localStorage.setItem('titanium_tax_config_v1', JSON.stringify(updated));
    } catch {}
    onUpdateTaxConfig?.(updated);
    setFiscalSaved(true);
    setTimeout(() => setFiscalSaved(false), 3000);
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

  const formatMoney = (val, curr = 'DOP') =>
    new Intl.NumberFormat('es-DO', { style: 'currency', currency: curr, maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-6 text-xs">
      {/* CABECERA PRINCIPAL */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <GitBranch className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base lg:text-lg font-extrabold text-white">
                Orquestador de Motores · Administrador General & Tareas Anidadas
              </h1>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Gobernanza Central · Activo
              </span>
            </div>
            <p className="text-slate-400 mt-0.5">
              Inteligencia financiera, administración general de leyes, impuestos, bancos, comprobantes, gastos e infraestructura Docker DB.
            </p>
          </div>
        </div>

        {/* Selector de Motores (SIN Masa Madre) */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveEngine('teseo')}
            className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 transition ${
              activeEngine === 'teseo'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Teseo: El Buscador de Estrellas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveEngine('admin_general')}
            className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 transition ${
              activeEngine === 'admin_general'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Motor Administrativo General</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveEngine('docker_db')}
            className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 transition ${
              activeEngine === 'docker_db'
                ? 'bg-purple-500 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Bases de Datos & Docker</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 1. TESEO: FINANZAS, INVERSIONES (VELAS), IMPUESTOS Y DGII         */}
      {/* ================================================================= */}
      {activeEngine === 'teseo' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-amber-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={teseoSearch}
                onChange={(e) => setTeseoSearch(e.target.value)}
                placeholder="Buscador Teseo: consultar NCF, RNC, comprobante fiscal, activo o estrategia..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <span className="text-[11px] font-mono text-slate-400 px-2">
              Motor Legal: <strong className="text-emerald-400">v2026.4-DO (Ley 11-92)</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                    Terminal de Análisis Financiero & Cobertura de Capital
                  </span>
                  <h3 className="text-sm font-extrabold text-white mt-0.5">{assetData.label}</h3>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-sm font-mono font-extrabold text-white block">{assetData.currentPrice}</span>
                    <span className="text-[11px] font-bold text-emerald-400 flex items-center justify-end gap-0.5">
                      <ArrowUpRight className="w-3.5 h-3.5" /> {assetData.changePct}
                    </span>
                  </div>

                  <TitaniumSelect
                    value={selectedAsset}
                    onChange={setSelectedAsset}
                    className="w-48"
                    options={[
                      { value: 'XAU', label: 'Oro Refugio (XAU)' },
                      { value: 'CORP', label: 'Cartera Tech & SaaS' },
                      { value: 'BONDS', label: 'Bonos & Letras RD$' }
                    ]}
                  />
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800/90 rounded-xl p-5">
                <div className="h-44 flex items-end justify-around gap-4 border-b border-slate-800 pb-3 px-4">
                  {assetData.candles.map((c, idx) => {
                    const range = candleBounds.max - candleBounds.min || 1;
                    const isBullish = c.close >= c.open;
                    const bodyTop = Math.max(c.open, c.close);
                    const bodyBottom = Math.min(c.open, c.close);

                    const wickBottomPct = ((c.low - candleBounds.min) / range) * 100;
                    const wickHeightPct = Math.max(((c.high - c.low) / range) * 100, 10);
                    const bodyBottomPct = ((bodyBottom - candleBounds.min) / range) * 100;
                    const bodyHeightPct = Math.max(((bodyTop - bodyBottom) / range) * 100, 12);

                    return (
                      <div key={idx} className="flex-1 h-full flex flex-col items-center justify-end relative group">
                        <div
                          style={{ bottom: `${wickBottomPct}%`, height: `${wickHeightPct}%` }}
                          className={`w-0.5 absolute ${isBullish ? 'bg-emerald-400' : 'bg-rose-400'}`}
                        />
                        <div
                          style={{ bottom: `${bodyBottomPct}%`, height: `${bodyHeightPct}%` }}
                          className={`w-6 rounded-sm absolute transition-all ${
                            isBullish
                              ? 'bg-emerald-500/90 border border-emerald-300'
                              : 'bg-rose-500/90 border border-rose-300'
                          }`}
                          title={`${c.period}: Apertura ${c.open} | Cierre ${c.close}`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-around pt-2 text-[11px] font-mono text-slate-400">
                  {assetData.candles.map((c, i) => (
                    <span key={i}>{c.period}</span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-2.5">
                <Landmark className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-amber-300">Dictamen Estratégico Teseo:</strong>
                  <p className="text-slate-300 mt-0.5">{assetData.recommendation}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-sky-400" /> Parámetros Fiscales & Legales
                  </span>
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                </div>

                <p className="text-[11px] text-slate-400">
                  Las tasas tributarias y reglas de bonificación se gobiernan centralmente desde aquí y se propagan a Nómina y Facturación.
                </p>

                <form onSubmit={handleSaveFiscalMotor} className="space-y-3">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <label className="text-slate-400 block mb-1">Retención ISR Legal (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={isrRate}
                      onChange={(e) => setIsrRate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono font-bold"
                    />
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <label className="text-slate-400 block mb-1">Aporte Seguridad Social TSS (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={tssRate}
                      onChange={(e) => setTssRate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono font-bold"
                    />
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <label className="text-slate-400 block mb-1">Bono Meta ≥ 95% (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={bonusPct}
                      onChange={(e) => setBonusPct(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-emerald-400 font-mono font-bold"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl transition shadow"
                  >
                    Sincronizar Reglas Fiscales
                  </button>

                  {fiscalSaved && (
                    <p className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Parámetros actualizados en todo el ERP.
                    </p>
                  )}
                </form>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-white">Libro de Doble Facturación DGII & Escudo Fiscal</h3>
                <p className="text-[11px] text-slate-400">
                  Emisión simultánea de factura al cliente + comprobante fiscal interno (NCF B01) para deducción legal de gastos operativos.
                </p>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
                Ahorro Fiscal Acumulado: RD$ {totalTaxSaved.toLocaleString()}
              </span>
            </div>

            <table className="w-full text-left">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Código</th>
                  <th className="p-3.5">Cliente / RNC</th>
                  <th className="p-3.5">NCF Fiscal</th>
                  <th className="p-3.5">Monto Facturado</th>
                  <th className="p-3.5">Crédito Deducible</th>
                  <th className="p-3.5 text-right">Respaldo Drive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredLedger.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-mono font-bold text-amber-400">{row.id}</td>
                    <td className="p-3.5">
                      <strong className="text-white block">{row.client}</strong>
                      <span className="text-[11px] text-slate-500 font-mono">RNC: {row.rnc}</span>
                    </td>
                    <td className="p-3.5 font-mono text-emerald-400">{row.ncf}</td>
                    <td className="p-3.5 font-mono font-bold text-white">RD$ {row.gross.toLocaleString()}</td>
                    <td className="p-3.5 font-mono text-sky-300">RD$ {row.deductibleSaved.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono text-[11px] text-slate-400">{row.drivePath}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. MOTOR ADMINISTRATIVO GENERAL (BANCOS, LEYES, IMPUESTOS, GRÁFICA) */}
      {/* ================================================================= */}
      {activeEngine === 'admin_general' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-400" />
                <h3 className="font-bold text-white text-sm">Análisis Financiero, Leyes, Impuestos, Comprobantes y Gastos</h3>
              </div>
              <span className="text-[10px] font-mono text-sky-300 bg-sky-500/10 px-2.5 py-1 rounded-lg border border-sky-500/30">
                {invoices.length} Comprobantes · {expenses.length} Gastos
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 block">Facturación Total</span>
                <strong className="text-sm font-mono text-emerald-400">{formatMoney(adminFinancials.totalBilled)}</strong>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 block">ITBIS (18% DGII)</span>
                <strong className="text-sm font-mono text-amber-400">{formatMoney(adminFinancials.totalItbis)}</strong>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 block">Gastos Registrados</span>
                <strong className="text-sm font-mono text-rose-400">{formatMoney(adminFinancials.totalExpenses)}</strong>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 block">Nómina Mensual</span>
                <strong className="text-sm font-mono text-sky-400">{formatMoney(adminFinancials.monthlyPayroll)}</strong>
              </div>
            </div>

            {/* Gráfica Comparativa en Vivo */}
            <div className="bg-slate-950 border border-slate-800/90 rounded-xl p-4 space-y-3">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                Gráfica Ejecutiva: Ingresos, Impuestos, Gastos y Margen Neto
              </span>

              {[
                { label: 'Ingresos Brutos Facturados', value: adminFinancials.totalBilled, color: 'bg-emerald-500' },
                { label: 'Impuestos ITBIS Retenidos (Ley 11-92)', value: adminFinancials.totalItbis, color: 'bg-amber-400' },
                { label: 'Gastos Operativos & Deducibles (606)', value: adminFinancials.totalExpenses, color: 'bg-rose-500' },
                { label: 'Compromiso Salarial & TSS', value: adminFinancials.monthlyPayroll, color: 'bg-sky-500' },
                { label: 'Utilidad Operativa Neta Estimada', value: adminFinancials.netMargin, color: 'bg-purple-500' }
              ].map((bar) => {
                const pct = Math.min(100, Math.max(6, Math.round((bar.value / adminFinancials.maxBar) * 100)));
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

            {/* Desglose NCF y Leyes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">
                  Comprobantes Fiscales (NCF DGII)
                </span>
                <div className="space-y-1 font-mono text-[11px]">
                  {adminFinancials.ncfBreakdown.map((ncf) => (
                    <div key={ncf.code} className="flex justify-between text-slate-300">
                      <span><strong className="text-white">{ncf.code}</strong> ({ncf.count} docs)</span>
                      <span className="text-emerald-400">{formatMoney(ncf.total)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <span className="text-[10px] font-mono uppercase text-sky-400 font-bold flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5" /> Leyes & Normativas Auditadas
                </span>
                <ul className="space-y-1 text-[11px] text-slate-300">
                  <li>• <strong>Ley 11-92:</strong> Código Tributario RD (ITBIS 18% / ISR).</li>
                  <li>• <strong>Norma 06-2018:</strong> Emisión NCF y Reportes 606/607.</li>
                  <li>• <strong>Ley 53-07:</strong> Integridad y trazabilidad forense.</li>
                  <li>• <strong>Ley 172-13:</strong> Protección de datos bancarios y RRHH.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Registro General de Cuentas Bancarias */}
          <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-sky-400" />
                  <h3 className="font-bold text-white text-sm">Registro General de Cuentas Bancarias</h3>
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
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Disponibilidad Consolidada DOP</span>
                <strong className="text-base font-mono text-emerald-400">
                  {formatMoney(
                    bankAccounts.filter((a) => a.currency === 'DOP').reduce((s, a) => s + a.balance, 0) +
                      adminFinancials.totalBilled
                  )}
                </strong>
              </div>
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. INFRAESTRUCTURA DE BASES DE DATOS & CONTENEDORES DOCKER        */}
      {/* ================================================================= */}
      {activeEngine === 'docker_db' && (
        <div className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                <Server className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Orquestador de Bases de Datos & Contenedores Docker (Fortress DB)
                </h2>
                <p className="text-[11px] text-slate-400 font-mono">
                  docker-compose.yml · {dbStats.tablesCount} tablas activas · {dbStats.backupsCount} backups en disco · {dbStats.migrationsCount} migraciones SQL
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[10px] text-purple-300">
                {dockerAuditTime}
              </span>
              <button
                type="button"
                onClick={() => {
                  loadDbTelemetry();
                  setDockerAuditTime(`Auditado: ${new Date().toLocaleTimeString()}`);
                }}
                className="px-3.5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sincronizar Contenedores
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {dockerContainers.map((cnt) => {
              const pct = Math.min(98, Math.round((cnt.usedGb / cnt.allocatedGb) * 100));
              return (
                <div key={cnt.containerName} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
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
                      <span className="text-slate-400">Almacenamiento: {cnt.usedGb}/{cnt.allocatedGb} GB</span>
                      <span className="text-emerald-400">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 text-[10px] space-y-1">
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
      )}

      {/* MODAL NUEVA CUENTA BANCARIA */}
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

export default GestorMotoresCore;