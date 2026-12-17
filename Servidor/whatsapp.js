// Servidor/whatsapp.js — avisos por WhatsApp Cloud API con fallback limpio.
// Sin credenciales (WHATSAPP_CLOUD_TOKEN / WHATSAPP_PHONE_NUMBER_ID) el mensaje NO se envía:
// queda en WhatsAppOutbox con estado PENDIENTE_CREDENCIALES y el CRM ofrece un enlace wa.me manual.

/** Normaliza a dígitos con código de país. 10 dígitos => se asume +1 (RD/EE.UU.). '' si no es válido. */
export function normalizePhone(raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 10) d = `1${d}`;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

/** Única variable del número del propietario: VITE_OWNER_WHATSAPP (la misma que lee el frontend). */
export const ownerNumber = () => normalizePhone(process.env.VITE_OWNER_WHATSAPP || process.env.OWNER_WHATSAPP_NUMBER);

export const waLink = (to, text) => {
  const n = normalizePhone(to);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
};

const configured = () => Boolean(process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

/**
 * @param {object} p
 * @param {import('@prisma/client').PrismaClient} p.prisma
 * @param {'CLIENTE'|'DUENO'} p.audience
 * @param {string} p.to        Teléfono destino (cualquier formato).
 * @param {string} p.text      Texto libre (válido dentro de la ventana de 24 h).
 * @param {{name:string, params:string[]}} [p.template]  Plantilla aprobada (necesaria para iniciar conversación).
 * @param {string} [p.quoteId]
 * @returns {Promise<{status:string, error:string}>}
 */
export async function sendWhatsApp({ prisma, audience, to, text, template, quoteId }) {
  const number = normalizePhone(to);
  let status = 'PENDIENTE_CREDENCIALES';
  let error = '';

  if (!number) {
    status = 'FALLIDO';
    error = 'Número de destino inválido o no configurado.';
  } else if (configured()) {
    try {
      const version = process.env.WHATSAPP_API_VERSION || 'v21.0';
      const body = template
        ? {
            messaging_product: 'whatsapp', to: number, type: 'template',
            template: {
              name: template.name, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'es' },
              components: [{ type: 'body', parameters: template.params.map((t) => ({ type: 'text', text: String(t).slice(0, 1000) })) }]
            }
          }
        : { messaging_product: 'whatsapp', to: number, type: 'text', text: { body: text.slice(0, 4000) } };
      const res = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) status = 'ENVIADO';
      else {
        status = 'FALLIDO';
        error = (await res.text()).slice(0, 300);
      }
    } catch (e) {
      status = 'FALLIDO';
      error = e.message;
    }
  }

  try {
    await prisma.whatsAppOutbox.create({ data: { audience, toNumber: number || String(to || ''), body: text, status, error, quoteId: quoteId || null } });
  } catch (e) {
    console.error('[whatsapp] no se pudo registrar en WhatsAppOutbox:', e.message);
  }
  return { status, error };
}
