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

/**
 * Calcula el valor financiero de un cliente, sus descuentos cruzados por productos vigentes
 * y la remuneración/bono que genera para el empleado responsable según su rango y tiempo.
 */
export function evaluateClientAndEmployeeImpact(client, employee = {}) {
  const planInfo = PLAN_LINES[client.planLine] || PLAN_LINES.V1;

  // 1. Suma de servicios independientes contratados
  const servicesSum = (client.services || []).reduce((acc, s) => acc + (Number(s.monthlyDop) || 0), 0);

  // 2. Productos propios vigentes (ERP, E-Commerce, Gaming, Sentinel)
  const products = client.products || [];
  const hasActiveTitaniumProduct = products.some(p => p.status === 'VIGENTE');

  // Multiplicador por propiedad intelectual (Código protegido vs Código abierto sin restricción)
  const productsSum = products.reduce((acc, p) => {
    const base = Number(p.monthlyOrLicenseDop) || 0;
    const ipMultiplier = p.codeProtection === 'ABIERTO_SIN_CUSTODIA' ? 1.65 : 1.0;
    return acc + Math.round(base * ipMultiplier);
  }, 0);

  // Multiplicador por marca de alto tráfico / fama que rompe el techo estándar
  const brandScaleMultiplier = client.highTrafficBrand ? 1.25 : 1.0;

  // Descuento cruzado del 12% en servicios si tiene al menos 1 producto Titanium vigente
  const crossDiscountDop = hasActiveTitaniumProduct ? Math.round(servicesSum * 0.12) : 0;

  const subtotalMonthlyDop = Math.round((planInfo.baseMonthlyDop + servicesSum + productsSum - crossDiscountDop) * brandScaleMultiplier);
  const itbisDop = Math.round(subtotalMonthlyDop * 0.18);
  const totalWithTaxDop = subtotalMonthlyDop + itbisDop;

  // 3. Valor Intrínseco del Cliente (Antigüedad + Inversión)
  const tenureMonths = Number(client.tenureMonths) || 1;
  const tenureBonusFactor = tenureMonths >= 24 ? 1.35 : tenureMonths >= 12 ? 1.2 : 1.05;
  const intrinsicClientValue = Math.round(subtotalMonthlyDop * tenureBonusFactor);

  // 4. Remuneración que este cliente aporta al empleado responsable
  // Base crítica + % según rango del colaborador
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

export const TESEO_BILLING = {
  MORA_RATE_MONTHLY: 0.05,      // mora acumulativa: 5% mensual compuesto, prorrateado por día
  REMINDER_DAYS_BEFORE: 3,      // recordatorio previo al corte
  SUSPEND_AFTER_MONTHS: 3,      // suspensión automática (rango 2-3 meses; configurable por cliente)
  DOUBLE_SALARY_RATE: 0.0833    // provisión mensual de doble sueldo (1/12)
};

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const DAY_MS = 86400000;

/** 'YYYY-MM' ↔ índice absoluto de mes. */
export const monthIndex = (ym) => {
  const [y, m] = String(ym).split('-').map(Number);
  return y * 12 + (m - 1);
};
export const indexToMonth = (i) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
export const addMonths = (ym, n) => indexToMonth(monthIndex(ym) + n);
export const monthOf = (date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

/** Fecha de corte (UTC) del mes 'YYYY-MM'; el día se ajusta al último día del mes. */
export function dueDateOf(ym, billingDay) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1, Math.min(Math.max(1, billingDay || 30), last)));
}

/** Aplica un cupón { code, percent } a un monto. */
export function applyCoupon(amount, coupon) {
  const pct = coupon && coupon.percent > 0 ? Math.min(coupon.percent, 100) : 0;
  const discountDop = round2(amount * (pct / 100));
  return { discountDop, totalDop: round2(amount - discountDop), percent: pct };
}

/**
 * Cuotas financiadas: cuota base mensual + margen financiado repartido en N meses.
 * El margen se calcula sobre el monto del desarrollo (tras cupón): `monthlyMargin` por mes
 * hasta cubrirlo; si no se da `months`, los meses salen exactos = ceil(total / margen).
 * La última cuota se ajusta para que la suma sea exacta (sin descapitalizar al cliente).
 */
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
 * client: { monthlyFee, billingDay, paidThroughMonth, suspendAfterMonths?, billingStatus? }
 * Devuelve estado, meses vencidos, saldo, mora acumulada y monto de reactivación.
 */
export function evaluateBilling(client, today = new Date()) {
  const cfg = TESEO_BILLING;
  const fee = Number(client.monthlyFee) || 0;
  const thisMonth = monthOf(today);
  const paidThrough = client.paidThroughMonth || addMonths(thisMonth, -1);
  const suspendAfter = client.suspendAfterMonths || cfg.SUSPEND_AFTER_MONTHS;

  // Adelantado: pagado más allá del mes en curso.
  const monthsAhead = monthIndex(paidThrough) - monthIndex(thisMonth);

  let monthsOverdue = 0;
  let balanceDop = 0;
  let moraDop = 0;
  for (let i = monthIndex(paidThrough) + 1; i <= monthIndex(thisMonth); i++) {
    const due = dueDateOf(indexToMonth(i), client.billingDay);
    if (today <= due) continue;
    monthsOverdue += 1;
    balanceDop += fee;
    const daysLate = Math.floor((today - due) / DAY_MS);
    moraDop += fee * (Math.pow(1 + cfg.MORA_RATE_MONTHLY, daysLate / 30) - 1);
  }
  balanceDop = round2(balanceDop);
  moraDop = round2(moraDop);

  // Próximo corte pendiente → recordatorio previo.
  const nextUnpaid = addMonths(paidThrough, 1);
  const nextDue = dueDateOf(nextUnpaid, client.billingDay);
  const daysToDue = Math.ceil((nextDue - today) / DAY_MS);

  let state = 'AL_DIA';
  if (monthsOverdue >= suspendAfter || client.billingStatus === 'SUSPENDIDO' && monthsOverdue > 0) state = 'SUSPENDIDO';
  else if (monthsOverdue > 0) state = 'EN_MORA';
  else if (monthsAhead > 0) state = 'ADELANTADO';

  return {
    state,
    monthsOverdue,
    balanceDop,
    moraDop,
    reactivationDop: round2(balanceDop + moraDop),
    monthsAhead: Math.max(0, monthsAhead),
    reminderDue: state === 'AL_DIA' && daysToDue >= 0 && daysToDue <= cfg.REMINDER_DAYS_BEFORE,
    daysToDue,
    nextDueDate: nextDue.toISOString().slice(0, 10)
  };
}

/** Provisión mensual de doble sueldo (8.33%) sobre un monto cobrado. */
export function doubleSalaryProvision(amountDop) {
  return round2((Number(amountDop) || 0) * TESEO_BILLING.DOUBLE_SALARY_RATE);
}

/** Cobertura de un pago: cuántos meses cubre y hasta qué mes queda pagado. */
export function applyPaymentToPeriod(client, amountDop, today = new Date(), requestedMonths) {
  const fee = Number(client.monthlyFee) || 0;
  const paidThrough = client.paidThroughMonth || addMonths(monthOf(today), -1);
  const months = requestedMonths || (fee > 0 ? Math.max(1, Math.floor(amountDop / fee)) : 1);
  return { months, periodFrom: addMonths(paidThrough, 1), periodTo: addMonths(paidThrough, months) };
}
