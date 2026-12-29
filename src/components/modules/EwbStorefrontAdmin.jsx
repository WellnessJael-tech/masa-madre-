// src/components/modules/EwbStorefrontAdmin.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Store, Megaphone, Plus, Save, Trash2, RefreshCw,
  CheckCircle2, AlertTriangle, Upload, X, Sparkles, Landmark
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';
import { titaniumApi } from '../../services/titaniumApi';

const EMPTY_PLAN = {
  code: '', name: '', badge: '', popular: false, points: 10, monthlyDop: 6500,
  storageGb: '', concurrentUsers: '', description: '', coversText: '', notCoveredText: '',
  active: true, sortOrder: 0, kind: 'plan', priceLabel: '', period: 'mes', conditions: '',
  category: '', summary: '', longDescription: '', icon: '', color: '',
};

const DEFAULT_NOTICE_TITLE = 'Meta en Instagram · Sorteo de 4 Cupos Gratuitos';
const DEFAULT_NOTICE_BODY = 'Si en Instagram superamos los 1,000 seguidores antes de que acabe enero de 2027, sortearemos 4 cupos de empresa para un servicio completamente gratuito.';

const toLines = (arr) => (Array.isArray(arr) ? arr.join('\n') : '');
const fromLines = (text) => String(text || '').split('\n').map((x) => x.trim()).filter(Boolean);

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
        const max = 240;
        const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * scale));
        const h = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        let url = canvas.toDataURL('image/webp', 0.88);
        if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png');
        if (url.length > 55000) url = canvas.toDataURL('image/jpeg', 0.78);
        if (url.length > 75000) return reject(new Error('El logo pesa demasiado. Usa una imagen más simple o pega una URL HTTPS.'));
        resolve(url);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function EwbStorefrontAdmin() {
  const { authToken } = useEwbStore();
  const [tab, setTab] = useState('campaign');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [settings, setSettings] = useState({ displayName: '', contactPhone: '', contactEmail: '', instagramHandle: '', instagramUrl: '' });

  const [plans, setPlans] = useState([]);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);

  const [campaign, setCampaign] = useState(null);
  const [reqText, setReqText] = useState('');

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadAll = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        titaniumApi.adminStorefrontPlans(authToken),
        titaniumApi.adminStorefrontCampaign(authToken),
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
    } catch (err) {
      notify('error', err.message || 'No se pudieron cargar los datos del Storefront.');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { titaniumApi.publicStorefrontSettings().then((r) => setSettings((s0) => ({ ...s0, ...(r.settings || {}) }))).catch(() => {}); }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try { const r = await titaniumApi.saveStorefrontSettings(authToken, settings); setSettings((s0) => ({ ...s0, ...r.settings })); notify('ok', 'Ajustes guardados: el sitio los usará de inmediato.'); } catch (err) { notify('error', err.message); }
  };
  const handleImportCatalog = async () => {
    try { const r = await titaniumApi.importEwbCatalog(authToken); notify('ok', `Importación lista: ${r.created} registro(s) nuevos (no se tocó nada existente).`); loadAll(); } catch (err) { notify('error', err.message); }
  };

  const startEditPlan = (p) => {
    setEditingPlanId(p.id);
    setPlanForm({
      code: p.code || '', name: p.name || '', badge: p.badge || '', popular: Boolean(p.popular),
      points: p.points ?? 0, monthlyDop: p.monthlyDop ?? 0, storageGb: p.storageGb || '',
      concurrentUsers: p.concurrentUsers || '', description: p.description || p.desc || '',
      coversText: toLines(p.covers), notCoveredText: toLines(p.notCovered),
      active: p.active !== false, sortOrder: p.sortOrder ?? 0,
      kind: p.kind || 'plan', priceLabel: p.priceLabel || '', period: p.period || 'mes', conditions: p.conditions || '',
      category: p.category || '', summary: p.summary || '', longDescription: p.longDescription || '', icon: p.icon || '', color: p.color || '',
    });
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: planForm.code, name: planForm.name, badge: planForm.badge, popular: planForm.popular,
        points: Number(planForm.points) || 0, monthlyDop: Number(planForm.monthlyDop) || 0,
        storageGb: planForm.storageGb, concurrentUsers: planForm.concurrentUsers,
        description: planForm.description, covers: fromLines(planForm.coversText),
        notCovered: fromLines(planForm.notCoveredText), active: planForm.active,
        sortOrder: Number(planForm.sortOrder) || 0,
        kind: planForm.kind, priceLabel: planForm.priceLabel, period: planForm.period, conditions: planForm.conditions,
        category: planForm.category, summary: planForm.summary, longDescription: planForm.longDescription, icon: planForm.icon, color: planForm.color,
      };
      if (editingPlanId) {
        await titaniumApi.updateStorefrontPlan(authToken, editingPlanId, payload);
        notify('ok', 'Plan actualizado en vivo.');
      } else {
        await titaniumApi.createStorefrontPlan(authToken, payload);
        notify('ok', 'Plan creado en Postgres.');
      }
      setEditingPlanId(null); setPlanForm(EMPTY_PLAN);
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
      notify('ok', 'Logo optimizado. Pulsa "Publicar cambios" para guardarlo en Postgres.');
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
        slots: [...(prev.slots || []), { label: `Cupo #${nextIdx}`, status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' }],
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
      notify('ok', 'Campaña, logos y descuento condicional publicados en vivo.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-100 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Store className="w-5 h-5 text-blue-400" />
            Consola EWB Storefront (Catálogo &amp; Campañas)
          </h1>
          <p className="text-slate-400 mt-0.5">
            Edita la campaña vigente (su porcentaje alimenta el botón de descuento condicional en <b>/planes</b>), los logos de ganadores y los planes públicos.
          </p>
        </div>

        <button type="button" onClick={loadAll} disabled={loading} className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 font-semibold">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sincronizar
        </button>
      </div>

      <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/30 text-slate-300 flex items-center gap-2">
        <Landmark className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>Las <b>cuentas bancarias reales (Qik, Popular, BHD, Banreservas), movimientos y verificación de pagos</b> ahora se gestionan en <b>Contabilidad y Facturación</b>.</span>
      </div>

      {feedback && (
        <div className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 font-semibold ${
          feedback.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'campaign', label: 'Campaña, Logos & Aviso IG', icon: Megaphone },
          { key: 'plans', label: `Catálogo (${plans.length})`, icon: Store },
          { key: 'config', label: 'Contacto & Ajustes', icon: Store },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg border font-semibold flex items-center gap-2 transition ${
              tab === key ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'campaign' && campaign && (
        <form onSubmit={handleSaveCampaign} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <label className="flex items-center gap-2 text-white font-bold cursor-pointer">
              <input type="checkbox" checked={campaign.active} onChange={(e) => setCampaign({ ...campaign, active: e.target.checked })} />
              Campaña ACTIVA en ewbstorefront.com/campana (y botón descuento en /planes)
            </label>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 disabled:opacity-50">
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Publicando...' : 'Publicar cambios'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400">Temporada / Etiqueta (ej. Navidad 2026)</span>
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
              <span className="text-slate-400">Descuento condicional (%) en /planes</span>
              <input type="number" min="0" max="100" value={campaign.discountPct ?? 0} onChange={(e) => setCampaign({ ...campaign, discountPct: e.target.value })} className="w-full bg-slate-950 border border-emerald-500/40 rounded-lg px-3 py-2 text-emerald-300 font-mono font-bold" />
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

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white uppercase tracking-wider text-[11px]">Cupos, Empresas Ganadoras &amp; Logotipos</h3>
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
                        <button type="button" onClick={() => updateSlot(idx, { logoUrl: '' })} className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-rose-600 text-white" title="Quitar logo"><X className="w-3 h-3" /></button>
                      </div>
                    ) : (
                      <div className="h-12 w-24 rounded-lg border border-dashed border-slate-700 flex items-center justify-center text-[10px] text-slate-500 shrink-0">Sin logo</div>
                    )}
                    <input
                      value={slot.logoUrl && slot.logoUrl.startsWith('data:') ? '' : (slot.logoUrl || '')}
                      onChange={(e) => updateSlot(idx, { logoUrl: e.target.value })}
                      placeholder={slot.logoUrl?.startsWith('data:') ? 'Logo cargado (pega URL para reemplazarlo)' : 'URL del logotipo (https://...) o sube imagen'}
                      className="flex-1 min-w-[200px] bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white text-[11px]"
                    />
                    <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" /> Subir logo
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { handleLogoUpload(idx, e.target.files?.[0]); e.target.value = ''; }} />
                    </label>
                    <input value={slot.note || ''} onChange={(e) => updateSlot(idx, { note: e.target.value })} placeholder="Nota corta (opcional)" className="w-48 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white text-[11px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {tab === 'config' && (
        <form onSubmit={handleSaveSettings} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 max-w-2xl">
          <h2 className="font-bold text-white text-sm border-b border-slate-800 pb-2">Datos de contacto globales</h2>
          {[['displayName', 'Nombre visible'], ['contactPhone', 'Teléfono / WhatsApp oficial (con código de país)'], ['contactEmail', 'Correo'], ['instagramHandle', 'Instagram (@usuario)'], ['instagramUrl', 'URL de Instagram']].map(([k, label]) => (
            <label key={k} className="space-y-1 block"><span className="text-slate-400">{label}</span><input value={settings[k] || ''} onChange={(e) => setSettings({ ...settings, [k]: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">Guardar ajustes</button>
            <button type="button" onClick={handleImportCatalog} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold" title="Solo agrega lo que falte; nunca sobrescribe">Importar catálogo EWB faltante</button>
          </div>
        </form>
      )}

      {tab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-200 uppercase tracking-wider text-[11px]">Catálogo en ewbstorefront.com (planes, productos y servicios)</h2>
              <button type="button" onClick={() => { setEditingPlanId(null); setPlanForm(EMPTY_PLAN); }} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 flex items-center gap-1 hover:border-blue-500">
                <Plus className="w-3 h-3" /> Nuevo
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
                  <div className="font-mono text-emerald-400 font-bold"><span className="mr-2 px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] uppercase">{p.kind || 'plan'}</span>{p.priceLabel || `RD$ ${Number(p.monthlyDop).toLocaleString('es-DO')} / ${p.period || 'mes'}`} · orden {p.sortOrder}</div>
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
              <label className="space-y-1"><span className="text-slate-400">Almacenamiento / tráfico</span><input value={planForm.storageGb} onChange={(e) => setPlanForm({ ...planForm, storageGb: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Usuarios simultáneos</span><input value={planForm.concurrentUsers} onChange={(e) => setPlanForm({ ...planForm, concurrentUsers: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Tipo</span><select value={planForm.kind} onChange={(e) => setPlanForm({ ...planForm, kind: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"><option value="plan">Plan (mensualidad)</option><option value="producto">Producto</option><option value="servicio">Servicio</option></select></label>
              <label className="space-y-1"><span className="text-slate-400">Etiqueta de precio (vacío = mostrar RD$)</span><input value={planForm.priceLabel} onChange={(e) => setPlanForm({ ...planForm, priceLabel: e.target.value })} placeholder="Cotizar plan" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Periodicidad</span><input value={planForm.period} onChange={(e) => setPlanForm({ ...planForm, period: e.target.value })} placeholder="mes / año / único" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
            </div>
            <label className="space-y-1 block"><span className="text-slate-400">Condiciones visibles al cliente</span><textarea rows={2} value={planForm.conditions} onChange={(e) => setPlanForm({ ...planForm, conditions: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1"><span className="text-slate-400">Categoría</span><input value={planForm.category} onChange={(e) => setPlanForm({ ...planForm, category: e.target.value })} placeholder="Sistemas a medida" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
              <label className="space-y-1"><span className="text-slate-400">Ícono</span><select value={planForm.icon} onChange={(e) => setPlanForm({ ...planForm, icon: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">{['', 'package', 'cpu', 'wrench', 'server', 'shield', 'store', 'cloud', 'layers'].map((i) => <option key={i} value={i}>{i || 'Por defecto'}</option>)}</select></label>
              <label className="space-y-1"><span className="text-slate-400">Color</span><select value={planForm.color} onChange={(e) => setPlanForm({ ...planForm, color: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">{['', 'blue', 'emerald', 'slate'].map((i) => <option key={i} value={i}>{i || 'Por defecto'}</option>)}</select></label>
            </div>
            <label className="space-y-1 block"><span className="text-slate-400">Resumen de 1 línea (tarjeta del catálogo)</span><input maxLength={160} value={planForm.summary} onChange={(e) => setPlanForm({ ...planForm, summary: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
            <label className="space-y-1 block"><span className="text-slate-400">Descripción completa (página de detalle)</span><textarea rows={4} value={planForm.longDescription} onChange={(e) => setPlanForm({ ...planForm, longDescription: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" /></label>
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