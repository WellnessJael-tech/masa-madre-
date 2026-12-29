-- Idempotente (PostgreSQL). Planes/productos con plantilla única + límites de capacidad + alertas de upgrade.
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "kind" TEXT NOT NULL DEFAULT 'plan';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "priceLabel" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "period" TEXT NOT NULL DEFAULT 'mes';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "conditions" TEXT NOT NULL DEFAULT '';
