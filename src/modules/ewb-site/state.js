const DEFAULT_CONFIG = {
  whatsappNumber: '1809047554',
  whatsappDisplay: '+1 (809) 047-554',
  videocallUrl: '',
  bankAccount: {
    bank: 'Banco Popular / Banreservas (Pago al Instante BCRD)',
    holder: 'EWB SYSTEMS — Efficient Workflow Builder',
    accountNumber: '839-441029-4',
    accountType: 'Cuenta Corriente Empresarial',
  },
};

const DEFAULT_CAMPAIGN = {
  active: true,
  title: 'Campaña Empresas Fundadoras 2026',
  totalDirectSlots: 6,
  slotsRemaining: 4,
  instagramGiveawaySlots: 10,
  discountPct: 50,
};

export function getSiteConfig() {
  try {
    const raw = localStorage.getItem('ewb_site_config');
    if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_CONFIG;
}

export function saveSiteConfig(patch = {}) {
  const cleanPatch = Object.fromEntries(
    Object.entries(patch || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const next = { ...getSiteConfig(), ...cleanPatch };
  try {
    localStorage.setItem('ewb_site_config', JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function setSiteConfig(patch) {
  return saveSiteConfig(patch);
}

export function getWhatsAppHref(customMessage = '') {
  const cfg = getSiteConfig();
  const digits = String(cfg.whatsappNumber || '1809047554').replace(/\D/g, '');
  const msg =
    customMessage ||
    'Hola EWB SYSTEMS, vengo desde su web oficial y me gustaría solicitar información / cotización.';
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function getCampaign() {
  try {
    const raw = localStorage.getItem('ewb_campaign_config');
    if (raw) return { ...DEFAULT_CAMPAIGN, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_CAMPAIGN;
}

export function setCampaign(patch = {}) {
  const next = { ...getCampaign(), ...patch };
  try {
    localStorage.setItem('ewb_campaign_config', JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function saveCampaign(patch) {
  return setCampaign(patch);
}

export function isCampaignActive() {
  return Boolean(getCampaign().active);
}
