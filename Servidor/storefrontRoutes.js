// Servidor/storefrontRoutes.js — API pública y admin para EWB Storefront (planes, campaña/logos/aviso Instagram)
// y Teseo Bancos (cuentas, saldo vivo, movimientos y verificador de entradas/pagos).
import crypto from 'crypto';
import { EWB_CATALOG_SEED } from './ewbCatalogSeed.js';

const DEFAULT_PLANS = [
  {
    code: 'esencial',
    name: 'Plan Esencial Cloud',
    badge: 'Arranque Ligero · ~$100 USD',
    popular: false,
    points: 10,
    monthlyDop: 6500,
    storageGb: '15 GB NVMe / 100 GB Tráfico',
    concurrentUsers: 'Hasta 150 usuarios simultáneos',
    description: 'Operación cloud, SSL y mantenimiento preventivo para webs y tiendas automatizadas de entrada.',
    covers: [
      '10 puntos mensuales para micro-cambios de imagen, textos o banners',
      'Hosting AWS Amplify + SSL + Vigilancia Sentinel 24/7',
      'Backup semanal encriptado AES-256 + 10% dto. en mejoras',
    ],
    notCovered: [
      'NO cubre productos complejos de nivel B2, B3, B4 ni BK',
      'No incluye DBA dedicado ni análisis de datos masivos',
    ],
    active: true,
    sortOrder: 1,
  },
  {
    code: 'profesional',
    name: 'Plan Profesional Growth',
    badge: 'Más Solicitado',
    popular: true,
    points: 20,
    monthlyDop: 12500,
    storageGb: '50 GB NVMe / 350 GB Tráfico',
    concurrentUsers: 'Hasta 600 usuarios simultáneos',
    description: 'Ideal para plataformas con panel administrativo activo, base de datos gestionada y respaldos diarios.',
    covers: [
      '20 puntos mensuales acumulables (se suman puntos si añades extras)',
      'Base de datos aislada + Backups diarios Fortress',
      'Alertas preventivas al 80% de consumo + 15% dto. en catálogo',
    ],
    notCovered: [
      'NO cubre sistemas corporativos de nivel B3, B4 ni BK',
      'Campañas de marketing externo se cotizan en su área',
    ],
    active: true,
    sortOrder: 2,
  },
  {
    code: 'enterprise',
    name: 'Plan Enterprise Scale',
    badge: 'Operación Empresarial',
    popular: false,
    points: 45,
    monthlyDop: 24000,
    storageGb: '150 GB NVMe / 1 TB Tráfico',
    concurrentUsers: 'Hasta 2,500 usuarios simultáneos',
    description: 'Soporte continuo, DBA en segundo plano y automatización financiera para sistemas ERP/CRM.',
    covers: [
      '45 puntos mensuales + prioridad en ingeniería',
      'Backups cada 6 horas + optimización DBA preventiva',
      'Automatización Teseo de cobros, cortes y alertas WhatsApp',
    ],
    notCovered: [
      'NO cubre arquitecturas masivas de nivel B4 o especial BK',
    ],
    active: true,
    sortOrder: 3,
  },
  {
    code: 'sovereign',
    name: 'Plan Titanium Sovereign',
    badge: 'Misión Crítica & Alto Impacto',
    popular: false,
    points: 95,
    monthlyDop: 42000,
    storageGb: '500 GB+ NVMe / Auto-escalado',
    concurrentUsers: '10,000+ usuarios simultáneos',
    description: 'Para ecosistemas multi-sucursal o sistemas de alto ahorro operativo que exigen disponibilidad máxima.',
    covers: [
      '95 puntos mensuales + arquitecto dedicado',
      'DBA activo, Data Analysis automatizado y auditoría OWASP',
      '25% descuento permanente + liberación prioritaria de código',
    ],
    notCovered: [
      'Proyectos BK de escala especial se ajustan según consumo real',
    ],
    active: true,
    sortOrder: 4,
  },
];

