// src/components/modules/ContabilidadYFacturacion.jsx
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Plus, FileSpreadsheet, ArrowUpRight, Search,
  Landmark, X, ShieldCheck, CreditCard, RefreshCw,
  CheckCircle2, AlertTriangle
} from 'lucide-react';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';
import { titaniumApi } from '../../services/titaniumApi';
import { TeseoBancosPanel } from './TeseoBancosPanel';
import { MetodosPagoAdmin } from './MetodosPagoAdmin';

export const ContabilidadYFacturacion = ({ taxConfig }) => {
  const {
    clients = [],
    invoices = [],
    expenses = [],
    createInvoice,
    markInvoicePaid,
    createExpense,
    dbaUpdateRecord,
    backendConnected,
    authToken
  } = useEwbStore();

  const [activeTab, setActiveTab] = useState('banks'); // 'banks' | 'verify' | 'cxc' | 'cxp' | 'reconciliation'
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [realBanks, setRealBanks] = useState([]);
  const [loadingBanks, setLoadingBanks] = useState(false);

  const [collectModalInvoice, setCollectModalInvoice] = useState(null);
  const [collectTargetAccId, setCollectTargetAccId] = useState('');

  // Estados Formulario Nueva Factura
  const [selectedClientPreset, setSelectedClientPreset] = useState('CUSTOM');
  const [newClient, setNewClient] = useState('');
  const [newRnc, setNewRnc] = useState('');
  const [newNcfType, setNewNcfType] = useState('B01');
  const [newConcept, setNewConcept] = useState('');
  const [newSubtotal, setNewSubtotal] = useState('');

  // Estados Formulario Gasto
  const [expVendor, setExpVendor] = useState('');
  const [expCategory, setExpCategory] = useState('Infraestructura & Servidores');
  const [expNcf, setExpNcf] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expBankAccId, setExpBankAccId] = useState('');

  const notify = useCallback((type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  }, []);

  const loadRealBanks = useCallback(async () => {
    if (!authToken) return;
    setLoadingBanks(true);
    try {
      const r = await titaniumApi.adminBanks(authToken);
      const list = r.banks || [];
      setRealBanks(list);
      const defId = list.find((b) => b.isDefault)?.id || list[0]?.id || '';
      setCollectTargetAccId((prev) => (prev && list.some((b) => b.id === prev) ? prev : defId));
      setExpBankAccId((prev) => (prev && list.some((b) => b.id === prev) ? prev : defId));
    } catch (err) {
      notify('error', err.message || 'No se pudieron cargar las cuentas bancarias.');
    } finally {
      setLoadingBanks(false);
    }
  }, [authToken, notify]);

  useEffect(() => {
    loadRealBanks();
  }, [loadRealBanks]);

  const normalizedInvoices = useMemo(() => {
    return invoices
      .filter((inv) => {
        const ncf = String(inv.ncfNumber || inv.ncf || inv.ncfType || '');
        const title = String(inv.client || inv.clientName || '');
        return !ncf.startsWith('B11') && !title.startsWith('Nómina:');
      })
      .map((inv) => {
        const rawTotal = Number(inv.totalDop ?? inv.total ?? inv.amount ?? inv.netPay ?? 0);
        const sub = Number(inv.subtotalDop ?? inv.subtotal ?? (rawTotal > 0 ? Math.round(rawTotal / 1.18) : 0));
        const itbis = Number(inv.itbisDop ?? (rawTotal > sub ? rawTotal - sub : Math.round(sub * 0.18)));
        const total = rawTotal > 0 ? rawTotal : sub + itbis;
        return {
          ...inv,
          client: inv.client || inv.clientName || 'Cliente Corporativo',
          rnc: inv.rnc || '1-01-00000-0',
          ncfType: inv.ncfType || 'B01',
          ncfNumber: inv.ncfNumber || inv.ncf || 'B0100000100',
          concept: inv.concept || 'Servicios Empresariales Titanium Core',
          subtotalDop: sub,
          itbisDop: itbis,
          totalDop: total,
          dueDate: inv.dueDate || '2026-12-15',
          status: inv.status || 'PENDIENTE'
        };
      });
  }, [invoices]);

  const normalizedExpenses = useMemo(() => {
    return expenses.map((exp) => ({
      ...exp,
      vendor: exp.vendor || exp.description || exp.concept || 'Proveedor General',
      category: exp.category || 'Infraestructura & Servidores',
      ncfRef: exp.ncfRef || exp.ncf || 'B0100000000',
      amountDop: Number(exp.amountDop ?? exp.amount ?? exp.totalDop ?? exp.total ?? exp.netPay ?? 0),
      deductible: exp.deductible !== false,
      status: exp.status || 'PENDIENTE'
    }));
  }, [expenses]);

  const totalBankLiquidity = useMemo(
    () => realBanks.reduce((acc, b) => acc + (b.currency === 'DOP' ? (Number(b.currentBalanceDop) || 0) : 0), 0),
    [realBanks]
  );

  const totals = useMemo(() => {
    const billedTotal = normalizedInvoices.reduce((acc, i) => acc + i.totalDop, 0);
    const collectedTotal = normalizedInvoices.filter((i) => i.status === 'PAGADA').reduce((acc, i) => acc + i.totalDop, 0);
    const pendingTotal = normalizedInvoices.filter((i) => i.status !== 'PAGADA').reduce((acc, i) => acc + i.totalDop, 0);
    const itbisCollected = normalizedInvoices.reduce((acc, i) => acc + i.itbisDop, 0);
    const expensesTotal = normalizedExpenses.reduce((acc, e) => acc + e.amountDop, 0);
    return { billedTotal, collectedTotal, pendingTotal, itbisCollected, expensesTotal, netOperatingMargin: billedTotal - expensesTotal };
  }, [normalizedInvoices, normalizedExpenses]);

  const filteredInvoices = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return normalizedInvoices.filter((inv) => {
      const matchStatus = statusFilter === 'ALL' || inv.status === statusFilter;
      const matchQ =
        !q ||
        inv.client.toLowerCase().includes(q) ||
        inv.ncfNumber.toLowerCase().includes(q) ||
        inv.rnc.includes(q) ||
        inv.id.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [normalizedInvoices, searchTerm, statusFilter]);

  const handleSelectPresetClient = (clientId) => {
    setSelectedClientPreset(clientId);
    if (clientId === 'CUSTOM') {
      setNewClient(''); setNewRnc(''); setNewConcept(''); setNewSubtotal('');
      return;
    }
    const found = clients.find((c) => c.id === clientId);
    if (found) {
      setNewClient(found.name);
      setNewRnc(found.rnc || '');
      const ncfCode = (found.ncfType || 'B01').slice(0, 3);
      setNewNcfType(['B01', 'B02', 'B14', 'B15'].includes(ncfCode) ? ncfCode : 'B01');
      setNewConcept(`Iguala Mensual: ${(found.services || []).join(' + ')}`);
      setNewSubtotal(String(found.monthlyFee || 0));
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    const sub = Number(newSubtotal);
    if (!newClient.trim() || !sub || sub <= 0) return;
    setSaving(true);
    try {
      await createInvoice({
        client: newClient.trim(),
        rnc: newRnc.trim() || '1-31-55019-2',
        ncfType: newNcfType,
        concept: newConcept.trim() || 'Servicios Empresariales Titanium Core',
        subtotalDop: sub
      });
      setSelectedClientPreset('CUSTOM');
      setNewClient(''); setNewRnc(''); setNewConcept(''); setNewSubtotal('');
      setIsModalOpen(false);
      notify('ok', 'Factura NCF emitida.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expVendor.trim() || !amt || amt <= 0) return;
    const chosenAcc = realBanks.find((a) => a.id === expBankAccId);
    const bankLabel = chosenAcc ? chosenAcc.bank : 'Sin cuenta';

    setSaving(true);
    try {
      await createExpense({
        vendor: `${expVendor.trim()} (${bankLabel})`,
        category: expCategory,
        ncfRef: expNcf.trim() || `B01000${Math.floor(10000 + Math.random() * 89999)}`,
        amountDop: amt,
        deductible: true
      });
      if (chosenAcc && authToken) {
        await titaniumApi.createBankTransaction(authToken, chosenAcc.id, {
          type: 'EGRESO',
          amountDop: amt,
          concept: `Gasto 606 · ${expVendor.trim()}`,
          reference: expNcf.trim() || ''
        }).catch((txErr) => notify('error', `Gasto guardado, pero no se pudo descontar del banco: ${txErr.message}`));
        await loadRealBanks();
      }
      setExpVendor(''); setExpNcf(''); setExpAmount('');
      setIsExpenseModalOpen(false);
      notify('ok', 'Gasto registrado.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCollectInvoice = async (e) => {
    e.preventDefault();
    if (!collectModalInvoice) return;
    try {
      await markInvoicePaid(collectModalInvoice.id);
      if (collectTargetAccId && authToken) {
        await titaniumApi.createBankTransaction(authToken, collectTargetAccId, {
          type: 'INGRESO',
          amountDop: Number(collectModalInvoice.totalDop || 0),
          concept: `Cobro ${collectModalInvoice.ncfNumber} · ${collectModalInvoice.client}`,
          reference: collectModalInvoice.ncfNumber
        });
        await loadRealBanks();
      }
      setCollectModalInvoice(null);
      notify('ok', 'Cobro registrado en factura y cuenta bancaria.');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleMarkExpensePaid = async (id) => {
    try {
      await dbaUpdateRecord('expense', id, { status: 'PAGADO' });
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleExportDgiiCsv = () => {
    const headers = ['Factura_ID', 'Cliente', 'RNC', 'Tipo_NCF', 'NCF', 'Subtotal_DOP', 'ITBIS_18%_DOP', 'Total_DOP', 'Estado'];
    const rows = normalizedInvoices.map((i) => [
      i.id, `"${i.client}"`, i.rnc, i.ncfType, i.ncfNumber, i.subtotalDop, i.itbisDop, i.totalDop, i.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Titanium_Reporte_607_DGII_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handleExport606Csv = () => {
    const headers = ['Partida_ID', 'Proveedor', 'Categoria', 'NCF_Gasto', 'Monto_DOP', 'Deducible', 'Estado'];
    const rows = normalizedExpenses.map((e) => [
      e.id, `"${e.vendor}"`, `"${e.category}"`, e.ncfRef, e.amountDop, e.deductible ? 'SI' : 'NO', e.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Titanium_Reporte_606_Compras_DGII_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-extrabold text-white">Contabilidad, Bancos Reales, Verificación &amp; DGII</h1>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {backendConnected ? '● Postgres Teseo Conectado' : 'Motor Teseo'} · ISR {taxConfig?.isrRate ?? 10}% · ITBIS 18%
            </span>
          </div>
          <p className="text-slate-400 mt-0.5">
            Cuentas bancarias reales (Qik, Popular, Banreservas, BHD), validación de transferencias, CxC, CxP y comprobantes NCF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={loadRealBanks} disabled={loadingBanks} className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loadingBanks ? 'animate-spin' : ''}`} /> Sincronizar
          </button>
          <button type="button" onClick={handleExportDgiiCsv} className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 font-bold flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4" /> Exportar 607
          </button>
          <button type="button" onClick={handleExport606Csv} className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4" /> Exportar 606
          </button>
          <button type="button" onClick={() => setIsExpenseModalOpen(true)} className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Registrar Gasto
          </button>
          <button type="button" onClick={() => setIsModalOpen(true)} className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-1.5 shadow-lg">
            <Plus className="w-4 h-4" /> Emitir Factura NCF
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 font-semibold ${
          feedback.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 font-semibold block">Liquidez en Postgres ({realBanks.length} Cuentas)</span>
          <span className="text-xl font-extrabold text-emerald-400 font-mono block">
            RD$ {totalBankLiquidity.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-slate-400">Consolidado en DOP</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 font-semibold block">Total Facturado (Mes)</span>
          <span className="text-xl font-extrabold text-white font-mono block">RD$ {totals.billedTotal.toLocaleString()}</span>
          <span className="text-[11px] text-emerald-400 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" /> Cobrado: RD$ {totals.collectedTotal.toLocaleString()}
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 font-semibold block">Cuentas por Cobrar (Pendiente)</span>
          <span className="text-xl font-extrabold text-amber-400 font-mono block">RD$ {totals.pendingTotal.toLocaleString()}</span>
          <span className="text-[11px] text-rose-300">
            {normalizedInvoices.filter((i) => i.status === 'VENCIDA COERA').length} factura(s) vencida(s) COERA
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 font-semibold block">Egresos &amp; Nóminas Liquidados</span>
          <span className="text-xl font-extrabold text-rose-300 font-mono block">RD$ {totals.expensesTotal.toLocaleString()}</span>
          <span className="text-[11px] text-sky-300">ITBIS 607: RD$ {totals.itbisCollected.toLocaleString()}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
        <button type="button" onClick={() => setActiveTab('banks')} className={`px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 ${activeTab === 'banks' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}>
          <Landmark className="w-3.5 h-3.5" /> Bancos &amp; Movimientos ({realBanks.length})
        </button>
        <button type="button" onClick={() => setActiveTab('verify')} className={`px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 ${activeTab === 'verify' ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}>
          <Search className="w-3.5 h-3.5" /> Verificar Pagos
        </button>
        <button type="button" onClick={() => setActiveTab('cxc')} className={`px-4 py-2 rounded-xl font-bold transition ${activeTab === 'cxc' ? 'bg-blue-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
          Facturación &amp; CxC ({normalizedInvoices.length})
        </button>
        <button type="button" onClick={() => setActiveTab('cxp')} className={`px-4 py-2 rounded-xl font-bold transition ${activeTab === 'cxp' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}>
          Gastos, Nómina &amp; CxP ({normalizedExpenses.length})
        </button>
        <button type="button" onClick={() => setActiveTab('reconciliation')} className={`px-4 py-2 rounded-xl font-bold transition ${activeTab === 'reconciliation' ? 'bg-indigo-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
          Conciliación Fiscal Teseo
        </button>
      </div>

      {activeTab === 'banks' && (
        <>
          <TeseoBancosPanel mode="banks" authToken={authToken} banks={realBanks} onRefreshBanks={loadRealBanks} notify={notify} />
          <MetodosPagoAdmin authToken={authToken} notify={notify} />
        </>
      )}

      {activeTab === 'verify' && (
        <TeseoBancosPanel mode="verify" authToken={authToken} banks={realBanks} onRefreshBanks={loadRealBanks} notify={notify} />
      )}

      {activeTab === 'cxc' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por cliente, RNC, número de factura o NCF..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <TitaniumSelect
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-56"
              options={[
                { value: 'ALL', label: 'Estado: Todas las Facturas' },
                { value: 'PAGADA', label: 'Pagadas / Liquidadas' },
                { value: 'PENDIENTE', label: 'Pendientes de Cobro' },
                { value: 'VENCIDA COERA', label: 'Vencidas (>10 días COERA)' }
              ]}
            />
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Factura / NCF</th>
                  <th className="p-3.5">Cliente / RNC</th>
                  <th className="p-3.5">Concepto Facturado</th>
                  <th className="p-3.5">Subtotal + ITBIS</th>
                  <th className="p-3.5">Total DOP</th>
                  <th className="p-3.5">Vencimiento</th>
                  <th className="p-3.5 text-right">Estado / Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-mono">
                      <strong className="text-sky-400 block">{inv.id.slice(0, 14)}</strong>
                      <span className="text-emerald-400 text-[11px]">{inv.ncfNumber}</span>
                    </td>
                    <td className="p-3.5">
                      <strong className="text-white block">{inv.client}</strong>
                      <span className="text-[11px] text-slate-500 font-mono">RNC: {inv.rnc}</span>
                    </td>
                    <td className="p-3.5 text-slate-300 max-w-xs">{inv.concept}</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-400">
                      RD$ {inv.subtotalDop.toLocaleString()} <br />
                      <span className="text-slate-500">+ RD$ {inv.itbisDop.toLocaleString()} ITBIS</span>
                    </td>
                    <td className="p-3.5 font-mono font-extrabold text-white">RD$ {inv.totalDop.toLocaleString()}</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-400">{inv.dueDate}</td>
                    <td className="p-3.5 text-right">
                      {inv.status === 'PAGADA' ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">PAGADA</span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${inv.status === 'VENCIDA COERA' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                            {inv.status === 'VENCIDA COERA' ? 'VENCIDA (COERA)' : 'PENDIENTE'}
                          </span>
                          <button type="button" onClick={() => setCollectModalInvoice(inv)} className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px]">
                            Registrar Cobro
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'cxp' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Código</th>
                <th className="p-3.5">Proveedor / Partida</th>
                <th className="p-3.5">Categoría</th>
                <th className="p-3.5">Comprobante NCF</th>
                <th className="p-3.5">Monto DOP</th>
                <th className="p-3.5 text-right">Estado / Pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {normalizedExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-800/40">
                  <td className="p-3.5 font-mono font-bold text-amber-400">{exp.id.slice(0, 12)}</td>
                  <td className="p-3.5 font-bold text-white">{exp.vendor}</td>
                  <td className="p-3.5 text-slate-400">{exp.category}</td>
                  <td className="p-3.5 font-mono text-emerald-400">{exp.ncfRef}</td>
                  <td className="p-3.5 font-mono font-bold text-white">RD$ {exp.amountDop.toLocaleString()}</td>
                  <td className="p-3.5 text-right">
                    {exp.status === 'PAGADO' ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">PAGADO</span>
                    ) : (
                      <button type="button" onClick={() => handleMarkExpensePaid(exp.id)} className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px]">
                        Liquidar Partida
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'reconciliation' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-extrabold text-white">Cuadre Contable y Escudo Fiscal (Motor Teseo)</h3>
              <p className="text-slate-400">Resumen mensual listo para declaración jurada IT-1 e IR-17.</p>
            </div>
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 block">ITBIS Facturado (Ventas 607)</span>
              <strong className="text-lg font-mono text-white">RD$ {totals.itbisCollected.toLocaleString()}</strong>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 block">Gastos Deducibles Auditados (606)</span>
              <strong className="text-lg font-mono text-emerald-400">RD$ {totals.expensesTotal.toLocaleString()}</strong>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 block">Resultado Neto del Período</span>
              <strong className="text-lg font-mono text-sky-400">RD$ {totals.netOperatingMargin.toLocaleString()}</strong>
            </div>
          </div>
        </div>
      )}

      {collectModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form onSubmit={handleConfirmCollectInvoice} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2"><CreditCard className="w-4 h-4 text-emerald-400" /> Depositar Cobro en Cuenta</h3>
              <button type="button" onClick={() => setCollectModalInvoice(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-slate-300">
              Factura <strong>{collectModalInvoice.ncfNumber}</strong> de <strong>{collectModalInvoice.client}</strong> por{' '}
              <strong className="text-emerald-400 font-mono">RD$ {collectModalInvoice.totalDop.toLocaleString()}</strong>.
            </p>
            {realBanks.length > 0 ? (
              <div>
                <label className="text-slate-400 block mb-1">Cuenta Bancaria receptora (Postgres)</label>
                <TitaniumSelect
                  value={collectTargetAccId}
                  onChange={setCollectTargetAccId}
                  options={realBanks.map((a) => ({
                    value: a.id,
                    label: `${a.bank} (${a.accountNumber}) · Saldo: ${a.currency} ${Number(a.currentBalanceDop || 0).toLocaleString()}`
                  }))}
                />
              </div>
            ) : (
              <p className="text-amber-300 text-[11px]">No hay cuentas bancarias creadas aún; la factura se marcará como pagada sin acreditar banco.</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCollectModalInvoice(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">Confirmar Ingreso</button>
            </div>
          </form>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form onSubmit={handleCreateInvoice} className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Emitir Factura Comercial con Comprobante DGII</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Cargar desde Cartera de Clientes EWB (Opcional)</label>
              <TitaniumSelect
                value={selectedClientPreset}
                onChange={handleSelectPresetClient}
                options={[
                  { value: 'CUSTOM', label: '-- Escribir cliente manualmente --' },
                  ...clients.map((c) => ({ value: c.id, label: `${c.name} (${c.rnc}) - RD$ ${Number(c.monthlyFee).toLocaleString()}` }))
                ]}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Razón Social Cliente *</label>
                <input type="text" required value={newClient} onChange={(e) => setNewClient(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">RNC / Cédula</label>
                <input type="text" value={newRnc} onChange={(e) => setNewRnc(e.target.value)} placeholder="1-01-00000-0" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Tipo Comprobante (NCF)</label>
                <TitaniumSelect
                  value={newNcfType}
                  onChange={setNewNcfType}
                  options={[
                    { value: 'B01', label: 'B01 · Crédito Fiscal' },
                    { value: 'B02', label: 'B02 · Consumo Final' },
                    { value: 'B14', label: 'B14 · Regímenes Especiales' },
                    { value: 'B15', label: 'B15 · Gubernamental' }
                  ]}
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Monto Subtotal (RD$) *</label>
                <input type="number" required min="1" value={newSubtotal} onChange={(e) => setNewSubtotal(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
              </div>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Concepto / Servicios Facturados</label>
              <input type="text" value={newConcept} onChange={(e) => setNewConcept(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold">{saving ? 'Emitiendo...' : 'Generar Factura & NCF'}</button>
            </div>
          </form>
        </div>
      )}

      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form onSubmit={handleCreateExpense} className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Registrar Gasto Deducible (Formato 606 DGII)</h3>
              <button type="button" onClick={() => setIsExpenseModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">Proveedor / Concepto del Gasto *</label>
                <input type="text" required value={expVendor} onChange={(e) => setExpVendor(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Categoría Contable</label>
                  <TitaniumSelect
                    value={expCategory}
                    onChange={setExpCategory}
                    options={[
                      { value: 'Infraestructura & Servidores', label: 'Infraestructura & Servidores' },
                      { value: 'Herramientas & Software', label: 'Herramientas & Software' },
                      { value: 'Capital Humano & Comisiones Cartera', label: 'Capital Humano & Comisiones' },
                      { value: 'Servicios Legales & DGII', label: 'Servicios Legales & DGII' }
                    ]}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Cuenta Bancaria de Pago</label>
                  {realBanks.length > 0 ? (
                    <TitaniumSelect
                      value={expBankAccId}
                      onChange={setExpBankAccId}
                      options={realBanks.map((a) => ({ value: a.id, label: `${a.bank} (${a.accountNumber})` }))}
                    />
                  ) : (
                    <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-500">Sin cuentas creadas</div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">NCF del Proveedor</label>
                  <input type="text" value={expNcf} onChange={(e) => setExpNcf(e.target.value)} placeholder="B01000XXXXX" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Monto Total (RD$) *</label>
                  <input type="number" required min="1" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setIsExpenseModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold">{saving ? 'Guardando...' : 'Guardar Partida 606'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ContabilidadYFacturacion;