# titanium-agent

Bloque reutilizable para conectar cualquier sistema nuevo a Titanium ERP (sin dependencias, Node 18+).

1. Copia esta carpeta a tu proyecto (p. ej. `lib/titanium-agent/`).
2. En Titanium → Servicios Cloud → tu empresa → **Regenerar llave** y copia el `tk_…` (se muestra una sola vez).
3. Variables de entorno: `TITANIUM_URL` (API de Titanium, sin `/api`), `TITANIUM_SYSTEM_KEY`, `HEARTBEAT_INTERVAL_MIN` (por defecto 5).
4. En el arranque: `import { startAgent, titaniumMiddleware } from './lib/titanium-agent/index.js'`
   `startAgent({ getMetrics: () => ({ activeUsers, storageMb, dbMb, appVersion: '1.0.0' }) }); app.use(titaniumMiddleware());`
5. Lee el estado con `getStatus()` (`billingStatus`, `capacityStatus`, `limits`, `message`). Si Titanium cae, la app sigue normal.

Respuesta del heartbeat: `billingStatus` `AL_DIA | AVISO | SUSPENDIDA`, `capacityStatus` `OK | ALERTA | CRITICO`. Con `SUSPENDIDA` el middleware pasa a solo lectura (excepto salud/pagos/auth).
