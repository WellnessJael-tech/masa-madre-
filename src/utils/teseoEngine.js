// src/utils/teseoEngine.js
// MOTOR TESEO: El Buscador de Estrellas — Cálculo Empresarial, Valor de Cartera, IP y Remuneración

export const TESEO_LEGAL_VERSION = {
  version: 'v2026.4-DO',
  effectiveDate: '2026-11-01',
  nextReviewDate: '2027-01-15',
  taxAuthority: 'DGII República Dominicana (ITBIS 18% / ISR / TSS)',
  ncfSeries: {
    creditoFiscal: 'B01',
    consumidorFinal: 'B02',
    gubernamental: 'B15'
  },
  changelog: [
    'Sincronización de topes salariales TSS y escala ISR vigente.',
    'Fórmula de Valor Intrínseco de Cartera vinculada a rangos y antigüedad.',
    'Multiplicador +65% por entrega de código fuente sin custodia/encriptación.'
  ]
};

export const PLAN_LINES = {
  V1: { code: 'V1', name: 'Línea V1 — Arranque & Presencia', baseMonthlyDop: 25000, slaHours: 24 },
  V2: { code: 'V2', name: 'Línea V2 — Crecimiento Operativo', baseMonthlyDop: 55000, slaHours: 12 },
  V3: { code: 'V3', name: 'Línea V3 — Corporativo Escalable', baseMonthlyDop: 115000, slaHours: 4 },
  V4: { code: 'V4', name: 'Línea V4 — Enterprise Misión Crítica', baseMonthlyDop: 220000, slaHours: 1 },
  VK: { code: 'VK', name: 'Línea VK — Arquitectura Pro a Medida', baseMonthlyDop: 310000, slaHours: 1 }
};

