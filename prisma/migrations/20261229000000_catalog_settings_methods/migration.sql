-- Idempotente (PostgreSQL). Catálogo EWB completo en BD, ajustes globales y métodos de pago modulares.
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "summary" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "longDescription" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "icon" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StorefrontPlan" ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "SiteSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);

CREATE TABLE IF NOT EXISTS "PaymentMethod" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'bank',
    "label" TEXT NOT NULL,
    "instructions" TEXT NOT NULL DEFAULT '',
    "accountInfo" TEXT NOT NULL DEFAULT '',
    "paymentUrl" TEXT NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentMethod_slug_key" ON "PaymentMethod"("slug");
