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