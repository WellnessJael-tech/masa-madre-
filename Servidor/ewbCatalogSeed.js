// Servidor/ewbCatalogSeed.js — catálogo inicial importado desde EWB (ServiciosPage/HomePage).
// Se inserta SOLO si el slug no existe; nunca pisa ediciones hechas desde Titanium.
export const EWB_CATALOG_SEED = [
  {
    "code": "b1",
    "name": "Sistema Web / E-Commerce Automatizado Base",
    "kind": "producto",
    "category": "Sistemas a medida",
    "badge": "Producto B1 · Arranque Automatizado",
    "summary": "Landing page de alta conversión o tienda online conectada a flujos automatizados de pedidos, citas y WhatsApp.",
    "description": "Landing page de alta conversión o tienda online conectada a flujos automatizados de pedidos, citas y WhatsApp.",
    "longDescription": "Landing page de alta conversión o tienda online conectada a flujos automatizados de pedidos, citas y WhatsApp.\n\nRango de inversión: RD$ 30,000 – RD$ 45,000. Con descuento fundador desde RD$ 15,000.",
    "covers": [
      "Diseño web arquitectónico responsive (móvil y escritorio)",
      "Flujo automatizado de pedidos, reservas o cotizaciones",
      "Despliegue en AWS Amplify con SSL y latencia <40ms"
    ],
    "notCovered": [
      "NO incluye panel administrativo propio (se gestiona ligero)",
      "NO incluye contabilidad fiscal, nómina ni inventario multi-sucursal"
    ],
    "priceLabel": "RD$ 30,000 – RD$ 45,000",
    "period": "único",
    "conditions": "Código fuente libre a los 12 meses. Al crecer tu operación, subes a B2 pagando solo la diferencia menos descuento por antigüedad.",
    "icon": "package",
    "color": "blue",
    "sortOrder": 100
  },
  {
    "code": "b2",
    "name": "Plataforma Web + Panel Administrativo Completo",
    "kind": "producto",
    "category": "Sistemas a medida",
    "badge": "Producto B2 · Control & Panel Admin",
    "summary": "Todo lo de B1 más tu centro de control para administrar pedidos, clientes, gráficas y cambiar banners o fotos sin costo extra.",
    "description": "Todo lo de B1 más tu centro de control para administrar pedidos, clientes, gráficas y cambiar banners o fotos sin costo extra.",
    "longDescription": "Todo lo de B1 más tu centro de control para administrar pedidos, clientes, gráficas y cambiar banners o fotos sin costo extra.\n\nRango de inversión: RD$ 45,000 – RD$ 75,000. Con descuento fundador desde RD$ 22,500.",
    "covers": [
      "Todo lo incluido en el Producto B1",
      "Panel Administrativo para gestionar pedidos, estados y clientes",
      "Gráficas en tiempo real + edición libre de banners y catálogo"
    ],
    "notCovered": [
      "NO incluye contabilidad fiscal completa (NCF/DGII) ni nómina",
      "Límite estándar de hasta 5 roles administrativos"
    ],
    "priceLabel": "RD$ 45,000 – RD$ 75,000",
    "period": "único",
    "conditions": "Código fuente libre a los 14 meses. Cuando necesites ERP interno y facturación automatizada, asciendes a B3 con descuento de fidelidad.",
    "icon": "package",
    "color": "blue",
    "sortOrder": 101
  },
  {
    "code": "b3",
    "name": "Sistema Interno ERP / CRM a Medida",
    "kind": "producto",
    "category": "Sistemas a medida",
    "badge": "Producto B3 · Operación Empresarial",
    "summary": "Software operativo centralizado para controlar inventarios, facturación, cobros recurrentes, empleados y sucursales.",
    "description": "Software operativo centralizado para controlar inventarios, facturación, cobros recurrentes, empleados y sucursales.",
    "longDescription": "Software operativo centralizado para controlar inventarios, facturación, cobros recurrentes, empleados y sucursales.\n\nRango de inversión: RD$ 90,000 – RD$ 160,000. Con descuento fundador desde RD$ 45,000.",
    "covers": [
      "Módulos ERP/CRM diseñados exactamente para tu flujo",
      "Control de inventarios, facturación y alertas de cobro/mora",
      "Permisos por departamento y bitácora de auditoría inmutable"
    ],
    "notCovered": [
      "NO incluye App móvil nativa iOS/Android",
      "Integraciones bancarias o ERPs externos se cotizan por tamaño"
    ],
    "priceLabel": "RD$ 90,000 – RD$ 160,000",
    "period": "único",
    "conditions": "Código fuente libre a los 18 meses. Para integrar App móvil, APIs públicas y múltiples unidades, evolucionas a B4.",
    "icon": "package",
    "color": "blue",
    "sortOrder": 102
  },
  {
    "code": "b4-bk",
    "name": "Suite Integral (Web + ERP + App) y Sistemas de Alto Impacto",
    "kind": "producto",
    "category": "Sistemas a medida",
    "badge": "Productos B4 & Especial BK",
    "summary": "Ecosistemas completos o plataformas especiales (BK) que manejan tráfico masivo o generan ahorros millonarios a la empresa.",
    "description": "Ecosistemas completos o plataformas especiales (BK) que manejan tráfico masivo o generan ahorros millonarios a la empresa.",
    "longDescription": "Ecosistemas completos o plataformas especiales (BK) que manejan tráfico masivo o generan ahorros millonarios a la empresa.\n\nRango de inversión: RD$ 180,000+ / Cotización BK. Con descuento fundador desde RD$ 90,000.",
    "covers": [
      "Web Storefront + ERP Corporativo + App / APIs conectadas",
      "Delimitación exacta por consumo, tráfico y ahorro generado",
      "Cluster de base de datos cifrado AES-256 y liberación de código"
    ],
    "notCovered": [
      "Costos de licencias de terceros (pasarelas, SMS masivos, etc.)"
    ],
    "priceLabel": "RD$ 180,000+ / Cotización BK",
    "period": "único",
    "conditions": "Código fuente libre a los 24 meses. Se cotiza directamente mediante Auditoría Técnica de 1 hora.",
    "icon": "package",
    "color": "blue",
    "sortOrder": 103
  },
  {
    "code": "titanium",
    "name": "Titanium Core ERP",
    "kind": "producto",
    "category": "Motores EWB",
    "badge": "Núcleo Operativo",
    "summary": "Control centralizado de clientes, suscripciones, inventarios, proyectos y métricas ejecutivas en tiempo real.",
    "description": "Control centralizado de clientes, suscripciones, inventarios, proyectos y métricas ejecutivas en tiempo real.",
    "longDescription": "Control centralizado de clientes, suscripciones, inventarios, proyectos y métricas ejecutivas en tiempo real.",
    "covers": [
      "100% Automatizado"
    ],
    "notCovered": [],
    "priceLabel": "Cotizar",
    "period": "",
    "conditions": "",
    "icon": "cpu",
    "color": "emerald",
    "sortOrder": 200
  },
  {
    "code": "teseo",
    "name": "Motor Teseo",
    "kind": "producto",
    "category": "Motores EWB",
    "badge": "Finanzas & Cuotas",
    "summary": "Cálculo exacto de financiamiento sin descapitalización, cupones, pagos adelantados, mora y facturación con hash SHA-256.",
    "description": "Cálculo exacto de financiamiento sin descapitalización, cupones, pagos adelantados, mora y facturación con hash SHA-256.",
    "longDescription": "Cálculo exacto de financiamiento sin descapitalización, cupones, pagos adelantados, mora y facturación con hash SHA-256.",
    "covers": [
      "0% Error Contable"
    ],
    "notCovered": [],
    "priceLabel": "Cotizar",
    "period": "",
    "conditions": "",
    "icon": "cpu",
    "color": "emerald",
    "sortOrder": 201
  },
  {
    "code": "sentinel",
    "name": "Motor Sentinel",
    "kind": "producto",
    "category": "Motores EWB",
    "badge": "Vigilancia 24/7",
    "summary": "Monitoreo continuo de disponibilidad, certificados SSL, tráfico anómalo y alertas instantáneas ante caídas.",
    "description": "Monitoreo continuo de disponibilidad, certificados SSL, tráfico anómalo y alertas instantáneas ante caídas.",
    "longDescription": "Monitoreo continuo de disponibilidad, certificados SSL, tráfico anómalo y alertas instantáneas ante caídas.",
    "covers": [
      "< 40ms Latencia"
    ],
    "notCovered": [],
    "priceLabel": "Cotizar",
    "period": "",
    "conditions": "",
    "icon": "cpu",
    "color": "emerald",
    "sortOrder": 202
  },
  {
    "code": "fortress",
    "name": "Motor Fortress",
    "kind": "producto",
    "category": "Motores EWB",
    "badge": "Blindaje & Backups",
    "summary": "Respaldos automáticos programados según tu plan (diario o cada 6h), cifrado de grado bancario y aislamiento de datos.",
    "description": "Respaldos automáticos programados según tu plan (diario o cada 6h), cifrado de grado bancario y aislamiento de datos.",
    "longDescription": "Respaldos automáticos programados según tu plan (diario o cada 6h), cifrado de grado bancario y aislamiento de datos.",
    "covers": [
      "AES-256-GCM"
    ],
    "notCovered": [],
    "priceLabel": "Cotizar",
    "period": "",
    "conditions": "",
    "icon": "cpu",
    "color": "emerald",
    "sortOrder": 203
  },
  {
    "code": "masamadre",
    "name": "Masa Madre Cloud",
    "kind": "producto",
    "category": "Motores EWB",
    "badge": "Despliegue Modular",
    "summary": "Arquitectura desacoplada que permite escalar de una web corporativa (B1) a un ecosistema ERP completo (B4/BK) sin reconstruir.",
    "description": "Arquitectura desacoplada que permite escalar de una web corporativa (B1) a un ecosistema ERP completo (B4/BK) sin reconstruir.",
    "longDescription": "Arquitectura desacoplada que permite escalar de una web corporativa (B1) a un ecosistema ERP completo (B4/BK) sin reconstruir.",
    "covers": [
      "SLA 99.9%"
    ],
    "notCovered": [],
    "priceLabel": "Cotizar",
    "period": "",
    "conditions": "",
    "icon": "cpu",
    "color": "emerald",
    "sortOrder": 204
  },
  {
    "code": "cambiar-foto-de-banner-galeria-o-textos-de-seccion",
    "name": "Cambiar foto de banner, galería o textos de sección",
    "kind": "servicio",
    "category": "Mantenimiento por puntos",
    "badge": "2 pts",
    "summary": "2 pts · Hasta 5 imágenes optimizadas",
    "description": "Cambiar foto de banner, galería o textos de sección",
    "longDescription": "Cambiar foto de banner, galería o textos de sección.\nAlcance: Hasta 5 imágenes optimizadas.\nReferencia: RD$ 1,500.",
    "covers": [
      "Hasta 5 imágenes optimizadas"
    ],
    "notCovered": [],
    "priceLabel": "RD$ 1,500",
    "period": "por tarea",
    "conditions": "Se descuenta de tu bolsa de puntos mensual.",
    "icon": "wrench",
    "color": "slate",
    "sortOrder": 300
  },
  {
    "code": "ajuste-de-paleta-de-colores-tipografia-o-botones-cta",
    "name": "Ajuste de paleta de colores, tipografía o botones CTA",
    "kind": "servicio",
    "category": "Mantenimiento por puntos",
    "badge": "3 pts",
    "summary": "3 pts · 1 vista o componente",
    "description": "Ajuste de paleta de colores, tipografía o botones CTA",
    "longDescription": "Ajuste de paleta de colores, tipografía o botones CTA.\nAlcance: 1 vista o componente.\nReferencia: RD$ 2,200.",
    "covers": [
      "1 vista o componente"
    ],
    "notCovered": [],
    "priceLabel": "RD$ 2,200",
    "period": "por tarea",
    "conditions": "Se descuenta de tu bolsa de puntos mensual.",
    "icon": "wrench",
    "color": "slate",
    "sortOrder": 301
  },
  {
    "code": "crear-nueva-landing-page-promocional-o-formulario",
    "name": "Crear nueva landing page promocional o formulario",
    "kind": "servicio",
    "category": "Mantenimiento por puntos",
    "badge": "8 pts",
    "summary": "8 pts · 1 página estática conectada",
    "description": "Crear nueva landing page promocional o formulario",
    "longDescription": "Crear nueva landing page promocional o formulario.\nAlcance: 1 página estática conectada.\nReferencia: RD$ 6,500.",
    "covers": [
      "1 página estática conectada"
    ],
    "notCovered": [],
    "priceLabel": "RD$ 6,500",
    "period": "por tarea",
    "conditions": "Se descuenta de tu bolsa de puntos mensual.",
    "icon": "wrench",
    "color": "slate",
    "sortOrder": 302
  },
  {
    "code": "auditoria-de-velocidad-movil-y-limpieza-de-base-de-datos",
    "name": "Auditoría de velocidad móvil y limpieza de base de datos",
    "kind": "servicio",
    "category": "Mantenimiento por puntos",
    "badge": "12 pts",
    "summary": "12 pts · Bases de datos hasta 50 GB",
    "description": "Auditoría de velocidad móvil y limpieza de base de datos",
    "longDescription": "Auditoría de velocidad móvil y limpieza de base de datos.\nAlcance: Bases de datos hasta 50 GB.\nReferencia: RD$ 9,000.",
    "covers": [
      "Bases de datos hasta 50 GB"
    ],
    "notCovered": [],
    "priceLabel": "RD$ 9,000",
    "period": "por tarea",
    "conditions": "Se descuenta de tu bolsa de puntos mensual.",
    "icon": "wrench",
    "color": "slate",
    "sortOrder": 303
  },
  {
    "code": "integracion-de-base-de-datos-gestionada-y-topologia",
    "name": "Integración de Base de Datos Gestionada y Topología",
    "kind": "servicio",
    "category": "Mantenimiento por puntos",
    "badge": "45 pts",
    "summary": "45 pts · Requiere plan con bolsa acumulada",
    "description": "Integración de Base de Datos Gestionada y Topología",
    "longDescription": "Integración de Base de Datos Gestionada y Topología.\nAlcance: Requiere plan con bolsa acumulada.\nReferencia: RD$ 28,000.",
    "covers": [
      "Requiere plan con bolsa acumulada"
    ],
    "notCovered": [],
    "priceLabel": "RD$ 28,000",
    "period": "por tarea",
    "conditions": "Se descuenta de tu bolsa de puntos mensual.",
    "icon": "wrench",
    "color": "slate",
    "sortOrder": 304
  },
  {
    "code": "modulo-crm-api-externa-o-erp-a-medida",
    "name": "Módulo CRM / API Externa o ERP a Medida",
    "kind": "servicio",
    "category": "Mantenimiento por puntos",
    "badge": "60+ pts / Cotizado",
    "summary": "60+ pts / Cotizado · Se cotiza según tamaño y alcance",
    "description": "Módulo CRM / API Externa o ERP a Medida",
    "longDescription": "Módulo CRM / API Externa o ERP a Medida.\nAlcance: Se cotiza según tamaño y alcance.\nReferencia: Cotización exacta.",
    "covers": [
      "Se cotiza según tamaño y alcance"
    ],
    "notCovered": [],
    "priceLabel": "Cotización exacta",
    "period": "por tarea",
    "conditions": "Se descuenta de tu bolsa de puntos mensual.",
    "icon": "wrench",
    "color": "slate",
    "sortOrder": 305
  }
];
