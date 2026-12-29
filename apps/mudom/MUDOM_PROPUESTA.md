# MUDOM v1 — Propuesta para revisión

## Qué incluye la v1
1. **Ajustes editables:** nombre comercial, logo, teléfono/WhatsApp oficial (se refleja en cotizaciones), cuentas bancarias y condiciones.
2. **Extractor de chat:** preguntas numeradas listas para copiar; al pegar la respuesta del cliente se detectan nombre, teléfono RD, origen/destino (texto o link de mapa), fecha, hora, tipo de inmueble y muebles. Todo se corrige en pantalla antes de guardar. Sin IA ni costos externos.
3. **Cotización en pantalla / PDF:** secciones con líneas divisorias (Transporte, Personal, Embalaje, Extra/Pisos), agregar/editar/reordenar/eliminar secciones e ítems, total automático e impresión a PDF.
4. **Plantillas de mensajes** con imagen (se redimensiona, comprime y ajusta contraste en el navegador; no hay mejora con IA).
5. **Servicios:** `COTIZANDO → COTIZADO → AGENDADO → COMPLETADO`, buscador (cliente, teléfono, fecha, dirección), contadores y resumen del último mes.
6. **Empleados:** asignación de servicios, enlace único por empleado con sus trabajos (dirección, fecha/hora, inventario, notas), pago fijado por servicio y nómina pendiente/pagada (marcado manual).
7. **Titanium:** reporte periódico de métricas y modo solo lectura si el servicio está suspendido.

## Fuera de la v1 (v2)
Facturación fiscal (NCF/ITBIS), envío automático por WhatsApp, pago automático a empleados, calendario visual, firmas/fotos de evidencia, GPS, múltiples usuarios admin con roles, mejora de imágenes con IA.

## Flujo operativo
Cliente escribe → copias preguntas → pegas respuesta → corriges → cotizas → envías PDF → cliente confirma (AGENDADO) → asignas empleado(s) y su pago → empleado ve su enlace → COMPLETADO → marcas pago.

## Checklist de revisión para MUDOM
- [ ] ¿Las 7 preguntas del extractor son las correctas y en ese orden?
- [ ] ¿Las secciones por defecto de la cotización son las que usan? ¿Qué quitar o agregar?
- [ ] ¿Falta algún estado del servicio o dato del cliente?
- [ ] ¿Qué debe ver (y qué NO) el empleado en su enlace?
- [ ] ¿Cuenta(s) bancaria(s) y condiciones generales que van al pie?
- [ ] ¿Qué es imprescindible para la v2 (NCF/ITBIS, WhatsApp automático, calendario)?
