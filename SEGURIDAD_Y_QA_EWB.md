# Protocolo Oficial de Seguridad, Pruebas QA y Monitoreo 24/7 — EWB Systems

## 1. Verificacion de Seguridad Antes de Subir a main
- [ ] **Inyeccion SQL / Comandos:** Consultas parametrizadas; ningun campo de formulario ejecuta comandos del sistema.
- [ ] **Sanitizacion de Entradas (XSS):** Todo texto de formularios, WhatsApp o Instagram elimina `< >` y caracteres de control antes de guardarse.
- [ ] **Llaves API Protegidas:** Ningun secreto (`WHATSAPP_APP_SECRET`, tokens) vive en `src/`. Todo reside en variables de entorno del servidor.
- [ ] **Cabeceras y HTTPS:** Trafico 100% HTTPS con `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` y `CORS` restringido al dominio oficial.
- [ ] **Control de Roles:** Empleados operativos sin acceso a bandeja administrativa de chats ni tarifas.

## 2. Defensa Antibots y Limite de Carga
- **Cloudflare Proxy (Gratuito):** Activar *Bot Fight Mode* y *Rate Limiting* (max. 30 peticiones/min por IP en `/api/*` y `/webhook/*`).
- **Formularios Publicos:** Cloudflare Turnstile (invisible) + campo honeypot oculto + limite de payload JSON de 50 KB.

## 3. Monitoreo 24/7 (Clientes Reales vs. Bots)
- **UptimeRobot (Gratuito):** Ping cada 5 minutos a `/health` y a la URL principal con alerta inmediata.
- **Diagnostico:** Clientes reales muestran sesiones >15s e interaccion normal; bots generan rafagas de cientos de peticiones/min con rebote <1s o errores `429`. Ante picos de bots, activar *Under Attack Mode* en Cloudflare.

## 4. Pruebas Obligatorias Pre-Despliegue
1. Ejecutar `npm run build` y `npm run preview` probando vista movil y escritorio.
2. Simular mensajes y payloads maliciosos en `/webhook/whatsapp` antes de hacer `git push origin main`.