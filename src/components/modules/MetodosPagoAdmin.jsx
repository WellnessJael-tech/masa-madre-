// Métodos de pago modulares (banco / PayPal / enlace de pago / pasarela): activar, editar, agregar.
// Los bancos reales (Qik, etc.) siguen en "Cuentas bancarias"; aquí se decide qué opciones ve el cliente en /portal.
import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { titaniumApi } from '../../services/titaniumApi';

const inputCls = 'w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500';
const TYPES = [['bank', 'Transferencia bancaria'], ['paypal', 'PayPal Business'], ['link', 'Enlace de pago / token'], ['gateway', 'Pasarela']];

export function MetodosPagoAdmin({ authToken, notify }) {
  const [methods, setMethods] = useState([]);
  const [paypalOk, setPaypalOk] = useState(false);
  const [draft, setDraft] = useState({ label: '', type: 'link' });

  const load = useCallback(async () => {
    try { const r = await titaniumApi.adminPaymentMethods(authToken); setMethods(r.methods); setPaypalOk(r.paypalConfigured); } catch (e) { notify?.('error', e.message); }
  }, [authToken, notify]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (authToken) load();
  }, [authToken, load]);

  const patch = (id, data) => setMethods((ms) => ms.map((m) => (m.id === id ? { ...m, ...data } : m)));
  const save = async (m) => {
    try { await titaniumApi.updatePaymentMethod(authToken, m.id, m); notify?.('ok', `Método "${m.label}" guardado.`); load(); } catch (e) { notify?.('error', e.message); }
  };
  const add = async (e) => {
    e.preventDefault();
    try { await titaniumApi.createPaymentMethod(authToken, { ...draft, enabled: false }); setDraft({ label: '', type: 'link' }); load(); } catch (err) { notify?.('error', err.message); }
  };
  const remove = async (m) => {
    if (!window.confirm(`¿Eliminar "${m.label}"?`)) return;
    try { await titaniumApi.deletePaymentMethod(authToken, m.id); load(); } catch (e) { notify?.('error', e.message); }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
      <h3 className="text-sm font-extrabold text-white">Métodos de pago visibles en /portal</h3>
      {!paypalOk && <p className="text-[11px] text-amber-300">PayPal no está configurado en el servidor (PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_DOP_PER_USD): aunque lo actives, no se mostrará.</p>}
      <ul className="space-y-2">
        {methods.map((m) => (
          <li key={m.id} className="rounded-lg border border-slate-800 p-3 space-y-2">
            <div className="grid gap-2 sm:grid-cols-[1fr_160px_auto_auto] items-center">
              <input className={inputCls} value={m.label} onChange={(e) => patch(m.id, { label: e.target.value })} aria-label="Nombre" />
              <select className={inputCls} value={m.type} onChange={(e) => patch(m.id, { type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <label className="flex items-center gap-1.5 text-slate-300"><input type="checkbox" checked={m.enabled} onChange={(e) => patch(m.id, { enabled: e.target.checked })} /> Activo</label>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => save(m)} className="rounded-md border border-sky-500/60 px-2 py-1 text-sky-200 inline-flex items-center gap-1"><Save className="h-3 w-3" /> Guardar</button>
                <button type="button" onClick={() => remove(m)} aria-label="Eliminar" className="text-slate-500 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            <textarea rows={2} className={inputCls} placeholder="Instrucciones para el cliente" value={m.instructions} onChange={(e) => patch(m.id, { instructions: e.target.value })} />
            {m.type === 'link' && <input className={inputCls} placeholder="https://… (enlace de cobro)" value={m.paymentUrl} onChange={(e) => patch(m.id, { paymentUrl: e.target.value })} />}
            {m.type !== 'link' && m.type !== 'paypal' && <input className={inputCls} placeholder="Datos de la cuenta / referencia" value={m.accountInfo} onChange={(e) => patch(m.id, { accountInfo: e.target.value })} />}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input required className={`${inputCls} max-w-xs`} placeholder="Nuevo método (ej. Enlace Qik)" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
        <select className={`${inputCls} max-w-[200px]`} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button type="submit" className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-200 inline-flex items-center gap-1"><Plus className="h-3 w-3" /> Agregar</button>
      </form>
    </div>
  );
}