const DEFAULT_CAMPAIGN = {
  slug: 'founding-2026',
  active: true,
  title: 'Campaña Empresas Fundadoras: Desarrollo Base $0 + 50% de Descuento General.',
  subtitle: 'Edición Limitada 2026',
  badgeLabel: 'Edición Limitada',
  description: 'Seleccionamos empresas fundadoras directas para construir su sistema operativo o plataforma web sin costo inicial de desarrollo (solo asumes tu plan de operación cloud). Además, las demás empresas reciben descuento fundador sobre el valor base.',
  slotsTotal: 6,
  slotsRemaining: 4,
  giveawaySlots: 10,
  discountPct: 50,
  offerText: 'Desarrollo Base $0 (valorado en RD$ 45,000+) — Solo pagas mantenimiento mensual accesible.',
  slotsSectionTitle: 'Estado en Vivo de los Cupos Directos:',
  giveawayBadge: 'Segunda Fase · Sorteo Oficial',
  giveawayTitle: '+10 Cupos Adicionales se sortearán al cerrar los 6 primeros.',
  giveawayBody: 'Apenas se completen los cupos directos, anunciaremos el sorteo de cupos extra entre quienes sigan nuestra cuenta oficial y comenten la palabra clave de la campaña.',
  ctaPrimaryLabel: 'Postular y Cotizar',
  ctaSecondaryLabel: 'Agendar Sesión de Evaluación',
  requirements: [
    'Negocio activo o proyecto formal en RD/Latam',
    'Compromiso de 3-4 piezas promocionales en video/redes como caso de éxito',
    'Suscripción mensual de hosting, monitoreo y mantenimiento EWB',
  ],
  legalDisclaimer: 'El desarrollo inicial es $0 bajo acuerdo de caso de éxito. No cubre mensualidades de infraestructura/mantenimiento ni módulos a medida fuera del alcance V1.0.',
  footerNoticeActive: true,
  footerNoticeTitle: 'Meta en Instagram · Sorteo de 4 Cupos Gratuitos',
  footerNoticeBody: 'Si en Instagram superamos los 1,000 seguidores antes de que acabe enero de 2027, sortearemos 4 cupos de empresa para un servicio completamente gratuito.',
  instagramHandle: '',
  instagramUrl: '',
  slots: [
    { label: 'Cupo #1', status: 'Asignado', winnerName: 'MUDOM (Mudanzas Dominicana)', note: '', logoUrl: '', open: false, badgeStyle: 'prismatic' },
    { label: 'Cupo #2', status: 'Mención Honorífica', winnerName: 'Proyecto Fundador Familiar', note: '', logoUrl: '', open: false, badgeStyle: 'gold' },
    { label: 'Cupo #3', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
    { label: 'Cupo #4', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
    { label: 'Cupo #5', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
    { label: 'Cupo #6', status: 'Disponible', winnerName: '', note: '', logoUrl: '', open: true, badgeStyle: 'none' },
  ],
};

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

function safeArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeObj(raw) {
  try {
    const p = JSON.parse(raw || '{}');
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

function toStringList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof v === 'string') return v.split('\n').map((x) => x.trim()).filter(Boolean);
  return [];
}

function sanitizeLogoUrl(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (/^https?:\/\/\S+$/i.test(s) || /^\/[^\s]*$/.test(s)) return s.slice(0, 600);
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 350000) return s;
  return '';
}

function sanitizeHttpUrl(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  return /^https?:\/\/\S+$/i.test(s) ? s.slice(0, 400) : '';
}

const KINDS = ['plan', 'producto', 'servicio'];

function formatPlan(p) {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    badge: p.badge,
    popular: Boolean(p.popular),
    points: p.points,
    monthlyDop: p.monthlyDop,
    storageGb: p.storageGb,
    concurrentUsers: p.concurrentUsers,
    desc: p.description,
    description: p.description,
    covers: safeArray(p.covers),
    notCovered: safeArray(p.notCovered),
    kind: p.kind || 'plan',
    slug: p.code,
    category: p.category || '',
    summary: p.summary || '',
    longDescription: p.longDescription || '',
    icon: p.icon || '',
    color: p.color || '',
    priceLabel: p.priceLabel || '',
    period: p.period || 'mes',
    conditions: p.conditions || '',
    active: Boolean(p.active),
    sortOrder: p.sortOrder,
    updatedAt: p.updatedAt,
  };
}

function formatSlot(s, i) {
  const winnerName = String(s?.winnerName ?? s?.note ?? '').trim();
  const note = s?.winnerName !== undefined ? String(s?.note || '').trim() : '';
  const allowedBadges = new Set(['none', 'founder', 'gold', 'prismatic']);
  return {
    label: String(s?.label || `Cupo #${i + 1}`).trim(),
    status: String(s?.status || (s?.open ? 'Disponible' : 'Asignado')).trim(),
    winnerName,
    note,
    logoUrl: sanitizeLogoUrl(s?.logoUrl),
    open: Boolean(s?.open),
    badgeStyle: allowedBadges.has(s?.badgeStyle) ? s.badgeStyle : 'none',
  };
}

function formatCampaign(c) {
  return {
    id: c.id,
    slug: c.slug,
    active: Boolean(c.active),
    title: c.title,
    subtitle: c.subtitle,
    badgeLabel: c.badgeLabel || 'Edición Limitada',
    description: c.description,
    totalDirectSlots: c.slotsTotal,
    slotsTotal: c.slotsTotal,
    slotsRemaining: c.slotsRemaining,
    giveawaySlots: c.giveawaySlots,
    discountPct: c.discountPct,
    offerText: c.offerText,
    slotsSectionTitle: c.slotsSectionTitle || '',
    giveawayBadge: c.giveawayBadge || 'Segunda Fase · Sorteo Oficial',
    giveawayTitle: c.giveawayTitle,
    giveawayBody: c.giveawayBody,
    ctaPrimaryLabel: c.ctaPrimaryLabel || 'Postular y Cotizar',
    ctaSecondaryLabel: c.ctaSecondaryLabel || 'Agendar Sesión de Evaluación',
    requirements: safeArray(c.requirementsJson),
    legalDisclaimer: c.legalDisclaimer,
    footerNoticeActive: c.footerNoticeActive !== false,
    footerNoticeTitle: c.footerNoticeTitle ?? DEFAULT_CAMPAIGN.footerNoticeTitle,
    footerNoticeBody: c.footerNoticeBody ?? DEFAULT_CAMPAIGN.footerNoticeBody,
    instagramHandle: c.instagramHandle || '',
    instagramUrl: c.instagramUrl || '',
    slots: safeArray(c.slotsJson).map(formatSlot),
    updatedAt: c.updatedAt,
  };
}

function computeBankStats(bank, txs = []) {
  let totalInDop = 0;
  let totalOutDop = 0;
  for (const t of txs) {
    if (t.type === 'EGRESO') totalOutDop += Number(t.amountDop) || 0;
    else totalInDop += Number(t.amountDop) || 0;
  }
  const initialBalance = round2(bank.initialBalance || 0);
  totalInDop = round2(totalInDop);
  totalOutDop = round2(totalOutDop);
  return {
    initialBalance,
    totalInDop,
    totalOutDop,
    currentBalanceDop: round2(initialBalance + totalInDop - totalOutDop),
    txCount: txs.length,
    lastTxAt: txs[0]?.createdAt || null,
  };
}

function sendStorefrontErr(res, err) {
  if (err?.code === 'P2002') return res.status(409).json({ error: 'Ya existe un registro con ese código o identificador único.' });
  if (err?.code === 'P2025') return res.status(404).json({ error: 'Registro no encontrado.' });
  if (err?.code === 'P2021' || err?.code === 'P2022') return res.status(500).json({ error: 'La base de datos no tiene las migraciones al día. Ejecuta: npx prisma migrate deploy', code: 'MIGRATION_PENDING' });
  console.error('[storefront]', err?.message || err);
  return res.status(500).json({ error: err?.message || 'Error interno del servidor.' });
}

/** Importa el catálogo EWB faltante. Solo inserta slugs inexistentes; jamás sobrescribe ediciones del admin. */
export async function importEwbCatalog(prisma) {
  const existing = new Set((await prisma.storefrontPlan.findMany({ select: { code: true } })).map((p) => p.code));
  let created = 0;
  const all = [
    ...DEFAULT_PLANS.map((p) => ({ ...p, kind: 'plan', category: 'Planes Cloud', summary: String(p.description || '').slice(0, 140), priceLabel: '', period: 'mes' })),
    ...EWB_CATALOG_SEED,
  ];
  for (const p of all) {
    if (existing.has(p.code)) continue;
    await prisma.storefrontPlan.create({
      data: {
        code: p.code, name: p.name, kind: p.kind || 'plan', category: p.category || '', summary: p.summary || '',
        longDescription: p.longDescription || '', icon: p.icon || '', color: p.color || '',
        badge: p.badge || '', popular: Boolean(p.popular), points: p.points ?? 0, monthlyDop: p.monthlyDop ?? 0,
        storageGb: p.storageGb || '', concurrentUsers: p.concurrentUsers || '', description: p.description || '',
        covers: JSON.stringify(p.covers || []), notCovered: JSON.stringify(p.notCovered || []),
        priceLabel: p.priceLabel || '', period: p.period || 'mes', conditions: p.conditions || '',
        active: p.active !== false, sortOrder: p.sortOrder ?? 0,
      },
    });
    existing.add(p.code);
    created += 1;
  }
  return created;
}

export async function ensureStorefrontSeed(prisma) {
  // Importación única al arrancar (marca en SiteSetting). Después solo con el botón/endpoint seguro.
  const done = await prisma.siteSetting.findUnique({ where: { key: 'catalog_seed_v1' } });
  if (!done) {
    const n = await importEwbCatalog(prisma);
    await prisma.siteSetting.create({ data: { key: 'catalog_seed_v1', value: new Date().toISOString() } });
    console.log(`[storefront] Catálogo EWB importado a Postgres (${n} registros nuevos).`);
  }

  const planCount = await prisma.storefrontPlan.count();
  if (planCount === 0) {
    for (const p of DEFAULT_PLANS) {
      await prisma.storefrontPlan.create({
        data: {
          code: p.code,
          name: p.name,
          badge: p.badge,
          popular: p.popular,
          points: p.points,
          monthlyDop: p.monthlyDop,
          storageGb: p.storageGb,
          concurrentUsers: p.concurrentUsers,
          description: p.description,
          covers: JSON.stringify(p.covers),
          notCovered: JSON.stringify(p.notCovered),
          active: p.active,
          sortOrder: p.sortOrder,
        },
      });
    }
    console.log('[storefront] Planes iniciales creados en Postgres.');
  }

  const existingCampaign = await prisma.campaignConfig.findUnique({ where: { slug: DEFAULT_CAMPAIGN.slug } });
  if (!existingCampaign) {
    await prisma.campaignConfig.create({
      data: {
        slug: DEFAULT_CAMPAIGN.slug,
        active: DEFAULT_CAMPAIGN.active,
        title: DEFAULT_CAMPAIGN.title,
        subtitle: DEFAULT_CAMPAIGN.subtitle,
        badgeLabel: DEFAULT_CAMPAIGN.badgeLabel,
        description: DEFAULT_CAMPAIGN.description,
        slotsTotal: DEFAULT_CAMPAIGN.slotsTotal,
        slotsRemaining: DEFAULT_CAMPAIGN.slotsRemaining,
        giveawaySlots: DEFAULT_CAMPAIGN.giveawaySlots,
        discountPct: DEFAULT_CAMPAIGN.discountPct,
        offerText: DEFAULT_CAMPAIGN.offerText,
        slotsSectionTitle: DEFAULT_CAMPAIGN.slotsSectionTitle,
        giveawayBadge: DEFAULT_CAMPAIGN.giveawayBadge,
        giveawayTitle: DEFAULT_CAMPAIGN.giveawayTitle,
        giveawayBody: DEFAULT_CAMPAIGN.giveawayBody,
        ctaPrimaryLabel: DEFAULT_CAMPAIGN.ctaPrimaryLabel,
        ctaSecondaryLabel: DEFAULT_CAMPAIGN.ctaSecondaryLabel,
        requirementsJson: JSON.stringify(DEFAULT_CAMPAIGN.requirements),
        legalDisclaimer: DEFAULT_CAMPAIGN.legalDisclaimer,
        footerNoticeActive: DEFAULT_CAMPAIGN.footerNoticeActive,
        footerNoticeTitle: DEFAULT_CAMPAIGN.footerNoticeTitle,
        footerNoticeBody: DEFAULT_CAMPAIGN.footerNoticeBody,
        instagramHandle: DEFAULT_CAMPAIGN.instagramHandle,
        instagramUrl: DEFAULT_CAMPAIGN.instagramUrl,
        slotsJson: JSON.stringify(DEFAULT_CAMPAIGN.slots),
      },
    });
    console.log('[storefront] Campaña inicial creada en Postgres.');
  }

  const bankCount = await prisma.bankAccount.count();
  if (bankCount === 0 && process.env.BANK_ACCOUNT) {
    await prisma.bankAccount.create({
      data: {
        alias: 'Principal (env)',
        bank: process.env.BANK_NAME || 'Banco Principal',
        holder: process.env.BANK_HOLDER || 'EWB SYSTEMS',
        accountNumber: process.env.BANK_ACCOUNT,
        accountType: process.env.BANK_ACCOUNT_TYPE || 'Cuenta Corriente',
        currency: 'DOP',
        initialBalance: 0,
        active: true,
        isDefault: true,
        sortOrder: 1,
      },
    });
    console.log('[teseo] Cuenta bancaria inicial migrada desde variables de entorno.');
  }
}

export function registerStorefrontRoutes({ app, prisma, authenticateToken, requireDbaRole }) {
  const adminGuard = [authenticateToken, requireDbaRole];

  // ── PÚBLICO (leído por ewbstorefront.com) ──
  app.get('/api/storefront/plans', async (req, res) => {
    try {
      const rows = await prisma.storefrontPlan.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: 'asc' }, { monthlyDop: 'asc' }],
      });
      res.json({ ok: true, plans: rows.map(formatPlan) });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.get('/api/storefront/campaign', async (req, res) => {
    try {
      const row = await prisma.campaignConfig.findUnique({ where: { slug: DEFAULT_CAMPAIGN.slug } });
      if (!row) return res.json({ ok: true, campaign: null });
      res.json({ ok: true, campaign: formatCampaign(row) });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: PLANES STOREFRONT ──
  app.get('/api/admin/storefront/plans', ...adminGuard, async (req, res) => {
    try {
      const rows = await prisma.storefrontPlan.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
      res.json({ ok: true, plans: rows.map(formatPlan) });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.post('/api/admin/storefront/plans', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const code = String(b.code || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      const name = String(b.name || '').trim();
      const monthlyDop = Number(b.monthlyDop);
      if (!code || !name || !Number.isFinite(monthlyDop) || monthlyDop < 0) {
        return res.status(400).json({ error: 'Código, nombre y mensualidad válida (>= 0) son obligatorios.' });
      }
      const created = await prisma.storefrontPlan.create({
        data: {
          code,
          name,
          badge: String(b.badge || '').trim(),
          popular: Boolean(b.popular),
          points: Math.max(0, parseInt(b.points, 10) || 0),
          monthlyDop,
          storageGb: String(b.storageGb || '').trim(),
          concurrentUsers: String(b.concurrentUsers || '').trim(),
          description: String(b.description ?? b.desc ?? '').trim(),
          covers: JSON.stringify(toStringList(b.covers)),
          notCovered: JSON.stringify(toStringList(b.notCovered)),
          kind: KINDS.includes(b.kind) ? b.kind : 'plan',
          category: String(b.category || '').trim().slice(0, 80),
          summary: String(b.summary || '').trim().slice(0, 160),
          longDescription: String(b.longDescription || '').trim().slice(0, 8000),
          icon: String(b.icon || '').trim().slice(0, 40),
          color: String(b.color || '').trim().slice(0, 30),
          priceLabel: String(b.priceLabel || '').trim().slice(0, 60),
          period: String(b.period || 'mes').trim().slice(0, 30),
          conditions: String(b.conditions || '').trim().slice(0, 1000),
          active: b.active !== false,
          sortOrder: parseInt(b.sortOrder, 10) || 0,
        },
      });
      res.status(201).json({ ok: true, plan: formatPlan(created) });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.put('/api/admin/storefront/plans/:id', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const data = {};
      if (b.code !== undefined) data.code = String(b.code).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      if (b.name !== undefined) data.name = String(b.name).trim();
      if (b.badge !== undefined) data.badge = String(b.badge).trim();
      if (b.popular !== undefined) data.popular = Boolean(b.popular);
      if (b.points !== undefined) data.points = Math.max(0, parseInt(b.points, 10) || 0);
      if (b.monthlyDop !== undefined) {
        const n = Number(b.monthlyDop);
        if (!Number.isFinite(n) || n < 0) return res.status(400).json({ error: 'Mensualidad inválida.' });
        data.monthlyDop = n;
      }
      if (b.storageGb !== undefined) data.storageGb = String(b.storageGb).trim();
      if (b.concurrentUsers !== undefined) data.concurrentUsers = String(b.concurrentUsers).trim();
      if (b.description !== undefined || b.desc !== undefined) data.description = String(b.description ?? b.desc ?? '').trim();
      if (b.covers !== undefined) data.covers = JSON.stringify(toStringList(b.covers));
      if (b.notCovered !== undefined) data.notCovered = JSON.stringify(toStringList(b.notCovered));
      if (b.kind !== undefined) data.kind = KINDS.includes(b.kind) ? b.kind : 'plan';
      if (b.category !== undefined) data.category = String(b.category).trim().slice(0, 80);
      if (b.summary !== undefined) data.summary = String(b.summary).trim().slice(0, 160);
      if (b.longDescription !== undefined) data.longDescription = String(b.longDescription).trim().slice(0, 8000);
      if (b.icon !== undefined) data.icon = String(b.icon).trim().slice(0, 40);
      if (b.color !== undefined) data.color = String(b.color).trim().slice(0, 30);
      if (b.priceLabel !== undefined) data.priceLabel = String(b.priceLabel).trim().slice(0, 60);
      if (b.period !== undefined) data.period = String(b.period).trim().slice(0, 30);
      if (b.conditions !== undefined) data.conditions = String(b.conditions).trim().slice(0, 1000);
      if (b.active !== undefined) data.active = Boolean(b.active);
      if (b.sortOrder !== undefined) data.sortOrder = parseInt(b.sortOrder, 10) || 0;

      const updated = await prisma.storefrontPlan.update({ where: { id: req.params.id }, data });
      res.json({ ok: true, plan: formatPlan(updated) });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.delete('/api/admin/storefront/plans/:id', ...adminGuard, async (req, res) => {
    try {
      await prisma.storefrontPlan.delete({ where: { id: req.params.id } });
      res.json({ ok: true, deletedId: req.params.id });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: CAMPAÑA COMPLETA (CUPOS, GANADORES, LOGOTIPOS Y AVISO INSTAGRAM) ──
  app.get('/api/admin/storefront/campaign', ...adminGuard, async (req, res) => {
    try {
      let row = await prisma.campaignConfig.findUnique({ where: { slug: DEFAULT_CAMPAIGN.slug } });
      if (!row) {
        await ensureStorefrontSeed(prisma);
        row = await prisma.campaignConfig.findUnique({ where: { slug: DEFAULT_CAMPAIGN.slug } });
      }
      res.json({ ok: true, campaign: row ? formatCampaign(row) : null });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.put('/api/admin/storefront/campaign', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const slotsTotal = Math.max(0, parseInt(b.slotsTotal ?? b.totalDirectSlots, 10) || 0);
      const rawRemaining = parseInt(b.slotsRemaining, 10);
      const slotsRemaining = Number.isFinite(rawRemaining) ? Math.min(slotsTotal, Math.max(0, rawRemaining)) : 0;
      const discountPct = Math.min(100, Math.max(0, parseInt(b.discountPct, 10) || 0));
      const slots = Array.isArray(b.slots) ? b.slots.map(formatSlot) : [];

      const payload = {
        active: Boolean(b.active),
        title: String(b.title || DEFAULT_CAMPAIGN.title).trim(),
        subtitle: String(b.subtitle || '').trim(),
        badgeLabel: String(b.badgeLabel ?? 'Edición Limitada').trim(),
        description: String(b.description || '').trim(),
        slotsTotal,
        slotsRemaining,
        giveawaySlots: Math.max(0, parseInt(b.giveawaySlots, 10) || 0),
        discountPct,
        offerText: String(b.offerText || '').trim(),
        slotsSectionTitle: String(b.slotsSectionTitle || '').trim(),
        giveawayBadge: String(b.giveawayBadge || 'Segunda Fase · Sorteo Oficial').trim(),
        giveawayTitle: String(b.giveawayTitle || '').trim(),
        giveawayBody: String(b.giveawayBody || '').trim(),
        ctaPrimaryLabel: String(b.ctaPrimaryLabel || 'Postular y Cotizar').trim(),
        ctaSecondaryLabel: String(b.ctaSecondaryLabel || 'Agendar Sesión de Evaluación').trim(),
        requirementsJson: JSON.stringify(toStringList(b.requirements)),
        legalDisclaimer: String(b.legalDisclaimer || '').trim(),
        footerNoticeActive: b.footerNoticeActive !== false,
        footerNoticeTitle: String(b.footerNoticeTitle || '').trim(),
        footerNoticeBody: String(b.footerNoticeBody || '').trim(),
        instagramHandle: String(b.instagramHandle || '').trim().slice(0, 80),
        instagramUrl: sanitizeHttpUrl(b.instagramUrl),
        slotsJson: JSON.stringify(slots),
      };

      const saved = await prisma.campaignConfig.upsert({
        where: { slug: DEFAULT_CAMPAIGN.slug },
        create: { slug: DEFAULT_CAMPAIGN.slug, ...payload },
        update: payload,
      });
      res.json({ ok: true, campaign: formatCampaign(saved) });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: CUENTAS BANCARIAS DINÁMICAS + SALDO VIVO + MOVIMIENTOS (TESEO) ──
  app.get('/api/admin/banks', ...adminGuard, async (req, res) => {
    try {
      const rows = await prisma.bankAccount.findMany({
        orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: {
          transactions: {
            select: { type: true, amountDop: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
      const banks = rows.map(({ transactions, ...bank }) => ({
        ...bank,
        ...computeBankStats(bank, transactions),
      }));
      res.json({ ok: true, banks });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.post('/api/admin/banks', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const bank = String(b.bank || '').trim();
      const holder = String(b.holder || '').trim();
      const accountNumber = String(b.accountNumber || '').trim();
      const initialBalance = Number(b.initialBalance ?? 0);
      if (!bank || !holder || !accountNumber) {
        return res.status(400).json({ error: 'Banco, titular y número de cuenta son obligatorios.' });
      }
      if (!Number.isFinite(initialBalance)) {
        return res.status(400).json({ error: 'El saldo inicial debe ser un número válido.' });
      }
      const makeDefault = Boolean(b.isDefault) || (await prisma.bankAccount.count()) === 0;
      const created = await prisma.$transaction(async (tx) => {
        if (makeDefault) await tx.bankAccount.updateMany({ data: { isDefault: false } });
        return tx.bankAccount.create({
          data: {
            alias: String(b.alias || '').trim(),
            bank,
            holder,
            accountNumber,
            accountType: String(b.accountType || 'Cuenta Corriente').trim(),
            currency: String(b.currency || 'DOP').trim().toUpperCase().slice(0, 6),
            initialBalance: round2(initialBalance),
            active: b.active !== false,
            isDefault: makeDefault,
            sortOrder: parseInt(b.sortOrder, 10) || 0,
          },
        });
      });
      res.status(201).json({ ok: true, bank: { ...created, ...computeBankStats(created, []) } });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.put('/api/admin/banks/:id', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const data = {};
      if (b.alias !== undefined) data.alias = String(b.alias).trim();
      if (b.bank !== undefined) data.bank = String(b.bank).trim();
      if (b.holder !== undefined) data.holder = String(b.holder).trim();
      if (b.accountNumber !== undefined) data.accountNumber = String(b.accountNumber).trim();
      if (b.accountType !== undefined) data.accountType = String(b.accountType).trim();
      if (b.currency !== undefined) data.currency = String(b.currency).trim().toUpperCase().slice(0, 6);
      if (b.initialBalance !== undefined) {
        const n = Number(b.initialBalance);
        if (!Number.isFinite(n)) return res.status(400).json({ error: 'Saldo inicial inválido.' });
        data.initialBalance = round2(n);
      }
      if (b.active !== undefined) data.active = Boolean(b.active);
      if (b.sortOrder !== undefined) data.sortOrder = parseInt(b.sortOrder, 10) || 0;
      if (b.isDefault !== undefined) data.isDefault = Boolean(b.isDefault);

      const updated = await prisma.$transaction(async (tx) => {
        if (data.isDefault === true) await tx.bankAccount.updateMany({ data: { isDefault: false } });
        return tx.bankAccount.update({ where: { id: req.params.id }, data });
      });
      const txs = await prisma.bankTransaction.findMany({
        where: { bankAccountId: updated.id },
        select: { type: true, amountDop: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      });
      res.json({ ok: true, bank: { ...updated, ...computeBankStats(updated, txs) } });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.delete('/api/admin/banks/:id', ...adminGuard, async (req, res) => {
    try {
      const txCount = await prisma.bankTransaction.count({ where: { bankAccountId: req.params.id } });
      if (txCount > 0) {
        return res.status(409).json({
          error: `Esta cuenta tiene ${txCount} movimiento(s) registrado(s). Desactívala en vez de borrarla para conservar el historial.`,
        });
      }
      await prisma.$transaction(async (tx) => {
        const deleted = await tx.bankAccount.delete({ where: { id: req.params.id } });
        if (deleted.isDefault) {
          const next = await tx.bankAccount.findFirst({ where: { active: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
          if (next) await tx.bankAccount.update({ where: { id: next.id }, data: { isDefault: true } });
        }
      });
      res.json({ ok: true, deletedId: req.params.id });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: TRANSFERENCIA INTERNA ATÓMICA ENTRE CUENTAS REALES ──
  app.post('/api/admin/banks/transfer', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const fromBankId = String(b.fromBankId || '').trim();
      const toBankId = String(b.toBankId || '').trim();
      const amountDop = round2(b.amountDop);
      const concept = String(b.concept || '').trim().slice(0, 180);
      if (!fromBankId || !toBankId || fromBankId === toBankId || !(amountDop > 0)) {
        return res.status(400).json({ error: 'Selecciona dos cuentas distintas y un monto mayor a 0.' });
      }
      const [fromBank, toBank] = await Promise.all([
        prisma.bankAccount.findUnique({ where: { id: fromBankId } }),
        prisma.bankAccount.findUnique({ where: { id: toBankId } }),
      ]);
      if (!fromBank || !toBank) return res.status(404).json({ error: 'Cuenta origen o destino no encontrada.' });
      if (fromBank.currency !== toBank.currency) {
        return res.status(400).json({ error: `Las cuentas tienen monedas distintas (${fromBank.currency} vs ${toBank.currency}). Registra los movimientos por separado.` });
      }
      const ref = String(b.reference || `TRF-${Date.now().toString().slice(-6)}`).trim().slice(0, 80);
      const label = concept || `Transferencia interna ${fromBank.bank} → ${toBank.bank}`;
      const actor = req.user?.email || req.user?.name || 'ADMIN';
      await prisma.$transaction([
        prisma.bankTransaction.create({
          data: { bankAccountId: fromBank.id, type: 'EGRESO', amountDop, concept: `${label} (Salida)`, reference: ref, createdBy: actor },
        }),
        prisma.bankTransaction.create({
          data: { bankAccountId: toBank.id, type: 'INGRESO', amountDop, concept: `${label} (Entrada)`, reference: ref, createdBy: actor },
        }),
      ]);
      res.status(201).json({ ok: true, reference: ref });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: MOVIMIENTOS POR CUENTA BANCARIA ──
  app.get('/api/admin/banks/:id/transactions', ...adminGuard, async (req, res) => {
    try {
      const bank = await prisma.bankAccount.findUnique({ where: { id: req.params.id } });
      if (!bank) return res.status(404).json({ error: 'Cuenta bancaria no encontrada.' });
      const allForStats = await prisma.bankTransaction.findMany({
        where: { bankAccountId: bank.id },
        select: { type: true, amountDop: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      });
      const transactions = await prisma.bankTransaction.findMany({
        where: { bankAccountId: bank.id },
        include: {
          client: { select: { id: true, name: true } },
          paymentRecord: { select: { id: true, kind: true, reference: true, periodFrom: true, periodTo: true, hash: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      });
      res.json({ ok: true, bank: { ...bank, ...computeBankStats(bank, allForStats) }, transactions });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.post('/api/admin/banks/:id/transactions', ...adminGuard, async (req, res) => {
    try {
      const bank = await prisma.bankAccount.findUnique({ where: { id: req.params.id } });
      if (!bank) return res.status(404).json({ error: 'Cuenta bancaria no encontrada.' });
      const b = req.body || {};
      const type = String(b.type || 'INGRESO').toUpperCase() === 'EGRESO' ? 'EGRESO' : 'INGRESO';
      const amountDop = round2(b.amountDop);
      const concept = String(b.concept || '').trim().slice(0, 200);
      if (!(amountDop > 0) || !concept) {
        return res.status(400).json({ error: 'Monto mayor a 0 y concepto son obligatorios.' });
      }
      const created = await prisma.bankTransaction.create({
        data: {
          bankAccountId: bank.id,
          type,
          amountDop,
          concept,
          reference: String(b.reference || '').trim().slice(0, 100),
          paymentCode: String(b.paymentCode || '').trim().slice(0, 40),
          clientId: b.clientId ? String(b.clientId).trim() : null,
          createdBy: req.user?.email || req.user?.name || 'ADMIN',
        },
        include: {
          client: { select: { id: true, name: true } },
          paymentRecord: { select: { id: true, kind: true, reference: true, periodFrom: true, periodTo: true, hash: true } },
        },
      });
      const allForStats = await prisma.bankTransaction.findMany({
        where: { bankAccountId: bank.id },
        select: { type: true, amountDop: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      });
      res.status(201).json({ ok: true, transaction: created, bank: { ...bank, ...computeBankStats(bank, allForStats) } });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── Ajustes globales (contacto oficial, redes, nombre visible) ──
  const SETTING_KEYS = ['displayName', 'contactPhone', 'contactEmail', 'instagramHandle', 'instagramUrl'];
  const readSettings = async () => {
    const rows = await prisma.siteSetting.findMany({ where: { key: { in: SETTING_KEYS } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  };
  app.get('/api/storefront/settings', async (req, res) => {
    try { res.json({ ok: true, settings: await readSettings() }); } catch (err) { sendStorefrontErr(res, err); }
  });
  app.put('/api/admin/storefront/settings', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      for (const key of SETTING_KEYS) {
        if (b[key] === undefined) continue;
        let value = String(b[key]).trim().slice(0, 200);
        if (key === 'instagramUrl') value = sanitizeHttpUrl(value);
        if (key === 'contactPhone') value = value.replace(/[^\d+]/g, '');
        await prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
      }
      res.json({ ok: true, settings: await readSettings() });
    } catch (err) { sendStorefrontErr(res, err); }
  });
  app.post('/api/admin/storefront/import-catalog', ...adminGuard, async (req, res) => {
    try { res.json({ ok: true, created: await importEwbCatalog(prisma) }); } catch (err) { sendStorefrontErr(res, err); }
  });

  // Gancho para la futura lectura automática de correos de alerta del banco (n8n, Apps Script, etc.).
  // Registra el ingreso como EMAIL_ALERT; la conciliación (código EWB-XXXXX + referencia) y la confirmación siguen siendo
  // un clic del admin en /api/admin/payments/verify. Requiere BANK_ALERT_TOKEN en el servidor (sin él, queda deshabilitado).
  // OJO: al confirmar el pago se crea su propio movimiento; no activar este gancho hasta implementar el emparejamiento.
  app.post('/api/webhooks/bank-alert', async (req, res) => {
    try {
      const expected = process.env.BANK_ALERT_TOKEN;
      const given = String(req.headers['x-alert-token'] || '');
      if (!expected || given.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
        return res.status(401).json({ error: 'Token inválido o webhook no configurado.', code: 'TOKEN_INVALID' });
      }
      const b = req.body || {};
      const amountDop = round2(b.amountDop);
      if (!b.bankAccountId || !(amountDop > 0)) return res.status(400).json({ error: 'bankAccountId y amountDop (>0) requeridos.' });
      const bank = await prisma.bankAccount.findUnique({ where: { id: String(b.bankAccountId) } });
      if (!bank) return res.status(404).json({ error: 'Cuenta bancaria no encontrada.' });
      const tx = await prisma.bankTransaction.create({
        data: { bankAccountId: bank.id, type: 'INGRESO', amountDop, concept: String(b.concept || 'Alerta de banco').slice(0, 200), reference: String(b.reference || '').slice(0, 100), paymentCode: String(b.paymentCode || '').slice(0, 40), createdBy: 'EMAIL_ALERT', source: 'EMAIL_ALERT' },
      });
      res.status(201).json({ ok: true, id: tx.id });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  app.delete('/api/admin/banks/:bankId/transactions/:txId', ...adminGuard, async (req, res) => {
    try {
      const tx = await prisma.bankTransaction.findFirst({
        where: { id: req.params.txId, bankAccountId: req.params.bankId },
      });
      if (!tx) return res.status(404).json({ error: 'Movimiento no encontrado.' });
      if (tx.paymentRecordId) {
        return res.status(409).json({
          error: 'Este movimiento proviene del libro inmutable Teseo y no puede eliminarse. Registra un EGRESO de reversión si corresponde.',
        });
      }
      await prisma.bankTransaction.delete({ where: { id: tx.id } });
      res.json({ ok: true, deletedId: tx.id });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: VERIFICADOR DE ENTRADAS / PAGOS (código EWB-XXXXX, referencia, ID, hash o cliente) ──
  app.get('/api/admin/payments/verify', ...adminGuard, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().slice(0, 120);
      const needle = q.toLowerCase();
      const ewbMatch = q.match(/^EWB-([A-Za-z0-9]{2,12})$/i);
      const codeSuffix = ewbMatch ? ewbMatch[1].toLowerCase() : '';

      const [pendingMsgs, paymentRows, txRows] = await Promise.all([
        prisma.supportMessage.findMany({
          where: { kind: 'TRANSFERENCIA', handled: false },
          include: { client: { select: { id: true, name: true, monthlyFee: true } } },
          orderBy: { createdAt: 'desc' },
          take: 150,
        }),
        prisma.paymentRecord.findMany({
          where: q ? {
            OR: [
              { id: q },
              { reference: q },
              { hash: { startsWith: q } },
            ],
          } : undefined,
          include: {
            client: { select: { id: true, name: true } },
            bankAccount: { select: { id: true, bank: true, alias: true, currency: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: q ? 50 : 20,
        }),
        prisma.bankTransaction.findMany({
          include: {
            bankAccount: { select: { id: true, bank: true, alias: true, currency: true } },
            client: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: q ? 200 : 25,
        }),
      ]);

      // Si hay búsqueda, también trae últimos 200 PaymentRecord para filtro case-insensitive (compatible Postgres y SQLite).
      const broadPayments = q
        ? await prisma.paymentRecord.findMany({
            include: {
              client: { select: { id: true, name: true } },
              bankAccount: { select: { id: true, bank: true, alias: true, currency: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 200,
          })
        : [];

      const byPayId = new Map();
      for (const p of [...paymentRows, ...broadPayments]) byPayId.set(p.id, p);

      const matchesClientCode = (clientId) => {
        if (!clientId) return false;
        const code = `ewb-${clientId.slice(-5).toLowerCase()}`;
        return code.includes(needle) || (codeSuffix && clientId.toLowerCase().endsWith(codeSuffix));
      };

      const pendingTransfers = pendingMsgs
        .map((m) => {
          const d = safeObj(m.body);
          const transferCode = d.paymentCode || (m.clientId ? `EWB-${m.clientId.slice(-5).toUpperCase()}` : '');
          return {
            id: m.id,
            clientId: m.clientId,
            clientName: m.client?.name || 'Cliente',
            transferCode,
            amountDop: Number(d.amount) || 0,
            months: Number(d.months) || 1,
            reference: String(d.reference || ''),
            bank: String(d.bank || ''),
            bankAccountId: d.bankAccountId || null,
            periodTo: String(d.periodTo || ''),
            createdAt: m.createdAt,
          };
        })
        .filter((t) => !q || [t.id, t.transferCode, t.reference, t.bank, t.clientName].some((v) => String(v || '').toLowerCase().includes(needle)) || matchesClientCode(t.clientId));

      const payments = [...byPayId.values()]
        .filter((p) => !q || [p.id, p.reference, p.hash, p.bank, p.client?.name, p.periodFrom, p.periodTo].some((v) => String(v || '').toLowerCase().includes(needle)) || matchesClientCode(p.clientId))
        .map((p) => ({
          id: p.id,
          clientId: p.clientId,
          clientName: p.client?.name || 'Cliente',
          transferCode: `EWB-${p.clientId.slice(-5).toUpperCase()}`,
          kind: p.kind,
          amountDop: p.amountDop,
          monthsCovered: p.monthsCovered,
          periodFrom: p.periodFrom,
          periodTo: p.periodTo,
          reference: p.reference,
          bank: p.bank,
          bankAccount: p.bankAccount,
          hash: p.hash,
          createdAt: p.createdAt,
        }));

      const transactions = txRows
        .filter((t) => !q || [t.id, t.reference, t.paymentCode, t.concept, t.client?.name, t.bankAccount?.bank, t.bankAccount?.alias].some((v) => String(v || '').toLowerCase().includes(needle)) || matchesClientCode(t.clientId));

      res.json({ ok: true, query: q, pendingTransfers, payments, transactions });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });

  // ── ADMIN: POLÍTICA DE CORTE POR CLIENTE (TESEO) ──
  app.patch('/api/admin/clients/:id/billing-policy', ...adminGuard, async (req, res) => {
    try {
      const b = req.body || {};
      const data = {};
      if (b.suspendAfterMonths !== undefined) {
        const m = Number(b.suspendAfterMonths);
        if (!Number.isInteger(m) || m < 1 || m > 12) {
          return res.status(400).json({ error: 'suspendAfterMonths debe ser un entero entre 1 y 12.' });
        }
        data.suspendAfterMonths = m;
      }
      if (b.suspendAfterDays !== undefined) {
        if (b.suspendAfterDays === null || b.suspendAfterDays === '' || Number(b.suspendAfterDays) === 0) {
          data.suspendAfterDays = null;
        } else {
          const d = Number(b.suspendAfterDays);
          if (!Number.isInteger(d) || d < 1 || d > 365) {
            return res.status(400).json({ error: 'suspendAfterDays debe estar entre 1 y 365 (o vacío).' });
          }
          data.suspendAfterDays = d;
        }
      }
      if (Object.keys(data).length === 0) {
        return res.status(400).json({ error: 'Indica suspendAfterMonths o suspendAfterDays.' });
      }
      const updated = await prisma.client.update({
        where: { id: req.params.id },
        data,
        select: { id: true, name: true, suspendAfterMonths: true, suspendAfterDays: true },
      });
      res.json({ ok: true, client: updated });
    } catch (err) {
      sendStorefrontErr(res, err);
    }
  });
}