export function evaluateClientAndEmployeeImpact(client, employee = {}) {
  const planInfo = PLAN_LINES[client.planLine] || PLAN_LINES.V1;
  const servicesSum = (client.services || []).reduce((acc, s) => acc + (Number(s.monthlyDop) || 0), 0);
  const products = client.products || [];
  const hasActiveTitaniumProduct = products.some((p) => p.status === 'VIGENTE');

  const productsSum = products.reduce((acc, p) => {
    const base = Number(p.monthlyOrLicenseDop) || 0;
    const ipMultiplier = p.codeProtection === 'ABIERTO_SIN_CUSTODIA' ? 1.65 : 1.0;
    return acc + Math.round(base * ipMultiplier);
  }, 0);

  const brandScaleMultiplier = client.highTrafficBrand ? 1.25 : 1.0;
  const crossDiscountDop = hasActiveTitaniumProduct ? Math.round(servicesSum * 0.12) : 0;

  const subtotalMonthlyDop = Math.round((planInfo.baseMonthlyDop + servicesSum + productsSum - crossDiscountDop) * brandScaleMultiplier);
  const itbisDop = Math.round(subtotalMonthlyDop * 0.18);
  const totalWithTaxDop = subtotalMonthlyDop + itbisDop;

  const tenureMonths = Number(client.tenureMonths) || 1;
  const tenureBonusFactor = tenureMonths >= 24 ? 1.35 : tenureMonths >= 12 ? 1.2 : 1.05;
  const intrinsicClientValue = Math.round(subtotalMonthlyDop * tenureBonusFactor);

  const rankSharePct =
    employee.rank === 'ARCHITECT_LEAD' ? 0.14 :
    employee.rank === 'SENIOR_ENG' ? 0.11 :
    0.08;

  const employeeCommissionDop = Math.round(intrinsicClientValue * rankSharePct);

  return {
    planInfo,
    servicesSum,
    productsSum,
    hasActiveTitaniumProduct,
    crossDiscountDop,
    subtotalMonthlyDop,
    itbisDop,
    totalWithTaxDop,
    intrinsicClientValue,
    employeeCommissionDop,
    serviceQualityTier: intrinsicClientValue >= 200000 ? 'VIP / Prioridad Absoluta' : 'Estándar Certificado'
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// TESEO · COBRANZA, FINANCIAMIENTO Y PROVISIÓN CONTABLE (funciones puras)
// ═══════════════════════════════════════════════════════════════════════════

const _env = typeof globalThis !== 'undefined' && globalThis.process?.env ? globalThis.process.env : {};
const _envInt = (val, fallback) => {
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export const TESEO_BILLING = {
  MORA_RATE_MONTHLY: 0.05,                                     // 5% mensual compuesto, prorrateado por día
  REMINDER_DAYS_BEFORE: _envInt(_env.TESEO_REMINDER_DAYS, 3),  // recordatorio previo al corte
  SUSPEND_AFTER_MONTHS: _envInt(_env.TESEO_SUSPEND_MONTHS, 3), // suspensión por defecto (configurable por cliente)
  DOUBLE_SALARY_RATE: 0.0833                                   // provisión mensual de doble sueldo (1/12)
};

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const DAY_MS = 86400000;

export const monthIndex = (ym) => {
  const [y, m] = String(ym).split('-').map(Number);
  return y * 12 + (m - 1);
};
export const indexToMonth = (i) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
export const addMonths = (ym, n) => indexToMonth(monthIndex(ym) + n);
export const monthOf = (date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

export function dueDateOf(ym, billingDay) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1, Math.min(Math.max(1, billingDay || 30), last)));
}

export function applyCoupon(amount, coupon) {
  const pct = coupon && coupon.percent > 0 ? Math.min(coupon.percent, 100) : 0;
  const discountDop = round2(amount * (pct / 100));
  return { discountDop, totalDop: round2(amount - discountDop), percent: pct };
}

export function calcFinancedInstallments({ projectDop, baseFeeDop = 5000, monthlyMarginDop = 2000, months, coupon }) {
  const { discountDop, totalDop } = applyCoupon(Number(projectDop) || 0, coupon);
  const n = months ? Math.max(1, Math.floor(months)) : Math.max(1, Math.ceil(totalDop / monthlyMarginDop));
  const margin = months ? round2(totalDop / n) : monthlyMarginDop;
  const schedule = [];
  let remaining = totalDop;
  for (let i = 1; i <= n; i++) {
    const m = i === n ? round2(remaining) : Math.min(margin, round2(remaining));
    remaining = round2(remaining - m);
    schedule.push({ n: i, baseDop: baseFeeDop, marginDop: m, totalDop: round2(baseFeeDop + m) });
  }
  return { discountDop, financedDop: totalDop, months: n, schedule, grandTotalDop: round2(schedule.reduce((a, c) => a + c.totalDop, 0)) };
}

/**
 * Estado de cobranza de un cliente en una fecha.
 * client: { monthlyFee, billingDay, paidThroughMonth, suspendAfterMonths?, suspendAfterDays?, billingStatus? }
 */
export function evaluateBilling(client, today = new Date()) {
  const cfg = TESEO_BILLING;
  const fee = Number(client.monthlyFee) || 0;
  const thisMonth = monthOf(today);
  const paidThrough = client.paidThroughMonth || addMonths(thisMonth, -1);
  const suspendAfter = Number(client.suspendAfterMonths) > 0 ? Number(client.suspendAfterMonths) : cfg.SUSPEND_AFTER_MONTHS;
  const suspendDays = Number(client.suspendAfterDays) > 0 ? Number(client.suspendAfterDays) : null;

  const monthsAhead = monthIndex(paidThrough) - monthIndex(thisMonth);

  let monthsOverdue = 0;
  let maxDaysLate = 0;
  let balanceDop = 0;
  let moraDop = 0;
  for (let i = monthIndex(paidThrough) + 1; i <= monthIndex(thisMonth); i++) {
    const due = dueDateOf(indexToMonth(i), client.billingDay);
    if (today <= due) continue;
    monthsOverdue += 1;
    balanceDop += fee;
    const daysLate = Math.floor((today - due) / DAY_MS);
    if (daysLate > maxDaysLate) maxDaysLate = daysLate;
    moraDop += fee * (Math.pow(1 + cfg.MORA_RATE_MONTHLY, daysLate / 30) - 1);
  }
  balanceDop = round2(balanceDop);
  moraDop = round2(moraDop);

  const nextUnpaid = addMonths(paidThrough, 1);
  const nextDue = dueDateOf(nextUnpaid, client.billingDay);
  const daysToDue = Math.ceil((nextDue - today) / DAY_MS);

  const suspendedByPolicy = (suspendDays !== null && maxDaysLate >= suspendDays) || monthsOverdue >= suspendAfter;

  let state = 'AL_DIA';
  if (suspendedByPolicy || (client.billingStatus === 'SUSPENDIDO' && monthsOverdue > 0)) state = 'SUSPENDIDO';
  else if (monthsOverdue > 0) state = 'EN_MORA';
  else if (monthsAhead > 0) state = 'ADELANTADO';

  return {
    state,
    monthsOverdue,
    maxDaysLate,
    suspendAfterMonths: suspendAfter,
    suspendAfterDays: suspendDays,
    balanceDop,
    moraDop,
    reactivationDop: round2(balanceDop + moraDop),
    monthsAhead: Math.max(0, monthsAhead),
    reminderDue: state === 'AL_DIA' && daysToDue >= 0 && daysToDue <= cfg.REMINDER_DAYS_BEFORE,
    daysToDue,
    nextDueDate: nextDue.toISOString().slice(0, 10)
  };
}

export function doubleSalaryProvision(amountDop) {
  return round2((Number(amountDop) || 0) * TESEO_BILLING.DOUBLE_SALARY_RATE);
}

export function applyPaymentToPeriod(client, amountDop, today = new Date(), requestedMonths) {
  const fee = Number(client.monthlyFee) || 0;
  const paidThrough = client.paidThroughMonth || addMonths(monthOf(today), -1);
  const months = requestedMonths || (fee > 0 ? Math.max(1, Math.floor(amountDop / fee)) : 1);
  return { months, periodFrom: addMonths(paidThrough, 1), periodTo: addMonths(paidThrough, months) };
}