const DEFAULT_CONFIG = {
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

/**
 * Número del propietario: ÚNICA fuente = variable de entorno VITE_OWNER_WHATSAPP
 * (el backend lee la misma). 10 dígitos se asumen +1 (RD). Sin valor válido devuelve null.
 */
export function getOwnerWhatsAppNumber() {
  let d = String(import.meta.env.VITE_OWNER_WHATSAPP || '').replace(/\D/g, '');
  if (d.length === 10) d = '1' + d;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

let warned = false;
/** Enlace wa.me al propietario. Si el número no está configurado, cae al formulario de contacto (nunca un botón muerto). */
export function getWhatsAppHref(customMessage = '') {
  const number = getOwnerWhatsAppNumber();
  if (!number) {
    if (!warned) {
      warned = true;
      console.warn('[EWB] VITE_OWNER_WHATSAPP no está configurado o es inválido; los botones de WhatsApp apuntan al formulario de contacto.');
    }
    return '/nosotros#discovery';
  }
  const msg = customMessage || 'Hola EWB SYSTEMS, vengo desde su web oficial y me gustaría solicitar información / cotización.';
  return `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
}

export function getWhatsAppDisplay() {
  const n = getOwnerWhatsAppNumber();
  return n ? `+${n.slice(0, 1)} (${n.slice(1, 4)}) ${n.slice(4, 7)}-${n.slice(7)}` : '';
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
