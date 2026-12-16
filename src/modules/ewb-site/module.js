/**
 * Manifiesto del módulo ewb-site. MÓDULO PURO — sin JSX.
 *
 * Sitio institucional de EWB: Hero, motores, servicios, planes, campaña,
 * nosotros, legal y portal del cliente. Todo el copy sale de
 * clients/<slug>/content/*.yaml y activeCampaign.json (vía core/lib/clientData).
 */
export default {
  id: 'ewb-site',
  version: '1.0.0',

  requires: [],
  conflictsWith: [],
  optional: [],
  provides: ['site.ewb'],
  ports: [],
  slots: [],

  configSchema: {
    whatsappMessage: { type: 'string', default: 'Hola, quiero información sobre EWB.' },
    videocallUrl: { type: 'string', default: '' },
  },

  manageableBy: 'operator',

  load: () => import('./index.jsx'),
}
