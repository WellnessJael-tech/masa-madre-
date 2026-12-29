import React, { useCallback, useEffect, useState } from 'react';
import {
  LogOut, CreditCard, Building, Copy, Check, Clock, Receipt, Lock, MessageCircle,
  CalendarDays, FileText, Send, Inbox, ClipboardList, Video, AlertTriangle,
} from 'lucide-react';
import { titaniumApi } from '@/services/titaniumApi.js';
import { EwbLayout, EwbLink } from '../EwbLayout.jsx';
import { AuthForm } from '../AuthForm.jsx';
import { clearSession, getToken, getUser } from '../session.js';
import { getSiteConfig, getWhatsAppHref } from '../state.js';

const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`;
const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]';
const labelCls = 'block text-xs font-bold text-slate-700 mb-1';
const card = 'bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-sm';

const PILL = {
  green: 'bg-[#10B981]/15 text-[#0B132B]',
  blue: 'bg-[#1D4ED8]/10 text-[#1D4ED8]',
  amber: 'bg-amber-100 text-amber-900',
  red: 'bg-red-100 text-red-800',
  slate: 'bg-slate-100 text-slate-700',
};
const Pill = ({ tone = 'slate', children }) => (
  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${PILL[tone]}`}>{children}</span>
);

const QUOTE_STATUS = {
  NUEVA: ['Recibida', 'blue'],
  EN_PROPUESTA: ['Propuesta en preparación', 'blue'],
  PROYECTO: ['Proyecto en proceso', 'amber'],
  ACTIVA: ['Servicio activo', 'green'],
  RECHAZADA: ['Cerrada', 'slate'],
};
const PAY_STATUS = { CONFIRMADO: ['Pagado', 'green'], POR_VERIFICAR: ['En verificación', 'amber'] };
const PLAN_TONE = { success: 'green', primary: 'blue', neutral: 'slate', accent: 'blue' };

