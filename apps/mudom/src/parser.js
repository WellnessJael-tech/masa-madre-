// Parser determinista (sin IA, sin costos) para respuestas de clientes en español.
export const QUESTIONS = [
  '1. Nombre completo',
  '2. Dirección de ORIGEN (texto o link de Google Maps)',
  '3. Dirección de DESTINO (texto o link de Google Maps)',
  '4. Fecha de la mudanza',
  '5. Hora preferida',
  '6. Tipo de inmueble (apartamento, casa, oficina) y piso / si hay ascensor',
  '7. Lista de muebles y objetos (ej. 1 nevera, 2 camas, sofá, 10 cajas)',
];
export const questionTemplate = () => `Hola, para cotizarte necesito estos datos:\n\n${QUESTIONS.join('\n')}`;

const FURNITURE = ['nevera', 'refrigerador', 'estufa', 'lavadora', 'secadora', 'aire acondicionado', 'cama', 'colchon', 'colchón', 'sofa', 'sofá', 'mueble', 'comedor', 'mesa', 'silla', 'escritorio', 'closet', 'armario', 'gabinete', 'tv', 'televisor', 'television', 'televisión', 'cómoda', 'comoda', 'librero', 'estante', 'caja', 'cajas', 'espejo', 'bicicleta', 'piano', 'caja fuerte', 'planta', 'cuadro'];
const MONTHS = { enero: '01', febrero: '02', marzo: '03', abril: '04', mayo: '05', junio: '06', julio: '07', agosto: '08', septiembre: '09', setiembre: '09', octubre: '10', noviembre: '11', diciembre: '12' };
const NUM_WORDS = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };

const isUrl = (s) => /https?:\/\/\S+/i.test(s);
const mapLinks = (t) => [...t.matchAll(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|waze\.com)[^\s]*/gi)].map((m) => m[0]);

function answersByNumber(text) {
  const map = {};
  const re = /(?:^|\n)\s*(\d{1,2})\s*[.)\-:]\s*([^\n]*(?:\n(?!\s*\d{1,2}\s*[.)\-:])[^\n]*)*)/g;
  for (const m of text.matchAll(re)) map[Number(m[1])] = m[2].replace(/\s+/g, ' ').trim();
  return map;
}

export function parseItems(raw = '') {
  const found = [];
  const lower = raw.toLowerCase();
  for (const word of FURNITURE) {
    const re = new RegExp(`(?:(\\d{1,3}|${Object.keys(NUM_WORDS).join('|')})\\s*(?:x\\s*)?)?${word}(?:s|es)?(?![a-záéíóúñ])`, 'gi');
    for (const m of lower.matchAll(re)) {
      const q = m[1] ? (NUM_WORDS[m[1]] ?? Number(m[1])) : 1;
      const name = word.replace(/^caja$/, 'caja').replace(/^cajas$/, 'caja');
      const existing = found.find((f) => f.name === name);
      if (existing) existing.qty = Math.max(existing.qty, q); else found.push({ name, qty: q });
    }
  }
  return found;
}

export function parseDate(raw = '') {
  const t = raw.toLowerCase();
  let m = t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = t.match(/(\d{1,2})\s+de\s+([a-záéíóú]+)(?:\s+(?:de\s+)?(\d{4}))?/);
  if (m && MONTHS[m[2]]) {
    const now = new Date();
    let year = Number(m[3]) || now.getFullYear();
    // Sin año explícito y la fecha ya pasó este año → se asume el próximo.
    if (!m[3] && new Date(year, Number(MONTHS[m[2]]) - 1, Number(m[1]), 23, 59) < now) year += 1;
    return `${year}-${MONTHS[m[2]]}-${m[1].padStart(2, '0')}`;
  }
  return '';
}

export function parseTime(raw = '') {
  const m = raw.toLowerCase().match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|de la mañana|de la tarde|de la noche)?/);
  if (!m || !m[1]) return '';
  let h = Number(m[1]); const min = m[2] || '00';
  const suf = m[3] || '';
  if (/p|tarde|noche/.test(suf) && h < 12) h += 12;
  if (/a|mañana/.test(suf) && h === 12) h = 0;
  return h <= 23 ? `${String(h).padStart(2, '0')}:${min}` : '';
}

/** Devuelve campos detectados + lista de los que faltan (para corrección rápida en pantalla). */
export function parseClientReply(text = '') {
  const t = String(text);
  const a = answersByNumber(t);
  const phones = [...t.matchAll(/(?:\+?1[\s-]?)?\(?(8[024]9)\)?[\s.-]?(\d{3})[\s.-]?(\d{4})/g)].map((m) => `${m[1]}-${m[2]}-${m[3]}`);
  const links = mapLinks(t);
  const byKey = (re) => (t.match(re) || [])[1]?.trim() || '';
  const origin = a[2] || byKey(/origen\s*[:\-]\s*([^\n]+)/i);
  const destination = a[3] || byKey(/destino\s*[:\-]\s*([^\n]+)/i);
  const name = a[1] || byKey(/nombre(?: completo)?\s*[:\-]\s*([^\n]+)/i);
  const prop = a[6] || '';
  const propertyType = (prop.match(/apartamento|casa|oficina|local|villa|penthouse|torre/i) || [''])[0].toLowerCase();
  const itemsSource = a[7] || byKey(/(?:muebles|objetos|inventario)\s*[:\-]\s*([^\n]+)/i) || t;
  const fields = {
    clientName: name,
    phone: phones[0] || '',
    origin: isUrl(origin) ? '' : origin,
    destination: isUrl(destination) ? '' : destination,
    mapLinks: links,
    date: parseDate(a[4] || t),
    time: parseTime(a[5] || ''),
    propertyType,
    notes: prop,
    items: parseItems(itemsSource),
  };
  const missing = ['clientName', 'phone', 'origin', 'destination', 'date', 'time'].filter((k) => !fields[k] && !(k === 'origin' && links.length) && !(k === 'destination' && links.length > 1));
  return { fields, missing };
}
