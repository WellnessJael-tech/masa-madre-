// src/components/modules/TeseoBancosPanel.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Save, Trash2, Star, ArrowDownLeft, ArrowUpRight,
  ArrowLeftRight, Lock, Search, Receipt, X
} from 'lucide-react';
import { titaniumApi } from '../../services/titaniumApi';

const fmtMoney = (n, cur = 'DOP') =>
  `${cur === 'USD' ? 'US$' : 'RD$'} ${(Number(n) || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const EMPTY_BANK = {
  alias: '',
  bank: '',
  holder: '',
  accountNumber: '',
  accountType: 'Cuenta de Ahorros',
  currency: 'DOP',
  initialBalance: 0,
  active: true,
  isDefault: false,
  sortOrder: 0,
};

const EMPTY_TX = {
  type: 'INGRESO',
  amountDop: '',
  concept: '',
  reference: '',
  paymentCode: '',
};

export function TeseoBancosPanel({ mode = 'banks', authToken, banks = [], onRefreshBanks, notify }) {
  const [saving, setSaving] = useState(false);
  const [editingBankId, setEditingBankId] = useState(null);
  const [bankForm, setBankForm] = useState(EMPTY_BANK);
  const [selectedBankId, setSelectedBankId] = useState(null);
  const [bankDetail, setBankDetail] = useState({ bank: null, transactions: [], loading: false });
  const [txForm, setTxForm] = useState(EMPTY_TX);

  const [transferOpen, setTransferOpen] = useState(false);
  const [trf, setTrf] = useState({ fromBankId: '', toBankId: '', amountDop: '', concept: '', reference: '' });

  const [verifyQuery, setVerifyQuery] = useState('');
  const [verifyData, setVerifyData] = useState({ pendingTransfers: [], payments: [], transactions: [], loading: false });
  const [confirmBankByMsg, setConfirmBankByMsg] = useState({});

  useEffect(() => {
    setSelectedBankId((prev) => (prev && banks.some((b) => b.id === prev) ? prev : (banks[0]?.id || null)));
  }, [banks]);

  const loadBankTransactions = useCallback(async (bankId) => {
    if (!authToken || !bankId) {
      setBankDetail({ bank: null, transactions: [], loading: false });
      return;
    }
    setBankDetail((d) => ({ ...d, loading: true }));
    try {
      const r = await titaniumApi.bankTransactions(authToken, bankId);
      setBankDetail({ bank: r.bank, transactions: r.transactions || [], loading: false });
    } catch (err) {
      setBankDetail({ bank: null, transactions: [], loading: false });
      notify?.('error', err.message);
    }
  }, [authToken, notify]);

  const loadVerify = useCallback(async (q = '') => {
    if (!authToken) return;
    setVerifyData((v) => ({ ...v, loading: true }));
    try {
      const r = await titaniumApi.verifyPaymentLookup(authToken, q);
      setVerifyData({
        pendingTransfers: r.pendingTransfers || [],
        payments: r.payments || [],
        transactions: r.transactions || [],
        loading: false,
      });
    } catch (err) {
      setVerifyData((v) => ({ ...v, loading: false }));
      notify?.('error', err.message);
    }
  }, [authToken, notify]);

  useEffect(() => {
    if (mode === 'banks' && selectedBankId) loadBankTransactions(selectedBankId);
  }, [mode, selectedBankId, loadBankTransactions]);

  useEffect(() => {
    if (mode === 'verify') loadVerify('');
  }, [mode, loadVerify]);

  const startEditBank = (b) => {
    setEditingBankId(b.id);
    setBankForm({
      alias: b.alias || '',
      bank: b.bank || '',
      holder: b.holder || '',
      accountNumber: b.accountNumber || '',
      accountType: b.accountType || 'Cuenta de Ahorros',
      currency: b.currency || 'DOP',
      initialBalance: b.initialBalance ?? 0,
      active: b.active !== false,
      isDefault: Boolean(b.isDefault),
      sortOrder: b.sortOrder ?? 0,
    });
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...bankForm, initialBalance: Number(bankForm.initialBalance) || 0 };
      if (editingBankId) {
        await titaniumApi.updateBank(authToken, editingBankId, payload);
        notify?.('ok', 'Cuenta bancaria actualizada.');
      } else {
        const res = await titaniumApi.createBank(authToken, payload);
        if (res.bank?.id) setSelectedBankId(res.bank.id);
        notify?.('ok', 'Cuenta bancaria registrada en Postgres.');
      }
      setEditingBankId(null);
      setBankForm(EMPTY_BANK);
      await onRefreshBanks?.();
      if (selectedBankId) await loadBankTransactions(selectedBankId);
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBank = async (id) => {
    if (!window.confirm('¿Eliminar esta cuenta bancaria? (Si tiene movimientos, desactívala en su lugar.)')) return;
    try {
      await titaniumApi.deleteBank(authToken, id);
      if (editingBankId === id) { setEditingBankId(null); setBankForm(EMPTY_BANK); }
      notify?.('ok', 'Cuenta eliminada.');
      await onRefreshBanks?.();
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const handleAddTx = async (e) => {
    e.preventDefault();
    if (!selectedBankId) return;
    setSaving(true);
    try {
      await titaniumApi.createBankTransaction(authToken, selectedBankId, {
        ...txForm,
        amountDop: Number(txForm.amountDop),
      });
      setTxForm(EMPTY_TX);
      notify?.('ok', 'Movimiento registrado y saldo actualizado.');
      await Promise.all([onRefreshBanks?.(), loadBankTransactions(selectedBankId)]);
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTx = async (txId) => {
    if (!selectedBankId || !window.confirm('¿Eliminar este movimiento manual?')) return;
    try {
      await titaniumApi.deleteBankTransaction(authToken, selectedBankId, txId);
      notify?.('ok', 'Movimiento eliminado.');
      await Promise.all([onRefreshBanks?.(), loadBankTransactions(selectedBankId)]);
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const openTransfer = () => {
    setTrf({
      fromBankId: selectedBankId || banks[0]?.id || '',
      toBankId: banks.find((b) => b.id !== (selectedBankId || banks[0]?.id))?.id || '',
      amountDop: '',
      concept: '',
      reference: '',
    });
    setTransferOpen(true);
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await titaniumApi.transferBetweenBanks(authToken, {
        ...trf,
        amountDop: Number(trf.amountDop),
      });
      setTransferOpen(false);
      notify?.('ok', `Transferencia interna registrada (ref. ${r.reference}).`);
      await Promise.all([onRefreshBanks?.(), selectedBankId ? loadBankTransactions(selectedBankId) : Promise.resolve()]);
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPending = async (t) => {
    if (!t.clientId || !(t.amountDop > 0)) {
      return notify?.('error', 'La transferencia no tiene cliente o monto válido.');
    }
    const chosenBankId = confirmBankByMsg[t.id] || t.bankAccountId || banks.find((b) => b.isDefault)?.id || banks[0]?.id || null;
    const chosenBankObj = banks.find((b) => b.id === chosenBankId);
    setSaving(true);
    try {
      await titaniumApi.confirmPayment(authToken, {
        clientId: t.clientId,
        amountDop: t.amountDop,
        kind: 'TRANSFERENCIA',
        months: t.months || undefined,
        reference: t.reference || '',
        bank: t.bank || chosenBankObj?.bank || '',
        bankAccountId: chosenBankId,
        paymentCode: t.transferCode || '',
        messageId: t.id,
      });
      notify?.('ok', `Pago ${t.reference || t.transferCode} validado y acreditado en ${chosenBankObj?.bank || 'el libro Teseo'}.`);
      await Promise.all([onRefreshBanks?.(), loadVerify(verifyQuery)]);
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'verify') {
    return (
      <div className="space-y-5">
        <form onSubmit={(e) => { e.preventDefault(); loadVerify(verifyQuery); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-2 items-center">
          <Search className="w-4 h-4 text-sky-400 shrink-0" />
          <input
            value={verifyQuery}
            onChange={(e) => setVerifyQuery(e.target.value)}
            placeholder="Busca por código EWB-XXXXX, referencia bancaria, ID de pago, hash SHA-256 o cliente..."
            className="flex-1 min-w-[240px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
          />
          <button type="submit" disabled={verifyData.loading} className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold">
            {verifyData.loading ? 'Buscando...' : 'Verificar'}
          </button>
          {verifyQuery && (
            <button type="button" onClick={() => { setVerifyQuery(''); loadVerify(''); }} className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300">
              Limpiar
            </button>
          )}
        </form>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-400" />
            Transferencias pendientes por validar ({verifyData.pendingTransfers.length})
          </h3>
          {verifyData.pendingTransfers.length === 0 ? (
            <p className="text-slate-500">Sin transferencias pendientes que coincidan.</p>
          ) : (
            <div className="space-y-2">
              {verifyData.pendingTransfers.map((t) => {
                const chosen = confirmBankByMsg[t.id] ?? t.bankAccountId ?? banks.find((b) => b.isDefault)?.id ?? banks[0]?.id ?? '';
                return (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-white">{t.clientName}</strong>
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-mono text-[10px] font-bold">{t.transferCode}</span>
                        <span className="font-mono text-emerald-400 font-bold">{fmtMoney(t.amountDop)}</span>
                        <span className="text-slate-400">({t.months} mes/es)</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300">
                        Ref: <b>{t.reference || '—'}</b> · Banco: {t.bank || '—'} {t.periodTo ? `· Hasta ${t.periodTo}` : ''}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">Ticket: {t.id} · {new Date(t.createdAt).toLocaleString('es-DO')}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {banks.length > 0 && (
                        <select
                          value={chosen}
                          onChange={(e) => setConfirmBankByMsg((m) => ({ ...m, [t.id]: e.target.value }))}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-[11px]"
                        >
                          {banks.map((b) => (
                            <option key={b.id} value={b.id}>Acreditar en {b.bank}{b.alias ? ` (${b.alias})` : ''}</option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleConfirmPending(t)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold"
                      >
                        Validar y acreditar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-white text-sm">Pagos confirmados en libro Teseo ({verifyData.payments.length})</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {verifyData.payments.length === 0 && <p className="text-slate-500">Sin pagos confirmados que coincidan.</p>}
              {verifyData.payments.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-white">{p.clientName}</strong>
                    <span className="font-mono font-bold text-emerald-400">{fmtMoney(p.amountDop)}</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 flex flex-wrap gap-2">
                    <span className="text-sky-400">{p.transferCode}</span>
                    <span>Ref: {p.reference || '—'}</span>
                    <span>{p.periodFrom} → {p.periodTo}</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 break-all">
                    ID: {p.id} · Banco: {p.bankAccount?.bank || p.bank || '—'} · Hash: {String(p.hash || '').slice(0, 20)}…
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-white text-sm">Movimientos bancarios coincidentes ({verifyData.transactions.length})</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {verifyData.transactions.length === 0 && <p className="text-slate-500">Sin movimientos bancarios que coincidan.</p>}
              {verifyData.transactions.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-white">{t.bankAccount?.bank || 'Banco'} · {t.concept}</strong>
                    <span className={`font-mono font-bold ${t.type === 'EGRESO' ? 'text-rose-300' : 'text-emerald-400'}`}>
                      {t.type === 'EGRESO' ? '-' : '+'}{fmtMoney(t.amountDop, t.bankAccount?.currency || 'DOP')}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300">
                    Ref: {t.reference || '—'} · Código: {t.paymentCode || '—'} · {new Date(t.createdAt).toLocaleString('es-DO')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
        <div>
          <h3 className="text-sm font-bold text-white">Cuentas Bancarias Reales (Libro Auxiliar PostgreSQL)</h3>
          <p className="text-slate-400 text-[11px]">
            Como los bancos minoristas en RD no abren API pública para leer tu balance en vivo, coloca una vez tu saldo real en <b>Saldo inicial</b> (o 0) y cada ingreso/egreso actualiza el saldo automáticamente.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {banks.length >= 2 && (
            <button type="button" onClick={openTransfer} className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-bold flex items-center gap-1.5">
              <ArrowLeftRight className="w-4 h-4" /> Transferir entre Cuentas
            </button>
          )}
          <button
            type="button"
            onClick={() => { setEditingBankId(null); setBankForm(EMPTY_BANK); }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Nueva cuenta
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-3">
          {banks.length === 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
              Aún no hay cuentas en PostgreSQL. Agrega tu primera cuenta (por ejemplo <b>Qik</b> o <b>Banreservas</b>) en el formulario de la derecha.
            </div>
          )}

          {banks.map((b) => (
            <div
              key={b.id}
              onClick={() => setSelectedBankId(b.id)}
              className={`p-4 rounded-2xl border bg-slate-900 cursor-pointer transition space-y-2 ${
                selectedBankId === b.id ? 'border-emerald-500/80 ring-1 ring-emerald-500/30' : editingBankId === b.id ? 'border-sky-500' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-white text-sm">{b.bank}</strong>
                    {b.alias && <span className="text-[10px] text-slate-400">({b.alias})</span>}
                    {b.isDefault && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center gap-1">
                        <Star className="w-2.5 h-2.5" /> Principal
                      </span>
                    )}
                    {!b.active && <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">Inactiva</span>}
                  </div>
                  <div className="font-mono text-slate-300">{b.accountNumber} · {b.accountType} ({b.currency})</div>
                  <div className="text-[11px] text-slate-500">{b.holder}</div>
                </div>
                <div className="flex gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => startEditBank(b)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">Editar</button>
                  <button type="button" onClick={() => handleDeleteBank(b.id)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono">
                <div>
                  <span className="text-slate-500 block font-sans text-[10px]">Saldo actual</span>
                  <span className="text-emerald-400 font-bold">{fmtMoney(b.currentBalanceDop, b.currency)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-sans text-[10px]">Entradas</span>
                  <span className="text-sky-300">+{fmtMoney(b.totalInDop, b.currency)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-sans text-[10px]">Salidas ({b.txCount || 0} mov.)</span>
                  <span className="text-rose-300">-{fmtMoney(b.totalOutDop, b.currency)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSaveBank} className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2">
            {editingBankId ? 'Editar cuenta bancaria' : 'Registrar cuenta bancaria (ej. Qik, Banreservas)'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400">Banco *</span>
              <input required value={bankForm.bank} onChange={(e) => setBankForm({ ...bankForm, bank: e.target.value })} placeholder="Qik / Banreservas / Popular / BHD" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Alias interno</span>
              <input value={bankForm.alias} onChange={(e) => setBankForm({ ...bankForm, alias: e.target.value })} placeholder="Operaciones EWB" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-slate-400">Titular *</span>
              <input required value={bankForm.holder} onChange={(e) => setBankForm({ ...bankForm, holder: e.target.value })} placeholder="Nombre del titular o empresa" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Número de cuenta *</span>
              <input required value={bankForm.accountNumber} onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Saldo inicial de apertura (opcional)</span>
              <input type="number" step="0.01" value={bankForm.initialBalance} onChange={(e) => setBankForm({ ...bankForm, initialBalance: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Tipo</span>
              <select value={bankForm.accountType} onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white">
                <option value="Cuenta de Ahorros">Cuenta de Ahorros</option>
                <option value="Cuenta Corriente">Cuenta Corriente</option>
                <option value="Cuenta Empresarial">Cuenta Empresarial</option>
                <option value="Cuenta Digital">Cuenta Digital</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Moneda</span>
              <select value={bankForm.currency} onChange={(e) => setBankForm({ ...bankForm, currency: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white">
                <option value="DOP">DOP</option>
                <option value="USD">USD</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input type="checkbox" checked={bankForm.active} onChange={(e) => setBankForm({ ...bankForm, active: e.target.checked })} />
              Visible en Portal para transferencias
            </label>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input type="checkbox" checked={bankForm.isDefault} onChange={(e) => setBankForm({ ...bankForm, isDefault: e.target.checked })} />
              Cuenta principal por defecto
            </label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-2 disabled:opacity-50">
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : editingBankId ? 'Guardar cambios' : 'Crear cuenta'}
            </button>
            {editingBankId && (
              <button type="button" onClick={() => { setEditingBankId(null); setBankForm(EMPTY_BANK); }} className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300">
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {selectedBankId && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-bold text-white text-sm">
              Movimientos de {bankDetail.bank?.bank || 'cuenta'} {bankDetail.bank?.alias ? `(${bankDetail.bank.alias})` : ''}
            </h3>
            {bankDetail.bank && (
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Inicial: {fmtMoney(bankDetail.bank.initialBalance, bankDetail.bank.currency)} · Entradas: +{fmtMoney(bankDetail.bank.totalInDop, bankDetail.bank.currency)} · Salidas: -{fmtMoney(bankDetail.bank.totalOutDop, bankDetail.bank.currency)} · <b className="text-emerald-400">Saldo vivo: {fmtMoney(bankDetail.bank.currentBalanceDop, bankDetail.bank.currency)}</b>
              </p>
            )}
          </div>

          <form onSubmit={handleAddTx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-950 p-3 rounded-xl border border-slate-800">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-[10px] text-slate-400">Tipo</span>
              <select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white">
                <option value="INGRESO">INGRESO (+)</option>
                <option value="EGRESO">EGRESO (-)</option>
              </select>
            </label>
            <label className="sm:col-span-2 space-y-1">
              <span className="text-[10px] text-slate-400">Monto</span>
              <input required type="number" step="0.01" min="0.01" value={txForm.amountDop} onChange={(e) => setTxForm({ ...txForm, amountDop: e.target.value })} placeholder="5000" className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono" />
            </label>
            <label className="sm:col-span-3 space-y-1">
              <span className="text-[10px] text-slate-400">Concepto</span>
              <input required value={txForm.concept} onChange={(e) => setTxForm({ ...txForm, concept: e.target.value })} placeholder="Pago cliente / Hosting / Retiro" className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white" />
            </label>
            <label className="sm:col-span-2 space-y-1">
              <span className="text-[10px] text-slate-400">Referencia</span>
              <input value={txForm.reference} onChange={(e) => setTxForm({ ...txForm, reference: e.target.value })} placeholder="Ref. bancaria" className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono" />
            </label>
            <label className="sm:col-span-1 space-y-1">
              <span className="text-[10px] text-slate-400">Código</span>
              <input value={txForm.paymentCode} onChange={(e) => setTxForm({ ...txForm, paymentCode: e.target.value })} placeholder="EWB-" className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono" />
            </label>
            <button type="submit" disabled={saving} className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold">
              Registrar
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-2">Fecha</th>
                  <th className="pr-2">Tipo</th>
                  <th className="pr-2">Concepto</th>
                  <th className="pr-2">Ref. / Código</th>
                  <th className="pr-2">Origen</th>
                  <th className="pr-2 text-right">Monto</th>
                  <th className="text-right"></th>
                </tr>
              </thead>
              <tbody>
                {bankDetail.transactions.length === 0 && (
                  <tr><td colSpan={7} className="py-4 text-center text-slate-500">Sin movimientos aún en esta cuenta.</td></tr>
                )}
                {bankDetail.transactions.map((t) => (
                  <tr key={t.id} className="border-t border-slate-800/70">
                    <td className="py-2 pr-2 whitespace-nowrap text-slate-400">{new Date(t.createdAt).toLocaleString('es-DO')}</td>
                    <td className="pr-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[10px] ${t.type === 'EGRESO' ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                        {t.type === 'EGRESO' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownLeft className="w-3 h-3" />}
                        {t.type}
                      </span>
                    </td>
                    <td className="pr-2 text-slate-100">
                      {t.concept}
                      {t.client?.name && <span className="text-slate-400 ml-1">({t.client.name})</span>}
                    </td>
                    <td className="pr-2 font-mono text-slate-300">
                      {t.reference || '—'}
                      {t.paymentCode && <div className="text-[10px] text-sky-400">{t.paymentCode}</div>}
                    </td>
                    <td className="pr-2">
                      {t.paymentRecordId ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300"><Lock className="w-3 h-3" /> Libro Teseo</span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Manual ({t.createdBy || 'Admin'})</span>
                      )}
                    </td>
                    <td className={`pr-2 text-right font-mono font-bold whitespace-nowrap ${t.type === 'EGRESO' ? 'text-rose-300' : 'text-emerald-400'}`}>
                      {t.type === 'EGRESO' ? '-' : '+'}{fmtMoney(t.amountDop, bankDetail.bank?.currency || 'DOP')}
                    </td>
                    <td className="text-right">
                      {!t.paymentRecordId && (
                        <button type="button" onClick={() => handleDeleteTx(t.id)} className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-300" title="Eliminar movimiento manual">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {transferOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form onSubmit={handleTransfer} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Transferencia Interna entre Cuentas</h3>
              <button type="button" onClick={() => setTransferOpen(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-slate-400">Cuenta Origen</span>
                <select required value={trf.fromBankId} onChange={(e) => setTrf({ ...trf, fromBankId: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white">
                  {banks.map((b) => <option key={b.id} value={b.id}>{b.bank} ({b.currency}) — {fmtMoney(b.currentBalanceDop, b.currency)}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400">Cuenta Destino</span>
                <select required value={trf.toBankId} onChange={(e) => setTrf({ ...trf, toBankId: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white">
                  {banks.map((b) => <option key={b.id} value={b.id}>{b.bank} ({b.currency}) — {fmtMoney(b.currentBalanceDop, b.currency)}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400">Monto *</span>
                <input required type="number" step="0.01" min="0.01" value={trf.amountDop} onChange={(e) => setTrf({ ...trf, amountDop: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400">Concepto</span>
                <input value={trf.concept} onChange={(e) => setTrf({ ...trf, concept: e.target.value })} placeholder="Ej. Fondeo operativo" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400">Referencia (opcional)</span>
                <input value={trf.reference} onChange={(e) => setTrf({ ...trf, reference: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono" />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setTransferOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">Cancelar</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold">Ejecutar Transferencia</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default TeseoBancosPanel;