const periodLabel = (ym) => {
  if (!ym) return '—';
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('es-DO', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

function CardBrandLogos() {
  return (
    <div className="flex items-center gap-2 shrink-0" aria-label="Tarjetas aceptadas Visa y Mastercard">
      <span className="h-7 px-2.5 rounded-md bg-white border border-slate-200 inline-flex items-center justify-center">
        <svg className="h-3.5 w-auto" viewBox="0 0 60 20" aria-hidden="true">
          <text x="2" y="16" fill="#1A1F71" fontFamily="Arial, Helvetica, sans-serif" fontWeight="900" fontStyle="italic" fontSize="17" letterSpacing="-0.5">VISA</text>
        </svg>
      </span>
      <span className="h-7 px-2 rounded-md bg-white border border-slate-200 inline-flex items-center justify-center">
        <svg className="h-4 w-auto" viewBox="0 0 36 22" aria-hidden="true">
          <circle cx="13" cy="11" r="9" fill="#EB001B" />
          <circle cx="23" cy="11" r="9" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
      </span>
    </div>
  );
}

function BillingPanel({ token, billing, onChanged }) {
  const [months, setMonths] = useState(billing?.defaultMonths || 1);
  const [quote, setQuote] = useState(null);
  const linkMethods = (billing?.paymentMethods || []).filter((m) => m.type === 'link');
  const hasPayPal = Boolean(billing?.methods?.paypal && (billing?.paymentMethods || []).some((m) => m.type === 'paypal'));
  const [method, setMethod] = useState(billing?.methods?.card ? 'card' : billing?.methods?.transfer === false && hasPayPal ? 'paypal' : 'transfer');
  const [ref, setRef] = useState('');
  const [bankName, setBankName] = useState('');
  const [selectedBankIdx, setSelectedBankIdx] = useState(0);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const cfg = getSiteConfig();

  useEffect(() => {
    if (!billing?.active) return undefined;
    let alive = true;
    titaniumApi
      .portalBillingQuote(token, months)
      .then((q) => { if (alive) { setQuote(q); setMsg((m) => (m?.kind === 'quote' ? null : m)); } })
      .catch((e) => { if (alive) { setQuote(null); setMsg({ kind: 'quote', ok: false, text: e.message }); } });
    return () => { alive = false; };
  }, [token, months, billing]);

  if (!billing?.active) {
    return (
      <div className={`${card} text-center space-y-3`}>
        <h2 className="text-lg font-black text-[#0B132B]">Tu facturación se activa con tu plan</h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Cuando EWB asigne tu plan, aquí verás tus meses pagados, el estado del mes vigente y podrás pagar por tarjeta o transferencia.
        </p>
        <EwbLink to="/cotizar" className="inline-flex px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold">Solicitar cotización</EwbLink>
      </div>
    );
  }

  const bankList = Array.isArray(billing.banks) && billing.banks.length > 0
    ? billing.banks
    : billing.bank?.accountNumber
      ? [billing.bank]
      : cfg.bankAccount?.accountNumber
        ? [cfg.bankAccount]
        : [];
  const safeIdx = Math.min(selectedBankIdx, Math.max(0, bankList.length - 1));
  const activeBank = bankList[safeIdx] || null;
  const copyVal = (key, text) => {
    navigator.clipboard?.writeText(String(text || ''));
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  // Retorno de PayPal (?pago=paypal&token=ORDER): captura y acredita en el servidor.
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const orderId = qs.get('pago') === 'paypal' ? qs.get('token') : null;
    if (!orderId) return;
    titaniumApi.portalPayPalCapture(token, orderId)
      .then(() => { setMsg({ ok: true, text: 'Pago con PayPal recibido. Gracias.' }); onChanged(); })
      .catch((e) => setMsg({ ok: false, text: e.message }));
    window.history.replaceState({}, '', '/portal');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (n) => setMonths(Math.min(billing.maxMonths, Math.max(billing.minMonths, Number(n) || billing.minMonths)));

  async function payPayPal() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await titaniumApi.portalPayPal(token, months);
      window.location.assign(r.url);
    } catch (e) {
      setMsg({ ok: false, text: e.message });
      setBusy(false);
    }
  }

  async function payCard() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await titaniumApi.portalPayCard(token, months);
      window.location.assign(r.url);
    } catch (e) {
      setMsg({ ok: false, text: e.message });
      setBusy(false);
    }
  }

  async function payTransfer(e) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const destLabel = activeBank?.bank || '';
      const originLabel = bankName.trim();
      const combinedBank = originLabel && destLabel
        ? `${originLabel} → ${destLabel}`
        : (originLabel || destLabel);
      await titaniumApi.portalPayTransfer(token, { months, reference: ref, bank: combinedBank.slice(0, 80), bankAccountId: activeBank?.id && activeBank.id !== 'env-default' ? activeBank.id : null });
      setRef('');
      setMsg({ ok: true, text: 'Referencia registrada. EWB la verificará y acreditará tu pago.' });
      onChanged();
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function openReceipt(id) {
    try {
      const html = await titaniumApi.portalReceiptHtml(token, id);
      window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' })), '_blank');
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  const overdue = billing.monthsOverdue > 0;
  return (
    <div className="space-y-6">
      <div className={`${card} flex flex-wrap items-center justify-between gap-4`}>
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-2">
            <Pill tone={PLAN_TONE[billing.client.planColor] || 'blue'}>{billing.client.planName}</Pill>
            {billing.currentMonthPaid
              ? <Pill tone="green"><Check className="w-3 h-3" /> Mes vigente ({periodLabel(billing.currentMonth)}) pagado</Pill>
              : <Pill tone={overdue ? 'red' : 'amber'}><Clock className="w-3 h-3" /> Mes vigente ({periodLabel(billing.currentMonth)}) pendiente</Pill>}
            {billing.state === 'ADELANTADO' && <Pill tone="blue">Pagos adelantados</Pill>}
          </div>
          <h2 className="text-xl font-black text-[#0B132B]">Mensualidad {dop(billing.client.monthlyFee)}</h2>
          <p className="text-xs text-slate-500">
            Pagado hasta <strong>{periodLabel(billing.client.paidThroughMonth)}</strong> · Corte el día {billing.client.billingDay}
          </p>
        </div>
        {overdue && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-start gap-2 max-w-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            {billing.monthsOverdue} mes(es) vencido(s): saldo {dop(billing.balanceDop)} + mora {dop(billing.moraDop)}.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-7 ${card} space-y-5`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-extrabold uppercase text-[#1D4ED8]">Pagar mi plan</span>
              <h2 className="text-xl font-black text-[#0B132B]">{quote ? `Total: ${dop(quote.totalDop)}` : 'Calculando…'}</h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#0B132B] text-[11px] font-extrabold shrink-0">
              <Lock className="w-3 h-3 text-[#10B981]" /> Pago seguro
            </span>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="w-28">
              <label className={labelCls} htmlFor="pay-months">Meses a pagar</label>
              <input id="pay-months" type="number" min={billing.minMonths} max={billing.maxMonths} value={months} onChange={(e) => set(e.target.value)} className={inputCls} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => set(billing.defaultMonths)} className="px-3 py-2 rounded-xl bg-[#0B132B] text-white text-xs font-bold">
                {billing.currentMonthPaid ? 'Pagar 1 mes adelantado' : 'Pagar mes vigente / pendiente'}
              </button>
              {[3, 6, 12].map((n) => (
                <button key={n} type="button" onClick={() => set(n)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100">
                  Adelantar {n} meses
                </button>
              ))}
            </div>
          </div>

          {quote && (
            <dl className="rounded-2xl border border-slate-200 bg-slate-50 divide-y divide-slate-200 text-sm">
              <div className="px-4 py-2 flex justify-between"><dt className="text-slate-500">Cubre</dt><dd className="font-bold">{periodLabel(quote.periodFrom)} → {periodLabel(quote.periodTo)}</dd></div>
              <div className="px-4 py-2 flex justify-between"><dt className="text-slate-500">{quote.months} × {dop(billing.client.monthlyFee)}</dt><dd className="font-bold">{dop(quote.subtotalDop)}</dd></div>
              {quote.savingsDop > 0 && <div className="px-4 py-2 flex justify-between text-emerald-700"><dt>Descuento por pago adelantado ({quote.discountPct}%)</dt><dd className="font-black">− {dop(quote.savingsDop)} · ahorras {dop(quote.savingsDop)}</dd></div>}
              {!(quote.savingsDop > 0) && billing.advance?.pct > 0 && billing.advance.months > quote.months && <div className="px-4 py-2 text-[11px] font-bold text-emerald-700">Paga {billing.advance.months} meses o más y ahorras {billing.advance.pct}%.</div>}
              {quote.moraDop > 0 && <div className="px-4 py-2 flex justify-between"><dt className="text-slate-500">Mora acumulada</dt><dd className="font-bold text-red-700">{dop(quote.moraDop)}</dd></div>}
            </dl>
          )}

          <div className="grid grid-flow-col auto-cols-fr gap-2 p-1 rounded-xl bg-slate-100">
            {[['card', 'Tarjeta', Boolean(billing.methods.card)], ['paypal', 'PayPal', hasPayPal], ['transfer', 'Transferencia', billing.methods.transfer], ...linkMethods.map((m) => [`link:${m.slug}`, m.label, true])].filter((t) => t[2]).map(([id, label, enabled]) => (
              <button key={id} type="button" disabled={!enabled} onClick={() => setMethod(id)}
                className={`py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40 ${method === id ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-500'}`}>
                {id === 'card' ? <CreditCard className="w-4 h-4" /> : <Building className="w-4 h-4" />} {label}
              </button>
            ))}
          </div>

          {method === 'paypal' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">Serás llevado a PayPal para completar el pago. El monto en dólares se calcula al tipo de cambio configurado por EWB.</p>
              <button type="button" onClick={payPayPal} disabled={busy || !quote} className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] disabled:opacity-50 text-white font-bold text-sm shadow-md">
                {busy ? 'Redirigiendo…' : `Pagar ${quote ? dop(quote.totalDop) : ''} con PayPal`}
              </button>
            </div>
          ) : method.startsWith('link:') ? (
            (() => { const m = linkMethods.find((x) => `link:${x.slug}` === method); return m ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">{m.instructions}</p>
                <a href={m.paymentUrl} target="_blank" rel="noreferrer" className="block w-full text-center py-3 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm">Abrir enlace de pago</a>
                <p className="text-[11px] text-slate-500">Después de pagar, reporta la referencia en la pestaña Transferencia para que confirmemos tu pago.</p>
              </div>
            ) : null; })()
          ) : method === 'card' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-600">Serás llevado a la página segura de la pasarela de pago. EWB no almacena datos de tarjetas.</p>
                <CardBrandLogos />
              </div>
              {!billing.methods.cardConfigured && (
                <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">El pago con tarjeta se habilitará en breve. Mientras tanto usa transferencia bancaria.</p>
              )}
              <button type="button" onClick={payCard} disabled={busy || !quote || !billing.methods.card}
                className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] disabled:opacity-50 text-white font-bold text-sm shadow-md">
                {busy ? 'Redirigiendo…' : `Pagar ${quote ? dop(quote.totalDop) : ''} con tarjeta`}
              </button>
            </div>
          ) : (
            <form onSubmit={payTransfer} className="space-y-3">
              {bankList.length > 1 && (
                <div className="space-y-1.5">
                  <span className={labelCls}>Elige la cuenta EWB destino</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {bankList.map((b, idx) => (
                      <button
                        key={b.id || `${b.bank}-${idx}`}
                        type="button"
                        onClick={() => setSelectedBankIdx(idx)}
                        className={`p-2.5 rounded-xl border text-left text-xs transition ${
                          idx === safeIdx
                            ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#0B132B] font-bold'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span>{b.bank}</span>
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{b.currency || 'DOP'}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{b.alias || b.accountType}{b.isDefault ? ' · Principal' : ''}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeBank ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <p><strong>Banco:</strong> {activeBank.bank}</p>
                  <p><strong>Titular:</strong> {activeBank.holder}</p>
                  <p className="flex items-center gap-2">
                    <span><strong>Cuenta:</strong> {activeBank.accountNumber} {activeBank.accountType ? `· ${activeBank.accountType}` : ''} {activeBank.currency ? `(${activeBank.currency})` : ''}</span>
                    <button type="button" onClick={() => copyVal('acc', activeBank.accountNumber)} className="text-[#1D4ED8]" aria-label="Copiar cuenta">
                      {copiedKey === 'acc' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </p>
                  <p className="flex items-center gap-2">
                    <strong>Código de transferencia:</strong> {billing.transferCode}
                    <button type="button" onClick={() => copyVal('code', billing.transferCode)} className="text-[#1D4ED8]" aria-label="Copiar código">
                      {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </p>
                  <p className="text-slate-500">Transfiere exactamente <strong>{quote ? dop(quote.totalDop) : '…'}</strong> e indica abajo la referencia.</p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                  Aún no hay cuentas bancarias publicadas. Escríbenos por WhatsApp para recibir los datos de transferencia.
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className={labelCls}>Referencia *</label><input required value={ref} onChange={(e) => setRef(e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>Banco de origen</label><input value={bankName} onChange={(e) => setBankName(e.target.value)} className={inputCls} placeholder="Ej. Popular, BHD, Banreservas" /></div>
              </div>
              <button type="submit" disabled={busy || !quote} className="w-full py-3 rounded-xl bg-[#10B981] hover:bg-emerald-500 disabled:opacity-50 text-[#0B132B] font-extrabold text-sm">Reportar transferencia</button>
            </form>
          )}
          {msg && <p role="status" className={`p-3 rounded-xl border text-xs font-bold ${msg.ok ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#0B132B]' : 'bg-red-50 border-red-200 text-red-700'}`}>{msg.text}</p>}
        </div>

        <div className={`lg:col-span-5 ${card} space-y-3`}>
          <h3 className="text-sm font-black text-[#0B132B] flex items-center gap-2"><CalendarDays className="w-4 h-4 text-[#1D4ED8]" /> Calendario de cobros</h3>
          <ul className="space-y-2">
            {billing.schedule.map((s) => (
              <li key={s.month} className="flex items-center justify-between text-xs rounded-xl border border-slate-200 px-3 py-2">
                <span className="font-bold capitalize">{periodLabel(s.month)}</span>
                <span className="text-slate-500">vence {s.dueDate}</span>
                <span className="font-extrabold">{dop(s.amountDop)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={card}>
        <h3 className="text-sm font-black text-[#0B132B] flex items-center gap-2 mb-3"><Receipt className="w-4 h-4 text-[#1D4ED8]" /> Historial de pagos</h3>
        {billing.history.length === 0 ? (
          <p className="text-xs text-slate-500">Aún no hay pagos registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500"><tr><th className="py-2 pr-3">Período</th><th className="pr-3">Fecha</th><th className="pr-3">Monto</th><th className="pr-3">Método</th><th className="pr-3">Estado</th><th>Comprobante</th></tr></thead>
              <tbody>
                {billing.history.map((h) => {
                  const [label, tone] = PAY_STATUS[h.status] || [h.status, 'slate'];
                  return (
                    <tr key={h.id} className="border-t border-slate-100">
                      <td className="py-2 pr-3 capitalize">{h.periodTo ? (h.periodFrom === h.periodTo ? periodLabel(h.periodTo) : `${periodLabel(h.periodFrom)} → ${periodLabel(h.periodTo)}`) : '—'}</td>
                      <td className="pr-3">{new Date(h.date).toLocaleDateString('es-DO')}</td>
                      <td className="pr-3 font-bold">{dop(h.amountDop)}</td>
                      <td className="pr-3">{h.kind}</td>
                      <td className="pr-3"><Pill tone={tone}>{label}</Pill></td>
                      <td>{h.receipt ? <button type="button" onClick={() => openReceipt(h.id)} className="text-[#1D4ED8] font-bold hover:underline">Ver</button> : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function QuotesPanel({ quotes }) {
  if (quotes.length === 0) {
    return (
      <div className={`${card} text-center space-y-3`}>
        <h2 className="text-lg font-black text-[#0B132B]">Aún no has solicitado cotizaciones</h2>
        <EwbLink to="/cotizar" className="inline-flex px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold">Solicitar mi primera cotización</EwbLink>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {quotes.map((q) => {
        const [label, tone] = QUOTE_STATUS[q.status] || [q.status, 'slate'];
        return (
          <div key={q.id} className={`${card} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-[#1D4ED8]" /><strong className="text-sm">{q.code}</strong><span className="text-xs text-slate-500">{q.company}</span></div>
              <div className="flex flex-wrap gap-2">
                {q.wantsMeeting && <Pill tone="blue"><Video className="w-3 h-3" /> {q.meetingDate} · {q.meetingPlatform}</Pill>}
                <Pill tone={tone}>{label}</Pill>
              </div>
            </div>
            {q.proposals.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between gap-2"><h4 className="text-sm font-extrabold">{p.title}</h4><Pill tone={p.status === 'ACEPTADA' ? 'green' : 'blue'}>{p.status === 'ACEPTADA' ? 'Aceptada' : 'Enviada'}</Pill></div>
                {p.scope && <p className="text-xs text-slate-600 whitespace-pre-wrap">{p.scope}</p>}
                <p className="text-xs font-bold">Desarrollo: {dop(p.oneTimeDop)} · Mensualidad: {dop(p.monthlyDop)}</p>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function MailPanel({ token, messages, onChanged }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [err, setErr] = useState('');
  async function send(e) {
    e.preventDefault();
    setErr('');
    try {
      await titaniumApi.portalSendMessage(token, { subject, body });
      setSubject(''); setBody('');
      onChanged();
    } catch (x) { setErr(x.message); }
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={send} className={`${card} space-y-3`}>
        <h3 className="text-sm font-black text-[#0B132B] flex items-center gap-2"><Send className="w-4 h-4 text-[#1D4ED8]" /> Nuevo mensaje a EWB</h3>
        <div><label className={labelCls}>Asunto *</label><input required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} /></div>
        <div><label className={labelCls}>Mensaje *</label><textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} className={inputCls} /></div>
        {err && <p role="alert" className="text-xs font-bold text-red-700">{err}</p>}
        <button type="submit" className="w-full py-3 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm">Enviar</button>
      </form>
      <div className={`${card} space-y-3`}>
        <h3 className="text-sm font-black text-[#0B132B] flex items-center gap-2"><Inbox className="w-4 h-4 text-[#10B981]" /> Bandeja</h3>
        {messages.length === 0 && <p className="text-xs text-slate-500">Sin mensajes.</p>}
        {[...messages].reverse().map((m) => (
          <div key={m.id} className="rounded-2xl border border-slate-200 p-3 text-xs space-y-1">
            <div className="flex justify-between gap-2"><strong>{m.subject}</strong><Pill tone={m.from === 'ewb' ? 'green' : 'slate'}>{m.from === 'ewb' ? 'EWB' : 'Tú'}</Pill></div>
            <p className="text-slate-600 whitespace-pre-wrap">{m.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function CapacityAlert({ alert, token, onChanged }) {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const plan = alert.suggestedPlan;
  const request = async () => {
    setBusy(true);
    try {
      await titaniumApi.portalUpgrade(token, { targetPlanCode: plan?.code, note: 'Solicitud desde alerta de capacidad.' });
      setMsg({ ok: true, text: 'Solicitud enviada. EWB la revisará y, si se aprueba, se aplicará en tu próximo ciclo de cobro.' });
      onChanged();
    } catch (e) { setMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  };
  return (
    <div role="alert" className={`rounded-2xl border-2 p-5 space-y-2 ${alert.risk === 'ALTO' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50'}`}>
      <h3 className="text-sm font-black text-[#0B132B]">Alerta de capacidad: {alert.metric} al {alert.pct}% ({alert.usage} de {alert.limit})</h3>
      <p className="text-xs text-slate-700">{alert.riskText}</p>
      {plan && <p className="text-xs text-slate-700">Plan sugerido: <strong>{plan.name}</strong> (+{dop(plan.diffDop)}/mes sobre tu plan actual).</p>}
      {alert.approvedNext ? (
        <p className="text-xs font-bold text-emerald-700">Cambio aprobado a {alert.approvedNext.name}: aplica desde el ciclo {alert.approvedNext.from}.</p>
      ) : plan && (
        <button type="button" disabled={busy} onClick={request} className="px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold disabled:opacity-60">{busy ? 'Enviando…' : 'Solicitar upgrade para el próximo ciclo'}</button>
      )}
      {msg && <p role="status" className={`text-xs font-bold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.text}</p>}
    </div>
  );
}

export function PortalPage() {
  const [token, setToken] = useState(getToken);
  const [data, setData] = useState({ me: null, quotes: [], billing: null });
  const [tab, setTab] = useState(() => (['ok', 'paypal'].includes(new URLSearchParams(window.location.search).get('pago')) ? 'facturacion' : 'resumen'));
  const [loadError, setLoadError] = useState('');
  const [payBanner, setPayBanner] = useState(() => new URLSearchParams(window.location.search).get('pago'));

  const logout = useCallback(() => { clearSession(); setToken(null); setData({ me: null, quotes: [], billing: null }); }, []);

  const load = useCallback(async () => {
    const t = getToken();
    if (!t) return;
    try {
      const [me, quotes, billing] = await Promise.all([titaniumApi.portalMe(t), titaniumApi.portalQuotes(t), titaniumApi.portalBilling(t)]);
      setData({ me, quotes: quotes.quotes, billing });
      setLoadError('');
    } catch (e) {
      if (/sesión/i.test(e.message)) logout();
      else setLoadError(e.message);
    }
  }, [logout]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  useEffect(() => {
    if (payBanner !== 'ok' || !token) return undefined;
    const timers = [3000, 7000, 15000].map((ms) => setTimeout(load, ms));
    return () => timers.forEach(clearTimeout);
  }, [payBanner, token, load]);

  if (!token) {
    return (
      <EwbLayout>
        <section className="py-14 px-4 sm:px-6 lg:px-8 ewb-grid-dots min-h-[80vh] flex items-center justify-center">
          <AuthForm onAuthenticated={() => setToken(getToken())} />
        </section>
      </EwbLayout>
    );
  }

  const user = getUser() || {};
  const { me, quotes, billing } = data;
  const company = me?.client?.name || user.company || 'Mi cuenta';
  const tabs = [['resumen', 'Resumen'], ['facturacion', 'Facturación y pagos'], ['cotizaciones', `Cotizaciones (${quotes.length})`], ['mensajes', 'Mensajes']];

  return (
    <EwbLayout>
      <section className="py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 min-h-[82vh]">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className={`${card} sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {billing?.active ? <Pill tone={PLAN_TONE[billing.client.planColor] || 'blue'}>{billing.client.planName}</Pill> : <Pill tone="slate">Sin plan activo</Pill>}
                {billing?.active && (billing.currentMonthPaid ? <Pill tone="green"><Check className="w-3 h-3" /> Al día</Pill> : <Pill tone="amber"><Clock className="w-3 h-3" /> Pago pendiente</Pill>)}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0B132B]">{company}</h1>
              {me?.companies?.length > 1 && (
                <label className="flex items-center gap-2 text-xs text-slate-600">Empresa:
                  <select value={me.activeCompanyId || ''} onChange={(e) => { sessionStorage.setItem('ewb_company', e.target.value); load(); }} className="px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-[#0B132B]">
                    {me.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
              )}
              <p className="text-xs sm:text-sm text-slate-500">Titular: <strong>{me?.user?.name || user.name}</strong> ({me?.user?.email || user.email})</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <EwbLink to="/cotizar" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] text-xs font-extrabold"><ClipboardList className="w-4 h-4" /> Nueva cotización</EwbLink>
              <a href={getWhatsAppHref(`Hola EWB, soy ${me?.user?.name || user.name} (${company}) y necesito ayuda con mi cuenta.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B132B] text-white text-xs font-bold"><MessageCircle className="w-4 h-4" /> WhatsApp</a>
              <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"><LogOut className="w-4 h-4" /> Cerrar sesión</button>
            </div>
          </div>

          {payBanner && (
            <div role="status" className={`p-3 rounded-xl border text-xs font-bold ${payBanner !== 'cancelado' ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#0B132B]' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
              {payBanner !== 'cancelado' ? 'Recibimos tu pago. Se acreditará en unos segundos; actualizando tu estado…' : 'El pago fue cancelado. No se realizó ningún cargo.'}
              <button type="button" className="ml-3 underline" onClick={() => setPayBanner(null)}>Cerrar</button>
            </div>
          )}
          {loadError && <p role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">{loadError}</p>}

          <div role="tablist" className="flex gap-1 p-1 rounded-xl bg-slate-100 overflow-x-auto">
            {tabs.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap ${tab === id ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-500'}`}>{label}</button>
            ))}
          </div>

          {tab === 'resumen' && me?.capacityAlert && <CapacityAlert alert={me.capacityAlert} token={token} onChanged={load} />}

          {tab === 'resumen' && (
            me?.services?.length ? (
              <div className="grid md:grid-cols-2 gap-4">
                {me.services.map((s, i) => (
                  <div key={`${s.name}-${i}`} className={`${card} flex items-center justify-between gap-3`}>
                    <div><h3 className="text-sm font-black text-[#0B132B]">{s.name}</h3>{s.sla != null && <p className="text-xs text-slate-500">SLA {s.sla}%</p>}</div>
                    <Pill tone={s.status === 'ACTIVO' ? 'green' : s.status === 'CAIDA_DETECTADA' ? 'red' : 'amber'}>{s.status === 'CAIDA_DETECTADA' ? 'Incidencia detectada' : s.status}</Pill>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white border-2 border-dashed border-[#1D4ED8]/40 rounded-3xl p-7 text-center space-y-3">
                <h2 className="text-xl font-black text-[#0B132B]">Tu cuenta está creada, aún no tienes servicios activos.</h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">Cuando EWB active tu plan verás aquí tus servicios, tu facturación y tus pagos.</p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <EwbLink to="/cotizar" className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold">Solicitar cotización</EwbLink>
                  <EwbLink to="/planes" className="px-5 py-2.5 rounded-xl bg-[#0B132B] text-white text-xs font-extrabold">Ver planes</EwbLink>
                </div>
              </div>
            )
          )}
          {tab === 'facturacion' && <BillingPanel key={billing?.client?.paidThroughMonth || 'x'} token={token} billing={billing} onChanged={load} />}
          {tab === 'cotizaciones' && <QuotesPanel quotes={quotes} />}
          {tab === 'mensajes' && <MailPanel token={token} messages={me?.messages || []} onChanged={load} />}
        </div>
      </section>
    </EwbLayout>
  );
}