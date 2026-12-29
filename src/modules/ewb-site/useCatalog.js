import { useEffect, useState } from 'react';
import { titaniumApi } from '@/services/titaniumApi.js';
// Fallback TEMPORAL de solo lectura si la API no responde (la BD es la fuente de verdad).
import { EWB_CATALOG_SEED } from '../../../Servidor/ewbCatalogSeed.js';

const normalize = (p) => ({ ...p, slug: p.slug || p.code, kind: p.kind || 'plan', covers: p.covers || [], notCovered: p.notCovered || [], description: p.description || '', summary: p.summary || '' });

export function useCatalog() {
  const [state, setState] = useState({ items: [], loading: true, offline: false });
  useEffect(() => {
    let alive = true;
    titaniumApi.publicStorefrontPlans()
      .then((r) => { if (alive) setState({ items: (r.plans || []).map(normalize), loading: false, offline: false }); })
      .catch(() => { if (alive) setState({ items: EWB_CATALOG_SEED.map((p) => normalize({ ...p, active: true })), loading: false, offline: true }); });
    return () => { alive = false; };
  }, []);
  return state;
}

export const KIND_LABEL = { plan: 'Plan', producto: 'Producto', servicio: 'Servicio' };
export const priceText = (p) => (p.priceLabel || (Number(p.monthlyDop) > 0 ? `RD$ ${Number(p.monthlyDop).toLocaleString('es-DO')} / ${p.period || 'mes'}` : 'Cotizar plan'));
