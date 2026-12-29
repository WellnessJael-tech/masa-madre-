# MUDOM v1 (app aislada)

Cotizaciones, agenda de servicios, empleados y pagos. Independiente de EWB/Titanium (su build y su base de datos son propios).

## Arranque local
```bash
cd apps/mudom
cp .env.example .env        # define MUDOM_ADMIN_KEY
npm run db:generate && npm run db:push
npm run server              # API en :4100
npm run dev                 # panel en :5174
```
Panel admin: clave `MUDOM_ADMIN_KEY`. Los empleados entran con su enlace único `/empleado/<token>` (sin clave).
PostgreSQL: cambia `provider` en `prisma/schema.prisma` y `DATABASE_URL`.

## Conexión con Titanium
`lib/titanium-agent` (copia de `packages/titanium-agent`). Define `TITANIUM_URL`, `TITANIUM_SYSTEM_KEY` y `HEARTBEAT_INTERVAL_MIN`.
Sin esas variables MUDOM funciona igual. Si Titanium responde `SUSPENDIDA`, el API pasa a solo lectura (excepto salud).
Para el cliente MUDOM: en Titanium crea la empresa, genera su llave en Servicios Cloud y pégala aquí.
