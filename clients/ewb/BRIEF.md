# BRIEF — EWB · Efficient Workflow Builder

Cliente propio (la marca madre). Sitio institucional + catálogo de servicios + planes + portal del cliente.

- **No es e-commerce**: no usa catálogo de productos ni carrito. Todo el sitio lo aporta el módulo `ewb-site`.
- **Copy editable sin código**: `content/site.yaml`, `content/legal.yaml`, `activeCampaign.json`.
- **Campaña**: cambiar `activeCampaign.json` (status `ACTIVA` | `CERRADA`, cupos, oferta). Controla `/campana` y el banner del Hero.
- **Backend**: `Servidor/index.js` (URL vía `VITE_API_URL`).
- **Identidad**: Navy `#0B132B`, Azul Eléctrico `#1D4ED8`, Verde Esmeralda `#10B981` (solo en `src/themes/ewb/theme.css`).
