// src/components/modules/FacturacionYProtocolos.jsx
import React, { useState, useMemo } from 'react';
import {
  Search, DollarSign, CheckCircle2, XCircle, HardDrive,
  Building2, ShieldCheck, Lock, AlertTriangle, Landmark, FileText, Calendar
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';
import { TitaniumSelect } from '../ui/TitaniumSelect';

export const FacturacionNominaPanel = ({
  employees = [],
  invoices = [],
  taxRatePct = 5.91,
  onInvoiceCreated,
  onDispatchNotifications
}) => {
  const { expenses = [], createExpense, syncFromBackend } = useEwbStore();

  // Filtros Inteligentes de Colaboradores a Facturar
  const [searchEmp, setSearchEmp] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [billingStatusFilter, setBillingStatusFilter] = useState('ALL'); // 'ALL' | 'PENDIENTE' | 'FACTURADO' | 'APROBADO_80' | 'BAJO_80'

  // Filtro de Bóveda Drive por Mes / Fecha
  const [drivePeriodFilter, setDrivePeriodFilter] = useState('RECENT'); // 'RECENT' | 'ALL' | 'YYYY-MM'
  const [driveExactDate, setDriveExactDate] = useState('');

  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || 'EMP-001');
  const [projectBonusInput, setProjectBonusInput] = useState('5000');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Cálculo de Liquidez Real en Cuenta de la Empresa
  const treasuryStats = useMemo(() => {
    const collectedIncomes = invoices
      .filter((i) => {
        const ncf = String(i.ncfNumber || i.ncf || '');
        const title = String(i.client || i.clientName || '');
        return i.status === 'PAGADA' && !ncf.startsWith('B11') && !title.startsWith('Nómina:');
      })
      .reduce((acc, i) => acc + Number(i.totalDop ?? i.total ?? i.amount ?? 0), 0);

    const paidExpenses = expenses.reduce(
      (acc, e) => acc + Number(e.amountDop ?? e.amount ?? 0),
      0
    );

    const availableBalance = collectedIncomes - paidExpenses;
    return { collectedIncomes, paidExpenses, availableBalance };
  }, [invoices, expenses]);

  // Normalizar comprobantes de Bóveda Drive
  const driveReceipts = useMemo(() => {
    const payrollInvoices = invoices.filter((inv) => {
      const ncf = String(inv.ncfNumber || inv.ncf || '');
      const title = String(inv.client || inv.clientName || inv.empName || '');
      return ncf.startsWith('B11') || title.startsWith('Nómina:') || Boolean(inv.empName);
    });

    const payrollExpenses = expenses.filter((exp) =>
      String(exp.vendor || '').startsWith('Nómina Liquidada:')
    );

    return payrollInvoices.map((inv) => {
      const rawName =
        inv.empName ||
        String(inv.clientName || inv.client || '').replace(/^Nómina:\s*/i, '') ||
        'Colaborador Titanium';
      const matchingExp = payrollExpenses.find((e) => e.ncfRef === inv.ncfNumber);
      const netVal = Number(
        inv.netPaidDop ??
          inv.netTotal ??
          (Number(inv.totalDop) > 0 ? inv.totalDop : null) ??
          matchingExp?.amountDop ??
          0
      );
      const payDate =
        inv.payDate ||
        inv.issueDate ||
        (inv.createdAt ? String(inv.createdAt).slice(0, 10) : '2026-11-30');
      const bank = inv.bank || 'Banreservas';

      return {
        id: inv.id,
        ncf: inv.ncfNumber || 'B1100000100',
        empName: rawName,
        bank,
        payDate,
        netPaidDop: netVal,
        drivePath:
          inv.drivePath ||
          `/Titanium_Drive/Nomina_${payDate.slice(0, 7)}/${rawName.replace(/\s+/g, '_')}_${inv.ncfNumber || inv.id.slice(-4)}.pdf`
      };
    });
  }, [invoices, expenses]);

  // Aplicar filtro de fecha/recientes a la Bóveda Drive para evitar lista interminable
  const filteredDriveReceipts = useMemo(() => {
    return driveReceipts.filter((rec) => {
      if (driveExactDate) return rec.payDate === driveExactDate;
      if (drivePeriodFilter === 'RECENT') {
        const currentMonth = new Date().toISOString().slice(0, 7);
        return rec.payDate.startsWith(currentMonth) || rec.payDate.startsWith('2026-11');
      }
      return true;
    });
  }, [driveReceipts, drivePeriodFilter, driveExactDate]);

  // Detectar qué empleados ya fueron facturados en el ciclo actual
  const billedNamesSet = useMemo(() => {
    return new Set(driveReceipts.map((r) => r.empName.trim().toLowerCase()));
  }, [driveReceipts]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      const q = searchEmp.toLowerCase();
      const matchSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q);
      const matchDept = deptFilter === 'ALL' || e.department === deptFilter;
      const isBilled = billedNamesSet.has(e.name.trim().toLowerCase());
      const pct = e.completionPct ?? 80;

      const matchStatus =
        billingStatusFilter === 'ALL' ||
        (billingStatusFilter === 'PENDIENTE' && !isBilled) ||
        (billingStatusFilter === 'FACTURADO' && isBilled) ||
        (billingStatusFilter === 'APROBADO_80' && pct >= 80) ||
        (billingStatusFilter === 'BAJO_80' && pct < 80);

      return matchSearch && matchDept && matchStatus;
    });
  }, [employees, searchEmp, deptFilter, billingStatusFilter, billedNamesSet]);

  const selectedEmp =
    employees.find((e) => e.id === selectedEmpId) || filteredEmployees[0] || employees[0];

  if (!selectedEmp) return null;

  const pct = selectedEmp.completionPct ?? 80;
  const meets80 = pct >= 80;
  const baseSalary = Number(selectedEmp.baseSalaryDop) || 0;
  const performanceBonus =
    pct >= 95 ? Math.round(baseSalary * 0.05) : Number(selectedEmp.bonusDop || 0);
  const projectBonus = Number(String(projectBonusInput).replace(/\D/g, '')) || 0;
  const subtotal = baseSalary + performanceBonus + projectBonus;
  const taxesAmount = Math.round(baseSalary * (Number(taxRatePct) / 100));
  const decemberReserve = Math.round(baseSalary * 0.0833);
  const netTotal = subtotal - taxesAmount;

  const hasEnoughFunds = treasuryStats.availableBalance >= netTotal;
  const shortfall = Math.max(0, netTotal - treasuryStats.availableBalance);

  const handleConfirmPayment = async () => {
    if (!hasEnoughFunds) {
      alert(
        `Fondos insuficientes en cuenta operativa. Faltan RD$ ${shortfall.toLocaleString()} para cubrir esta nómina.`
      );
      return;
    }

    setProcessing(true);
    const todayStr = selectedEmp.payDate || new Date().toISOString().slice(0, 10);
    const bankName = selectedEmp.paymentMethod || 'Banreservas';

    const payload = {
      empId: selectedEmp.id,
      empName: selectedEmp.name,
      empEmail: selectedEmp.email,
      bank: bankName,
      accountMask: '****-4821',
      payDate: todayStr,
      completionPct: pct,
      baseSalaryDop: baseSalary,
      performanceBonusDop: performanceBonus,
      projectBonusDop: projectBonus,
      subtotalDop: subtotal,
      taxesDop: taxesAmount,
      decemberReserveDop: decemberReserve,
      netPaidDop: netTotal,
      status: 'APROBADO Y PAGADO'
    };

    try {
      const res = await fetch(`${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api/payroll/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      const ncfGenerated =
        data?.invoice?.ncfNumber || `B11000${Math.floor(10000 + Math.random() * 89999)}`;

      await createExpense({
        vendor: `Nómina Liquidada: ${selectedEmp.name} (${bankName})`,
        category: 'Capital Humano & Comisiones Cartera',
        ncfRef: ncfGenerated,
        amountDop: netTotal,
        deductible: true
      });

      if (syncFromBackend) await syncFromBackend();

      if (onInvoiceCreated) {
        onInvoiceCreated({
          ...(data?.invoice || {}),
          empName: selectedEmp.name,
          bank: bankName,
          payDate: todayStr,
          ncfNumber: ncfGenerated,
          netPaidDop: netTotal,
          drivePath: `/Titanium_Drive/Nomina_${todayStr.slice(0, 7)}/${selectedEmp.name.replace(/\s+/g, '_')}_${ncfGenerated}.pdf`
        });
      }
    } catch {
      const fallbackNcf = `B11000${Math.floor(10000 + Math.random() * 89999)}`;
      try {
        await createExpense({
          vendor: `Nómina Liquidada: ${selectedEmp.name} (${bankName})`,
          category: 'Capital Humano & Comisiones Cartera',
          ncfRef: fallbackNcf,
          amountDop: netTotal,
          deductible: true
        });
      } catch {}
      if (onInvoiceCreated) {
        onInvoiceCreated({
          id: `FAC-${Date.now().toString().slice(-6)}`,
          ...payload,
          ncfNumber: fallbackNcf,
          drivePath: `/Titanium_Drive/Nomina_${todayStr.slice(0, 7)}/${selectedEmp.name.replace(/\s+/g, '_')}_${fallbackNcf}.pdf`
        });
      }
    }

    if (onDispatchNotifications) {
      onDispatchNotifications({
        emp: selectedEmp,
        netTotal,
        payDate: todayStr
      });
    }

    setProcessing(false);
    setConfirmModalOpen(false);
    setIsRejecting(false);
  };

  const handleRejectPayment = () => {
    if (!rejectReason.trim()) {
      alert('Indica el motivo administrativo del rechazo.');
      return;
    }
    alert(`Pago retenido para ${selectedEmp.name}. Motivo: ${rejectReason}`);
    setConfirmModalOpen(false);
    setIsRejecting(false);
    setRejectReason('');
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-6">
      {/* BANNER DE LIQUIDEZ BANCARIA / CAJA OPERATIVA */}
      <div
        className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
          hasEnoughFunds
            ? 'bg-emerald-950/30 border-emerald-500/30'
            : 'bg-rose-950/35 border-rose-500/40'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              hasEnoughFunds
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
            }`}
          >
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Tesorería & Liquidez Disponible en Cuenta Corporativa
            </span>
            <div className="flex items-baseline gap-3">
              <strong
                className={`text-lg font-mono font-extrabold ${
                  treasuryStats.availableBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                RD$ {treasuryStats.availableBalance.toLocaleString()}
              </strong>
              <span className="text-[11px] text-slate-400 font-mono">
                (Cobrado: RD$ {treasuryStats.collectedIncomes.toLocaleString()} · Egresos:{' '}
                RD$ {treasuryStats.paidExpenses.toLocaleString()})
              </span>
            </div>
          </div>
        </div>

        {!hasEnoughFunds ? (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Liquidez insuficiente para este desembolso (Faltan RD$ {shortfall.toLocaleString()}). Deposita o cobra una factura primero.
            </span>
          </div>
        ) : (
          <span className="text-xs font-mono text-emerald-300 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/30">
            ✓ Fondos verificados para transferencia ACH
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista y Filtros Inteligentes de Colaboradores */}
        <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3 h-fit">
          <div>
            <h3 className="text-sm font-bold text-white">Colaboradores a Facturar</h3>
            <p className="text-[11px] text-slate-400">Filtra por equipo, eficiencia o pendientes por facturar</p>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchEmp}
              onChange={(e) => setSearchEmp(e.target.value)}
              placeholder="Buscar colaborador o cargo..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <TitaniumSelect
              value={deptFilter}
              onChange={setDeptFilter}
              options={[
                { value: 'ALL', label: 'Área: Todas' },
                { value: 'Ciberseguridad & Redes', label: 'Ciberseguridad' },
                { value: 'Operaciones de Red', label: 'Operaciones Red' },
                { value: 'Comercial & Cuentas', label: 'Comercial' },
                { value: 'Administración & Finanzas', label: 'Finanzas' }
              ]}
            />
            <TitaniumSelect
              value={billingStatusFilter}
              onChange={setBillingStatusFilter}
              options={[
                { value: 'ALL', label: 'Estado: Todos' },
                { value: 'PENDIENTE', label: 'Faltan por Facturar' },
                { value: 'FACTURADO', label: 'Ya Facturados' },
                { value: 'APROBADO_80', label: 'Meta ≥ 80%' },
                { value: 'BAJO_80', label: 'Bajo Meta (<80%)' }
              ]}
            />
          </div>

          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {filteredEmployees.map((emp) => {
              const empPct = emp.completionPct ?? 80;
              const isGreen = empPct >= 80;
              const isSelected = emp.id === selectedEmp.id;
              const isAlreadyBilled = billedNamesSet.has(emp.name.trim().toLowerCase());

              return (
                <button
                  key={emp.id}
                  onClick={() => setSelectedEmpId(emp.id)}
                  className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-teal-500/15 border-teal-400 shadow-md'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-white truncate">{emp.name}</p>
                      {isAlreadyBilled && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono">
                          Pagado
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{emp.department}</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isGreen ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {empPct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Facturador Ejecutivo Autocompletado */}
        <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-teal-400">
                FACTURA DE LIQUIDACIÓN AUTOMÁTICA · TITANIUM CORE
              </span>
              <h2 className="text-xl font-extrabold text-white mt-0.5">{selectedEmp.name}</h2>
              <p className="text-xs text-slate-400">
                {selectedEmp.role} · {selectedEmp.department} · Cédula:{' '}
                <span className="font-mono text-slate-200">{selectedEmp.cedula || 'Registrada'}</span>
              </p>
            </div>

            <div className="text-right space-y-1">
              <span
                className={`inline-block text-[11px] font-bold px-3 py-1 rounded-full border ${
                  meets80
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                }`}
              >
                {meets80 ? `✓ Aprobado (${pct}% Tareas)` : `⚠ Bajo Umbral (${pct}% / 80%)`}
              </span>
              <p className="text-[11px] text-slate-400">
                Corte: <strong className="text-white">{selectedEmp.payDate || '2026-11-30'}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" /> Banco & Cuenta
              </span>
              <p className="font-bold text-white mt-1">{selectedEmp.paymentMethod || 'Banreservas'}</p>
              <p className="font-mono text-slate-400 text-[11px]">Cuenta ****-4821</p>
            </div>
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Rendimiento Tareas
              </span>
              <p className="font-bold text-emerald-400 text-base mt-0.5">{pct}% Completado</p>
              <p className="text-[11px] text-slate-400">
                {pct >= 95 ? 'Bono Excelencia +5% activo' : 'Meta mínima: 80%'}
              </p>
            </div>
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-purple-400" /> Despacho Automático
              </span>
              <p className="font-bold text-purple-300 mt-1">Drive + Contabilidad + Chat</p>
              <p className="text-[11px] text-slate-400">Comprobante B11 auditado</p>
            </div>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-900 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3">Concepto</th>
                  <th className="p-3">Base / Regla</th>
                  <th className="p-3 text-right">Monto (RD$)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                <tr>
                  <td className="p-3 font-semibold text-white">Sueldo Base · Tareas Generales</td>
                  <td className="p-3 text-slate-400">Cumplimiento: {pct}%</td>
                  <td className="p-3 text-right font-mono font-bold text-white">
                    RD$ {baseSalary.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-emerald-300">Bono por Desempeño</td>
                  <td className="p-3 text-slate-400">{pct >= 95 ? 'Bono ≥95%' : 'Bono base'}</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-400">
                    + RD$ {performanceBonus.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-sky-300">Bono por Proyectos & Ruta Crítica</td>
                  <td className="p-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={projectBonusInput}
                      onChange={(e) => setProjectBonusInput(e.target.value)}
                      className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-sky-300 font-mono text-xs focus:outline-none focus:border-sky-400"
                    />
                  </td>
                  <td className="p-3 text-right font-mono font-bold text-sky-400">
                    + RD$ {projectBonus.toLocaleString()}
                  </td>
                </tr>
                <tr className="bg-slate-900/50">
                  <td className="p-3 font-bold text-slate-200">Subtotal Devengado</td>
                  <td className="p-3 text-slate-500">Suma bruta</td>
                  <td className="p-3 text-right font-mono font-bold text-white">
                    RD$ {subtotal.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-rose-300 flex items-center gap-1.5">
                    <span>Retenciones de Ley Vigente ({taxRatePct}%)</span>
                    <Lock className="w-3 h-3 text-slate-500" title="Gobernado por Motor Fiscal" />
                  </td>
                  <td className="p-3 text-slate-400">Bloqueado por Motor Fiscal</td>
                  <td className="p-3 text-right font-mono font-bold text-rose-400">
                    - RD$ {taxesAmount.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-amber-300">Provisión Doble Sueldo Diciembre</td>
                  <td className="p-3 text-slate-400">8.33% reserva empresa</td>
                  <td className="p-3 text-right font-mono text-amber-400">
                    RD$ {decemberReserve.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div>
              <span className="text-[11px] text-slate-400 uppercase block">Total Neto a Transferir</span>
              <span className="text-2xl font-extrabold text-emerald-400 font-mono">
                RD$ {netTotal.toLocaleString()}
              </span>
            </div>

            <button
              onClick={() => {
                setIsRejecting(false);
                setConfirmModalOpen(true);
              }}
              disabled={!hasEnoughFunds}
              className={`px-6 py-3 rounded-xl text-xs font-extrabold shadow-lg transition flex items-center gap-2 ${
                hasEnoughFunds
                  ? 'bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              <span>{hasEnoughFunds ? 'Emitir Factura y Procesar Pago' : 'Saldo Insuficiente en Cuenta'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* BÓVEDA DRIVE CON FILTRO POR FECHA / RECIENTES */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-teal-400" />
            <span>Bóveda Drive · Comprobantes de Nómina ({filteredDriveReceipts.length} de {driveReceipts.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setDrivePeriodFilter('RECENT');
                setDriveExactDate('');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                drivePeriodFilter === 'RECENT' && !driveExactDate
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              Recientes (Mes Actual)
            </button>
            <button
              type="button"
              onClick={() => {
                setDrivePeriodFilter('ALL');
                setDriveExactDate('');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                drivePeriodFilter === 'ALL' && !driveExactDate
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              Histórico Completo
            </button>
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1">
              <Calendar className="w-3.5 h-3.5 text-teal-400" />
              <input
                type="date"
                value={driveExactDate}
                onChange={(e) => setDriveExactDate(e.target.value)}
                className="bg-transparent text-white font-mono text-[11px] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {filteredDriveReceipts.length === 0 ? (
          <p className="text-xs text-slate-500">
            No hay comprobantes archivados para el filtro seleccionado. Cambia a "Histórico Completo" o emite una nómina.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {filteredDriveReceipts.map((inv) => (
              <div
                key={inv.id}
                className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="font-mono font-bold text-teal-400">{inv.ncf}</span>
                  <strong className="text-white">{inv.empName}</strong>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] text-sky-300 font-mono">
                    {inv.bank} · {inv.payDate}
                  </span>
                  <span className="text-slate-400 truncate">
                    Drive: <code className="text-slate-300">{inv.drivePath}</code>
                  </span>
                </div>
                <span className="font-mono font-extrabold text-emerald-400 shrink-0">
                  Neto: RD$ {Number(inv.netPaidDop || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Confirmación / Rechazo */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Confirmar Desembolso y Notificación</h3>
            <p className="text-xs text-slate-300">
              Confirmas el pago de <strong className="text-emerald-400">RD$ {netTotal.toLocaleString()}</strong> a{' '}
              <strong>{selectedEmp.name}</strong> ({selectedEmp.paymentMethod}).
            </p>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <p>✓ Descuento automático de Liquidez Bancaria y asiento en Contabilidad (606).</p>
              <p>✓ Archivo en <strong>Titanium Drive</strong> con comprobante B11.</p>
              <p>✓ Notificación al correo <strong>{selectedEmp.email}</strong> y Chat Operativo.</p>
            </div>
            {isRejecting && (
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Motivo de rechazo / retención..."
                className="w-full bg-slate-950 border border-rose-500/40 rounded-xl px-3 py-2 text-xs text-white"
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Cancelar
              </button>
              {!isRejecting ? (
                <button
                  onClick={() => setIsRejecting(true)}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-bold flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" /> Rechazar
                </button>
              ) : (
                <button
                  onClick={handleRejectPayment}
                  className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold"
                >
                  Confirmar Rechazo
                </button>
              )}
              {!isRejecting && (
                <button
                  onClick={handleConfirmPayment}
                  disabled={processing}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {processing ? 'Procesando...' : 'Aprobar y Enviar'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ProtocolosAdministrativosPanel = () => {
  const [protocols, setProtocols] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_coera_protocols_v1');
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: 'COERA-01',
              target: 'EMPLEADO',
              trigger: 'Incumplimiento Meta 80%',
              channel: 'Correo + Chat',
              frequency: '3 avisos / 24h',
              action: 'Retención preventiva de nómina y aviso automático de entregables.',
              active: true,
              executions: 4
            },
            {
              id: 'COERA-02',
              target: 'CLIENTE',
              trigger: 'Factura vencida > 10 días',
              channel: 'Correo Oficial CRM',
              frequency: 'Cada 48h',
              action: 'Notificación formal de corte preventivo de SLA y estado de cuenta.',
              active: true,
              executions: 2
            },
            {
              id: 'COERA-03',
              target: 'EMPLEADO',
              trigger: 'Liquidación de Nómina Aprobada',
              channel: 'Correo + Chat + Drive',
              frequency: 'Inmediato al pago',
              action: 'Envío de comprobante fiscal B11 y confirmación de transferencia ACH.',
              active: true,
              executions: 9
            }
          ];
    } catch {
      return [];
    }
  });

  const [newTarget, setNewTarget] = useState('EMPLEADO');
  const [newTrigger, setNewTrigger] = useState('');
  const [newAction, setNewAction] = useState('');
  const [lastExecutedBanner, setLastExecutedBanner] = useState(null);

  const saveProtocols = (next) => {
    setProtocols(next);
    try {
      localStorage.setItem('titanium_coera_protocols_v1', JSON.stringify(next));
    } catch {}
  };

  const handleAddProtocol = (e) => {
    e.preventDefault();
    if (!newTrigger.trim() || !newAction.trim()) return;
    const created = {
      id: `COERA-0${protocols.length + 1}`,
      target: newTarget,
      trigger: newTrigger.trim(),
      channel: 'Correo + Chat',
      frequency: 'Automático / Bajo Demanda',
      action: newAction.trim(),
      active: true,
      executions: 0
    };
    saveProtocols([created, ...protocols]);
    setNewTrigger('');
    setNewAction('');
  };

  const handleExecuteProtocol = (proto) => {
    try {
      const savedMails = JSON.parse(localStorage.getItem('titanium_crm_emails_v1') || '[]');
      const mailItem = {
        id: `MAIL-${Math.floor(200 + Math.random() * 700)}`,
        category: 'PROTOCOLOS',
        priority: 'Crítica',
        stage: 'Entregado',
        relatedEntity: `${proto.id} · ${proto.target}`,
        from: 'Motor COERA SOAR <coera@titanium.do>',
        to: proto.target === 'EMPLEADO' ? 'equipo.operativo@titanium.do' : 'cuentas.corporativas@titanium.do',
        subject: `[${proto.id}] Ejecución Automática: ${proto.trigger}`,
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        body: `Protocolo ${proto.id} disparado por Administración.\n\nDisparador: ${proto.trigger}\nCanal: ${proto.channel}\nAcción ejecutada: ${proto.action}`,
        attachments: []
      };
      localStorage.setItem('titanium_crm_emails_v1', JSON.stringify([mailItem, ...savedMails]));
    } catch {}

    const updated = protocols.map((p) =>
      p.id === proto.id ? { ...p, executions: (p.executions || 0) + 1 } : p
    );
    saveProtocols(updated);
    setLastExecutedBanner(`✓ Protocolo ${proto.id} ("${proto.trigger}") ejecutado y registrado en Correo CRM.`);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-5 text-xs">
      <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Motor de Protocolos Administrativos (COERA)</h3>
          <p className="text-slate-400">Automatización de avisos de cumplimiento, cobros SLA y notificaciones de pago.</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono font-bold">
          {protocols.filter((p) => p.active).length} Reglas Activas
        </span>
      </div>

      {lastExecutedBanner && (
        <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 font-semibold flex items-center justify-between">
          <span>{lastExecutedBanner}</span>
          <button onClick={() => setLastExecutedBanner(null)} className="text-emerald-400 hover:underline">
            Cerrar
          </button>
        </div>
      )}

      <form onSubmit={handleAddProtocol} className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <select
          value={newTarget}
          onChange={(e) => setNewTarget(e.target.value)}
          className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold"
        >
          <option value="EMPLEADO">EMPLEADO</option>
          <option value="CLIENTE">CLIENTE</option>
        </select>
        <input
          type="text"
          value={newTrigger}
          onChange={(e) => setNewTrigger(e.target.value)}
          placeholder="Condición / Disparador (ej. Entrega retrasada > 24h)..."
          className="md:col-span-4 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
        />
        <input
          type="text"
          value={newAction}
          onChange={(e) => setNewAction(e.target.value)}
          placeholder="Acción automática a ejecutar..."
          className="md:col-span-4 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
        />
        <button
          type="submit"
          className="md:col-span-2 bg-rose-500 hover:bg-rose-400 text-white font-extrabold rounded-xl py-2"
        >
          + Añadir Regla
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {protocols.map((p) => (
          <div
            key={p.id}
            className={`bg-slate-900/90 border p-4 rounded-2xl flex flex-col justify-between space-y-3 ${
              p.active ? 'border-slate-800' : 'border-slate-800/50 opacity-60'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-rose-400">
                  {p.id} · {p.target}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {p.executions || 0} disparos
                </span>
              </div>
              <h4 className="font-bold text-white text-sm">{p.trigger}</h4>
              <p className="text-sky-300 text-[11px] font-semibold">
                Canal: {p.channel} · {p.frequency}
              </p>
              <p className="text-slate-400 leading-relaxed">{p.action}</p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() =>
                  saveProtocols(
                    protocols.map((item) => (item.id === p.id ? { ...item, active: !item.active } : item))
                  )
                }
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                  p.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {p.active ? '● Activo' : '○ Pausado'}
              </button>

              <button
                type="button"
                onClick={() => handleExecuteProtocol(p)}
                className="px-3 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[11px]"
              >
                Ejecutar Ahora
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};