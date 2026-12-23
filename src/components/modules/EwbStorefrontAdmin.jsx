// src/components/modules/EwbStorefrontAdmin.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Store, Megaphone, Landmark, Plus, Save, Trash2, RefreshCw,
  CheckCircle2, AlertTriangle, Star, Search, ArrowDownLeft,
  ArrowUpRight, Lock, Upload, X, Receipt, Sparkles
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';
import { titaniumApi } from '../../services/titaniumApi';

const dop = (n, cur = 'DOP') => `${cur === 'USD' ? 'US$' : 'RD$'} ${(Number(n) || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const EMPTY_PLAN = {
  code: '',
  name: '',
  badge: '',
  popular: false,
  points: 10,
  monthlyDop: 6500,
  storageGb: '',
  concurrentUsers: '',
  description: '',
  coversText: '',
  notCoveredText: '',
  active: true,
  sortOrder: 0,
};

const EMPTY_BANK = {
  alias: '',
  bank: '',
  holder: '',
  accountNumber: '',
  accountType: 'Cuenta Corriente',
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

const DEFAULT_NOTICE_TITLE = 'Meta en Instagram · Sorteo de 4 Cupos Gratuitos';
const DEFAULT_NOTICE_BODY = 'Si en Instagram superamos los 1,000 seguidores antes de que acabe el mes de enero, sortearé 4 cupos de empresa para un servicio completamente gratuito.';

function toLines(arr) {
  return Array.isArray(arr) ? arr.join('\n') : '';
}

function fromLines(text) {
  return String(text || '').split('\n').map((x) => x.trim()).filter(Boolean);
}

// Redimensiona logotipos subidos desde el navegador (máx 200×200) para guardar en Postgres sin saturar payloads.
function fileToLogoDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      return reject(new Error('Sube una imagen PNG, JPG, WebP o GIF.'));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const max = 200;
        const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * scale));
        const h = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let url = canvas.toDataURL('image/webp', 0.85);
        if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png');
        if (url.length > 48000) {
          url = canvas.toDataURL('image/jpeg', 0.72);
        }
        if (url.length > 65000) {
          return reject(new Error('El logo pesa demasiado incluso comprimido. Usa una imagen más simple o pega una URL HTTPS.'));
        }
        resolve(url);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function EwbStorefrontAdmin() {
  const { authToken } = useEwbStore();
  const [tab, setTab] = useState('banks');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [plans, setPlans] = useState([]);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);

  const [campaign, setCampaign] = useState(null);
  const [reqText, setReqText] = useState('');

  const [banks, setBanks] = useState([]);
  const [editingBankId, setEditingBankId] = useState(null);
  const [bankForm, setBankForm] = useState(EMPTY_BANK);
  const [selectedBankId, setSelectedBankId] = useState(null);
  const [bankDetail, setBankDetail] = useState({ bank: null, transactions: [], loading: false });
  const [txForm, setTxForm] = useState(EMPTY_TX);

  const [verifyQuery, setVerifyQuery] = useState('');
  const [verifyData, setVerifyData] = useState({ pendingTransfers: [], payments: [], transactions: [], loading: false });
  const [confirmBankByMsg, setConfirmBankByMsg] = useState({});

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadAll = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const [pRes, cRes, bRes] = await Promise.all([
        titaniumApi.adminStorefrontPlans(authToken),
        titaniumApi.adminStorefrontCampaign(authToken),
        titaniumApi.adminBanks(authToken),
      ]);
      setPlans(pRes.plans || []);
      if (cRes.campaign) {
        setCampaign({
          ...cRes.campaign,
          footerNoticeTitle: cRes.campaign.footerNoticeTitle || DEFAULT_NOTICE_TITLE,
          footerNoticeBody: cRes.campaign.footerNoticeBody || DEFAULT_NOTICE_BODY,
          slots: (cRes.campaign.slots || []).map((s) => ({
            ...s,
            winnerName: s.winnerName ?? s.note ?? '',
            logoUrl: s.logoUrl || '',
          })),
        });
        setReqText(toLines(cRes.campaign.requirements));
      }
      const list = bRes.banks || [];
      setBanks(list);
      setSelectedBankId((prev) => (prev && list.some((b) => b.id === prev) ? prev : (list[0]?.id || null)));
    } catch (err) {
      notify('error', err.message || 'No se pudieron cargar los datos del Storefront.');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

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
      notify('error', err.message);
    }
  }, [authToken]);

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
      notify('error', err.message);
    }
  }, [authToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === 'banks' && selectedBankId) loadBankTransactions(selectedBankId);
  }, [tab, selectedBankId, loadBankTransactions]);

  useEffect(() => {
    if (tab === 'verify') loadVerify(verifyQuery);
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── PLANES ──
  const startEditPlan = (p) => {
    setEditingPlanId(p.id);
    setPlanForm({
      code: p.code || '',
      name: p.name || '',
      badge: p.badge || '',
      popular: Boolean(p.popular),
      points: p.points ?? 0,
      monthlyDop: p.monthlyDop ?? 0,
      storageGb: p.storageGb || '',
      concurrentUsers: p.concurrentUsers || '',
      description: p.description || p.desc || '',
      coversText: toLines(p.covers),
      notCoveredText: toLines(p.notCovered),
      active: p.active !== false,
      sortOrder: p.sortOrder ?? 0,
    });
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: planForm.code,
        name: planForm.name,
        badge: planForm.badge,
        popular: planForm.popular,
        points: Number(planForm.points) || 0,
        monthlyDop: Number(planForm.monthlyDop) || 0,
        storageGb: planForm.storageGb,
        concurrentUsers: planForm.concurrentUsers,
        description: planForm.description,
        covers: fromLines(planForm.coversText),
        notCovered: fromLines(planForm.notCoveredText),
        active: planForm.active,
        sortOrder: Number(planForm.sortOrder) || 0,
      };
      if (editingPlanId) {
        await titaniumApi.updateStorefrontPlan(authToken, editingPlanId, payload);
        notify('ok', 'Plan actualizado en vivo.');
      } else {
        await titaniumApi.createStorefrontPlan(authToken, payload);
        notify('ok', 'Plan creado en Postgres.');
      }
      setEditingPlanId(null);
      setPlanForm(EMPTY_PLAN);
      await loadAll();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (id) => {
    if (!window.confirm('¿Eliminar este plan de ewbstorefront.com?')) return;
    try {
      await titaniumApi.deleteStorefrontPlan(authToken, id);
      if (editingPlanId === id) { setEditingPlanId(null); setPlanForm(EMPTY_PLAN); }
      notify('ok', 'Plan eliminado.');
      await loadAll();
    } catch (err) {
      notify('error', err.message);
    }
  };

  // ── CAMPAÑA ──
  const updateSlot = (idx, patch) => {
    setCampaign((prev) => ({
      ...prev,
      slots: prev.slots.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const handleLogoUpload = async (idx, file) => {
    if (!file) return;
    try {
      const dataUrl = await fileToLogoDataUrl(file);
      updateSlot(idx, { logoUrl: dataUrl });
      notify('ok', 'Logo optimizado y listo. Pulsa "Publicar cambios" para guardarlo en Postgres.');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const addSlot = () => {
    setCampaign((prev) => {
      const nextIdx = (prev.slots?.length || 0) + 1;
      return {
        ...prev,
        slotsTotal: nextIdx,
        slots: [
          ...(prev.slots || []),
          { label: `Cupo #${nextIdx}`, status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
        ],
      };
    });
  };

  const removeSlot = (idx) => {
    setCampaign((prev) => ({ ...prev, slots: prev.slots.filter((_, i) => i !== idx) }));
  };

  const handleSaveCampaign = async (e) => {
    e.preventDefault();
    if (!campaign) return;
    setSaving(true);
    try {
      const res = await titaniumApi.saveStorefrontCampaign(authToken, {
        ...campaign,
        requirements: fromLines(reqText),
      });
      setCampaign(res.campaign);
      setReqText(toLines(res.campaign.requirements));
      notify('ok', 'Campaña, logos y aviso de Instagram publicados en vivo.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── BANCOS Y MOVIMIENTOS ──
  const startEditBank = (b) => {
    setEditingBankId(b.id);
    setBankForm({
      alias: b.alias || '',
      bank: b.bank || '',
      holder: b.holder || '',
      accountNumber: b.accountNumber || '',
      accountType: b.accountType || 'Cuenta Corriente',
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
        notify('ok', 'Cuenta bancaria actualizada.');
      } else {
        const res = await titaniumApi.createBank(authToken, payload);
        if (res.bank?.id) setSelectedBankId(res.bank.id);
        notify('ok', 'Cuenta bancaria creada y lista para movimientos.');
      }
      setEditingBankId(null);
      setBankForm(EMPTY_BANK);
      await loadAll();
      if (selectedBankId) await loadBankTransactions(selectedBankId);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBank = async (id) => {
    if (!window.confirm('¿Eliminar esta cuenta bancaria de Teseo?')) return;
    try {
      await titaniumApi.deleteBank(authToken, id);
      if (editingBankId === id) { setEditingBankId(null); setBankForm(EMPTY_BANK); }
      notify('ok', 'Cuenta eliminada.');
      await loadAll();
    } catch (err) {
      notify('error', err.message);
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
      notify('ok', 'Movimiento registrado y saldo actualizado.');
      await Promise.all([loadAll(), loadBankTransactions(selectedBankId)]);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTx = async (txId) => {
    if (!selectedBankId || !window.confirm('¿Eliminar este movimiento manual?')) return;
    try {
      await titaniumApi.deleteBankTransaction(authToken, selectedBankId, txId);
      notify('ok', 'Movimiento eliminado.');
      await Promise.all([loadAll(), loadBankTransactions(selectedBankId)]);
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleConfirmPending = async (t) => {
    if (!t.clientId || !(t.amountDop > 0)) {
      return notify('error', 'La transferencia no tiene cliente o monto válido.');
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
      notify('ok', `Pago ${t.reference || t.transferCode} confirmado y acreditado en ${chosenBankObj?.bank || 'el libro Teseo'}.`);
      await Promise.all([loadAll(), loadVerify(verifyQuery)]);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const totalPortfolio = banks.reduce((sum, b) => sum + (b.currency === 'DOP' ? (Number(b.currentBalanceDop) || 0) : 0), 0);

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Store className="w-5 h-5 text-blue-400" />
            Consola EWB Storefront &amp; Teseo Bancos
          </h1>
          <p className="text-slate-400 mt-0.5">
            Gestiona cuentas bancarias desde cero (Qik, Popular, BHD…), saldos, movimientos, verificación de entradas, planes y campaña en vivo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => { loadAll(); if (tab === 'banks' && selectedBankId) loadBankTransactions(selectedBankId); if (tab === 'verify') loadVerify(verifyQuery); }}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sincronizar
        </button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 font-semibold ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'banks', label: `Bancos & Movimientos (${banks.length})`, icon: Landmark },
          { key: 'verify', label: 'Verificar Pagos / Entradas', icon: Search },
          { key: 'campaign', label: 'Campaña, Logos & Aviso IG', icon: Megaphone },
          { key: 'plans', label: `Planes (${plans.length})`, icon: Store },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg border font-semibold flex items-center gap-2 transition ${
              tab === key
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: BANCOS, SALDOS Y MOVIMIENTOS */}
      {tab === 'banks' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Saldo consolidado (DOP)</div>
              <div className="text-xl font-black text-emerald-400 font-mono mt-1">{dop(totalPortfolio, 'DOP')}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Cuentas registradas</div>
              <div className="text-xl font-black text-white mt-1">{banks.length}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Cuenta activa seleccionada</div>
              <div className="text-sm font-bold text-sky-300 mt-1.5">
                {bankDetail.bank ? `${bankDetail.bank.bank} · ${dop(bankDetail.bank.currentBalanceDop, bankDetail.bank.currency)}` : 'Crea o selecciona una cuenta'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-200 uppercase tracking-wider text-[11px]">Cuentas en Postgres (Teseo)</h2>
                <button
                  type="button"
                  onClick={() => { setEditingBankId(null); setBankForm(EMPTY_BANK); }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 flex items-center gap-1 hover:border-blue-500"
                >
                  <Plus className="w-3 h-3" /> Nueva cuenta
                </button>
              </div>

              {banks.length === 0 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  Inicia desde cero agregando tu primera cuenta (por ejemplo <b>Qik</b>, Banreservas, Popular o BHD) en el formulario de la derecha.
                </div>
              )}

              {banks.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBankId(b.id)}
                  className={`p-4 rounded-xl border bg-slate-900 cursor-pointer transition space-y-2 ${
                    selectedBankId === b.id ? 'border-emerald-500/80 ring-1 ring-emerald-500/30' : editingBankId === b.id ? 'border-blue-500' : 'border-slate-800 hover:border-slate-700'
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
                      <button type="button" onClick={() => startEditBank(b)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">Editar</button>
                      <button type="button" onClick={() => handleDeleteBank(b.id)} className="p-1.5 rounded bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono">
                    <div>
                      <span className="text-slate-500 block font-sans text-[10px]">Saldo actual</span>
                      <span className="text-emerald-400 font-bold">{dop(b.currentBalanceDop, b.currency)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block font-sans text-[10px]">Entradas</span>
                      <span className="text-sky-300">+{dop(b.totalInDop, b.currency)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block font-sans text-[10px]">Salidas ({b.txCount || 0} mov.)</span>
                      <span className="text-rose-300">-{dop(b.totalOutDop, b.currency)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSaveBank} className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="font-bold text-white text-sm border-b border-slate-800 pb-2">
                {editingBankId ? 'Editar cuenta bancaria' : 'Agregar cuenta bancaria (ej. Qik)'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400">Banco</span>
                  <input required value={bankForm.bank} onChange={(e) => setBankForm({ ...bankForm, bank: e.target.value })} placeholder="Qik / Banreservas / Popular / BHD" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Alias interno</span>
                  <input value={bankForm.alias} onChange={(e) => setBankForm({ ...bankForm, alias: e.target.value })} placeholder="Operaciones RD" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-slate-400">Titular</span>
                  <input required value={bankForm.holder} onChange={(e) => setBankForm({ ...bankForm, holder: e.target.value })} placeholder="Tu nombre o razón social" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Número de cuenta</span>
                  <input required value={bankForm.accountNumber} onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Saldo inicial</span>
                  <input type="number" step="0.01" value={bankForm.initialBalance} onChange={(e) => setBankForm({ ...bankForm, initialBalance: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Tipo</span>
                  <select value={bankForm.accountType} onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    <option value="Cuenta de Ahorros">Cuenta de Ahorros</option>
                    <option value="Cuenta Corriente">Cuenta Corriente</option>
                    <option value="Cuenta Empresarial">Cuenta Empresarial</option>
                    <option value="Cuenta Digital">Cuenta Digital</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Moneda</span>
                  <select value={bankForm.currency} onChange={(e) => setBankForm({ ...bankForm, currency: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    <option value="DOP">DOP</option>
                    <option value="USD">USD</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={bankForm.active} onChange={(e) => setBankForm({ ...bankForm, active: e.target.checked })} />
                  Activa para pagos en Portal
                </label>
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={bankForm.isDefault} onChange={(e) => setBankForm({ ...bankForm, isDefault: e.target.checked })} />
                  Cuenta principal por defecto
                </label>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 disabled:opacity-50">
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Guardando...' : editingBankId ? 'Guardar cuenta' : 'Crear cuenta'}
                </button>
                {editingBankId && (
                  <button type="button" onClick={() => { setEditingBankId(null); setBankForm(EMPTY_BANK); }} className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300">
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>

          {selectedBankId && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-white text-sm">
                    Movimientos de {bankDetail.bank?.bank || 'cuenta'} {bankDetail.bank?.alias ? `(${bankDetail.bank.alias})` : ''}
                  </h3>
                  {bankDetail.bank && (
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      Inicial: {dop(bankDetail.bank.initialBalance, bankDetail.bank.currency)} · Entradas: +{dop(bankDetail.bank.totalInDop, bankDetail.bank.currency)} · Salidas: -{dop(bankDetail.bank.totalOutDop, bankDetail.bank.currency)} · <b className="text-emerald-400">Saldo vivo: {dop(bankDetail.bank.currentBalanceDop, bankDetail.bank.currency)}</b>
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleAddTx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-950 p-3 rounded-lg border border-slate-800">
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-[10px] text-slate-400">Tipo</span>
                  <select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-white">
                    <option value="INGRESO">INGRESO (+)</option>
                    <option value="EGRESO">EGRESO (-)</option>
                  </select>
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-[10px] text-slate-400">Monto</span>
                  <input required type="number" step="0.01" min="0.01" value={txForm.amountDop} onChange={(e) => setTxForm({ ...txForm, amountDop: e.target.value })} placeholder="5000" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-white font-mono" />
                </label>
                <label className="sm:col-span-3 space-y-1">
                  <span className="text-[10px] text-slate-400">Concepto</span>
                  <input required value={txForm.concept} onChange={(e) => setTxForm({ ...txForm, concept: e.target.value })} placeholder="Depósito cliente / Pago hosting" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-white" />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-[10px] text-slate-400">Referencia</span>
                  <input value={txForm.reference} onChange={(e) => setTxForm({ ...txForm, reference: e.target.value })} placeholder="Ref. bancaria" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-white font-mono" />
                </label>
                <label className="sm:col-span-1 space-y-1">
                  <span className="text-[10px] text-slate-400">Código</span>
                  <input value={txForm.paymentCode} onChange={(e) => setTxForm({ ...txForm, paymentCode: e.target.value })} placeholder="EWB-" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-white font-mono" />
                </label>
                <button type="submit" disabled={saving} className="sm:col-span-2 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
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
                          {t.type === 'EGRESO' ? '-' : '+'}{dop(t.amountDop, bankDetail.bank?.currency || 'DOP')}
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
        </div>
      )}

      {/* TAB 2: VERIFICADOR DE PAGOS Y ENTRADAS */}
      {tab === 'verify' && (
        <div className="space-y-5">
          <form onSubmit={(e) => { e.preventDefault(); loadVerify(verifyQuery); }} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap gap-2 items-center">
            <Search className="w-4 h-4 text-sky-400 shrink-0" />
            <input
              value={verifyQuery}
              onChange={(e) => setVerifyQuery(e.target.value)}
              placeholder="Busca por código EWB-XXXXX, referencia bancaria, ID de pago, hash SHA-256 o cliente..."
              className="flex-1 min-w-[240px] bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
            />
            <button type="submit" disabled={verifyData.loading} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">
              {verifyData.loading ? 'Buscando...' : 'Verificar'}
            </button>
            {verifyQuery && (
              <button type="button" onClick={() => { setVerifyQuery(''); loadVerify(''); }} className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300">
                Limpiar
              </button>
            )}
          </form>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Receipt className="w-4 h-4 text-amber-400" />
              Transferencias pendientes por confirmar ({verifyData.pendingTransfers.length})
            </h3>
            {verifyData.pendingTransfers.length === 0 ? (
              <p className="text-slate-500">Sin transferencias pendientes que coincidan.</p>
            ) : (
              <div className="space-y-2">
                {verifyData.pendingTransfers.map((t) => {
                  const chosen = confirmBankByMsg[t.id] ?? t.bankAccountId ?? banks.find((b) => b.isDefault)?.id ?? banks[0]?.id ?? '';
                  return (
                    <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-white">{t.clientName}</strong>
                          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-mono text-[10px] font-bold">{t.transferCode}</span>
                          <span className="font-mono text-emerald-400 font-bold">{dop(t.amountDop)}</span>
                          <span className="text-slate-400">({t.months} mes/es)</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-300">
                          Ref: <b>{t.reference || '—'}</b> · Banco: {t.bank || '—'} {t.periodTo ? `· Hasta ${t.periodTo}` : ''}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">ID solicitud: {t.id} · {new Date(t.createdAt).toLocaleString('es-DO')}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {banks.length > 0 && (
                          <select
                            value={chosen}
                            onChange={(e) => setConfirmBankByMsg((m) => ({ ...m, [t.id]: e.target.value }))}
                            className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white text-[11px]"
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
                          className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                        >
                          Confirmar y acreditar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <h3 className="font-bold text-white text-sm">Pagos confirmados en libro Teseo ({verifyData.payments.length})</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {verifyData.payments.length === 0 && <p className="text-slate-500">Sin pagos confirmados que coincidan.</p>}
                {verifyData.payments.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-white">{p.clientName}</strong>
                      <span className="font-mono font-bold text-emerald-400">{dop(p.amountDop)}</span>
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

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <h3 className="font-bold text-white text-sm">Entradas/Salidas bancarias coincidentes ({verifyData.transactions.length})</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {verifyData.transactions.length === 0 && <p className="text-slate-500">Sin movimientos bancarios que coincidan.</p>}
                {verifyData.transactions.map((t) => (
                  <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-white">{t.bankAccount?.bank || 'Banco'} · {t.concept}</strong>
                      <span className={`font-mono font-bold ${t.type === 'EGRESO' ? 'text-rose-300' : 'text-emerald-400'}`}>
                        {t.type === 'EGRESO' ? '-' : '+'}{dop(t.amountDop, t.bankAccount?.currency || 'DOP')}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300">
                      Ref: {t.reference || '—'} · Código: {t.paymentCode || '—'} · {new Date(t.createdAt).toLocaleString('es-DO')}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">ID mov.: {t.id}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CAMPAÑA, CUPOS, LOGOTIPOS Y AVISO INSTAGRAM */}
      {tab === 'campaign' && campaign && (
        <form onSubmit={handleSaveCampaign} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <label className="flex items-center gap-2 text-white font-bold cursor-pointer">
              <input type="checkbox" checked={campaign.active} onChange={(e) => setCampaign({ ...campaign, active: e.target.checked })} />
              Campaña ACTIVA en ewbstorefront.com/campana
            </label>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 disabled:opacity-50">
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Publicando...' : 'Publicar cambios'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400">Etiqueta superior (ej. Edición Limitada)</span>
              <input value={campaign.subtitle || ''} onChange={(e) => setCampaign({ ...campaign, subtitle: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Cupos directos totales</span>
              <input type="number" min="0" value={campaign.slotsTotal ?? 0} onChange={(e) => setCampaign({ ...campaign, slotsTotal: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Cupos disponibles</span>
              <input type="number" min="0" value={campaign.slotsRemaining ?? 0} onChange={(e) => setCampaign({ ...campaign, slotsRemaining: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Descuento general (%)</span>
              <input type="number" min="0" max="100" value={campaign.discountPct ?? 0} onChange={(e) => setCampaign({ ...campaign, discountPct: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-slate-400">Título principal de la campaña</span>
              <input value={campaign.title || ''} onChange={(e) => setCampaign({ ...campaign, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Título sección de cupos</span>
              <input value={campaign.slotsSectionTitle || ''} onChange={(e) => setCampaign({ ...campaign, slotsSectionTitle: e.target.value })} placeholder="Estado en Vivo de los Cupos Directos:" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Cupos extra en sorteo</span>
              <input type="number" min="0" value={campaign.giveawaySlots ?? 0} onChange={(e) => setCampaign({ ...campaign, giveawaySlots: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-slate-400">Resumen de oferta</span>
              <input value={campaign.offerText || ''} onChange={(e) => setCampaign({ ...campaign, offerText: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Texto botón principal</span>
              <input value={campaign.ctaPrimaryLabel || ''} onChange={(e) => setCampaign({ ...campaign, ctaPrimaryLabel: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Texto botón secundario</span>
              <input value={campaign.ctaSecondaryLabel || ''} onChange={(e) => setCampaign({ ...campaign, ctaSecondaryLabel: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-slate-400">Descripción principal</span>
            <textarea rows={2} value={campaign.description || ''} onChange={(e) => setCampaign({ ...campaign, description: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-slate-400">Etiqueta del bloque de sorteo</span>
              <input value={campaign.giveawayBadge || ''} onChange={(e) => setCampaign({ ...campaign, giveawayBadge: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1 block">
              <span className="text-slate-400">Título del bloque de sorteo</span>
              <input value={campaign.giveawayTitle || ''} onChange={(e) => setCampaign({ ...campaign, giveawayTitle: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1 block">
              <span className="text-slate-400">Texto del bloque de sorteo</span>
              <input value={campaign.giveawayBody || ''} onChange={(e) => setCampaign({ ...campaign, giveawayBody: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-slate-400">Requisitos (1 por línea)</span>
              <textarea rows={3} value={reqText} onChange={(e) => setReqText(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
            <label className="space-y-1 block">
              <span className="text-slate-400">Aviso legal</span>
              <textarea rows={3} value={campaign.legalDisclaimer || ''} onChange={(e) => setCampaign({ ...campaign, legalDisclaimer: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
          </div>

          {/* Aviso inferior Instagram */}
          <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-emerald-300 flex items-center gap-2 uppercase tracking-wider text-[11px]">
                <Sparkles className="w-3.5 h-3.5" /> Aviso Inferior de Campaña (Meta de Instagram)
              </h3>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input type="checkbox" checked={campaign.footerNoticeActive !== false} onChange={(e) => setCampaign({ ...campaign, footerNoticeActive: e.target.checked })} />
                Mostrar aviso abajo
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400">Título del aviso</span>
                <input value={campaign.footerNoticeTitle || ''} onChange={(e) => setCampaign({ ...campaign, footerNoticeTitle: e.target.value })} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Usuario Instagram (@…)</span>
                <input value={campaign.instagramHandle || ''} onChange={(e) => setCampaign({ ...campaign, instagramHandle: e.target.value })} placeholder="@tuempresa" className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">URL de Instagram (opcional)</span>
                <input value={campaign.instagramUrl || ''} onChange={(e) => setCampaign({ ...campaign, instagramUrl: e.target.value })} placeholder="https://instagram.com/..." className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-slate-400">Texto del aviso inferior</span>
              <textarea rows={2} value={campaign.footerNoticeBody || ''} onChange={(e) => setCampaign({ ...campaign, footerNoticeBody: e.target.value })} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white" />
            </label>
          </div>

          {/* Cupos y logotipos */}
          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white uppercase tracking-wider text-[11px]">
                Cupos, Empresas Ganadoras &amp; Logotipos
              </h3>
              <button type="button" onClick={addSlot} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1">
                <Plus className="w-3 h-3" /> Añadir cupo
              </button>
            </div>

            <div className="space-y-3">
              {(campaign.slots || []).map((slot, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <input value={slot.label} onChange={(e) => updateSlot(idx, { label: e.target.value })} placeholder="Nombre del cupo" className="md:col-span-2 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white" />
                    <input value={slot.status} onChange={(e) => updateSlot(idx, { status: e.target.value })} placeholder="Estado" className="md:col-span-2 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white" />
                    <input value={slot.winnerName ?? ''} onChange={(e) => updateSlot(idx, { winnerName: e.target.value })} placeholder="Empresa ganadora (ej. MUDOM)" className="md:col-span-3 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white" />
                    <select value={slot.badgeStyle || 'none'} onChange={(e) => updateSlot(idx, { badgeStyle: e.target.value })} className="md:col-span-2 bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-white">
                      <option value="none">Sin borde</option>
                      <option value="founder">Fundador</option>
                      <option value="gold">Dorado</option>
                      <option value="prismatic">Prismático</option>
                    </select>
                    <label className="md:col-span-2 flex items-center gap-1.5 text-slate-300 cursor-pointer">
                      <input type="checkbox" checked={Boolean(slot.open)} onChange={(e) => updateSlot(idx, { open: e.target.checked })} />
                      Disponible
                    </label>
                    <button type="button" onClick={() => removeSlot(idx)} className="md:col-span-1 p-1.5 rounded bg-slate-900 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300 justify-self-end">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {slot.logoUrl ? (
                      <div className="relative h-12 w-24 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                        <img src={slot.logoUrl} alt={slot.winnerName || slot.label} className="max-h-full max-w-full object-contain" />
                        <button type="button" onClick={() => updateSlot(idx, { logoUrl: '' })} className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-rose-600 text-white" title="Quitar logo">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="h-12 w-24 rounded-lg border border-dashed border-slate-700 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
                        Sin logo
                      </div>
                    )}
                    <input
                      value={slot.logoUrl && slot.logoUrl.startsWith('data:') ? '' : (slot.logoUrl || '')}
                      onChange={(e) => updateSlot(idx, { logoUrl: e.target.value })}
                      placeholder={slot.logoUrl?.startsWith('data:') ? 'Logo cargado (o pega una URL para reemplazarlo)' : 'URL del logotipo (https://...) o sube una imagen'}
                      className="flex-1 min-w-[200px] bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white text-[11px]"
                    />
                    <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      Subir logo
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { handleLogoUpload(idx, e.target.files?.[0]); e.target.value = ''; }} />
                    </label>
                    <input
                      value={slot.note || ''}
                      onChange={(e) => updateSlot(idx, { note: e.target.value })}
                      placeholder="Nota corta (opcional)"
                      className="w-48 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white text-[11px]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: PLANES */}
      {tab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-200 uppercase tracking-wider text-[11px]">Planes registrados</h2>
              <button type="button" onClick={() => { setEditingPlanId(null); setPlanForm(EMPTY_PLAN); }} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 flex items-center gap-1 hover:border-blue-500">
                <Plus className="w-3 h-3" /> Nuevo plan
              </button>
            </div>
            {plans.length === 0 && <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-400">No hay planes cargados aún.</div>}
            {plans.map((p) => (
              <div key={p.id} className={`p-4 rounded-xl border bg-slate-900/90 flex items-start justify-between gap-3 ${editingPlanId === p.id ? 'border-blue-500' : 'border-slate-800'}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-white text-sm">{p.name}</strong>
                    {p.popular && <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-bold">Destacado</span>}
                    {!p.active && <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-bold">Oculto</span>}
                  </div>
                  <div className="font-mono text-emerald-400 font-bold">RD$ {Number(p.monthlyDop).toLocaleString('es-DO')} / mes · {p.points} pts · orden {p.sortOrder}</div>
                  <div className="text-[11px] text-slate-400">{p.storageGb} · {p.concurrentUsers}</div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button type="button" onClick={() => startEditPlan(p)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">Editar</button>
                  <button type="button" onClick={() => handleDeletePlan(p.id)} className="p-1.5 rounded bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300" title="Eliminar plan"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSavePlan} className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="font-bold text-white text-sm border-b border-slate-800 pb-2">{editingPlanId ? 'Editar plan seleccionado' : 'Crear nuevo plan'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1"><span className="text-slate-400">Código único (slug)</span><input required value={planForm.code} onChange={(e) => setPlanForm({ ...planForm, code: e.target.value })} placeholder="esencial" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Nombre comercial</span><input required value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Plan Esencial Cloud" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Mensualidad (RD$)</span><input required type="number" min="0" value={planForm.monthlyDop} onChange={(e) => setPlanForm({ ...planForm, monthlyDop: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" /></label>
              <label className="space-y-1"><span className="text-slate-400">Puntos/mes</span><input type="number" min="0" value={planForm.points} onChange={(e) => setPlanForm({ ...planForm, points: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" /></label>
              <label className="space-y-1"><span className="text-slate-400">Etiqueta superior (badge)</span><input value={planForm.badge} onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })} placeholder="Más Solicitado" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Orden</span><input type="number" value={planForm.sortOrder} onChange={(e) => setPlanForm({ ...planForm, sortOrder: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" /></label>
              <label className="space-y-1"><span className="text-slate-400">Almacenamiento / tráfico</span><input value={planForm.storageGb} onChange={(e) => setPlanForm({ ...planForm, storageGb: e.target.value })} placeholder="15 GB NVMe / 100 GB Tráfico" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Usuarios simultáneos</span><input value={planForm.concurrentUsers} onChange={(e) => setPlanForm({ ...planForm, concurrentUsers: e.target.value })} placeholder="Hasta 150 usuarios" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
            </div>
            <label className="space-y-1 block"><span className="text-slate-400">Descripción corta</span><textarea rows={2} value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block"><span className="text-slate-400">Incluye (1 por línea)</span><textarea rows={4} value={planForm.coversText} onChange={(e) => setPlanForm({ ...planForm, coversText: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1 block"><span className="text-slate-400">No cubre (1 por línea)</span><textarea rows={4} value={planForm.notCoveredText} onChange={(e) => setPlanForm({ ...planForm, notCoveredText: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer"><input type="checkbox" checked={planForm.popular} onChange={(e) => setPlanForm({ ...planForm, popular: e.target.checked })} /> Marcar como más solicitado</label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer"><input type="checkbox" checked={planForm.active} onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })} /> Visible en ewbstorefront.com</label>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 disabled:opacity-50"><Save className="w-3.5 h-3.5" />{saving ? 'Guardando...' : editingPlanId ? 'Guardar cambios' : 'Crear plan'}</button>
              {editingPlanId && <button type="button" onClick={() => { setEditingPlanId(null); setPlanForm(EMPTY_PLAN); }} className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300">Cancelar</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default EwbStorefrontAdmin;