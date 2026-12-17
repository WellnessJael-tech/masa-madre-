# Puesta en producción — Titanium + EWB

## Base de datos: SQLite → PostgreSQL
El esquema (`prisma/schema.prisma`) solo usa tipos portables (String, Int, Float, Boolean, DateTime; listas guardadas como JSON en `String`).

1. En `prisma/schema.prisma` cambia **una línea**:
   ```prisma
   datasource db {
     provider = "postgresql"   // antes "sqlite"
     url      = env("DATABASE_URL")
   }
   ```
2. `DATABASE_URL="postgresql://USER:PASS@HOST:5432/DB?schema=public"` en `.env.local`.
3. Las migraciones actuales fueron generadas para SQLite: en la BD nueva y vacía, bórralas y regenera una sola inicial:
   ```bash
   rm -rf prisma/migrations
   npx prisma migrate dev --name init     # local contra Postgres
   npx prisma migrate deploy              # en el servidor de producción
   ```
4. Migrar datos existentes (si los hay): exportar de SQLite (`sqlite3 dev.db .dump` / script) e importar tabla por tabla.
5. Las tablas demo `bhd_/bravo_/abreu_` solo existen con `ENABLE_DEMO_TABLES=1` y usan SQL específico de SQLite: **no** habilitar en producción.

## Checklist
- Secretos solo en `.env.local` / variables del servidor, nunca en `.env` versionado.
- Webhook Stripe: `POST {API}/api/webhooks/stripe`, evento `checkout.session.completed`.
- HTTPS obligatorio (Stripe y Meta lo exigen).
- `npm run build` (frontend) y `node Servidor/index.js` (API, puerto 4000).
