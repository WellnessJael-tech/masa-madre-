-- Migracion PostgreSQL idempotente: saldo y movimientos bancarios + campaña completa con logos y aviso Instagram.

ALTER TABLE "BankAccount" ADD COLUMN IF NOT EXISTS "initialBalance" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "PaymentRecord" ADD COLUMN IF NOT EXISTS "bankAccountId" TEXT;

ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "badgeLabel" TEXT NOT NULL DEFAULT 'Edición Limitada';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "slotsSectionTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "giveawayBadge" TEXT NOT NULL DEFAULT 'Segunda Fase · Sorteo Oficial';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "ctaPrimaryLabel" TEXT NOT NULL DEFAULT 'Postular y Cotizar';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "ctaSecondaryLabel" TEXT NOT NULL DEFAULT 'Agendar Sesión de Evaluación';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "footerNoticeActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "footerNoticeTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "footerNoticeBody" TEXT NOT NULL DEFAULT '';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "instagramHandle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "CampaignConfig" ADD COLUMN IF NOT EXISTS "instagramUrl" TEXT NOT NULL DEFAULT '';

UPDATE "CampaignConfig"
SET
  "footerNoticeTitle" = 'Meta en Instagram · Sorteo de 4 Cupos Gratuitos',
  "footerNoticeBody" = 'Si en Instagram superamos los 1,000 seguidores antes de que acabe el mes de enero, sortearé 4 cupos de empresa para un servicio completamente gratuito.'
WHERE "slug" = 'founding-2026' AND ("footerNoticeBody" = '' OR "footerNoticeBody" IS NULL);

CREATE TABLE IF NOT EXISTS "BankTransaction" (
    "id" TEXT NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "amountDop" DOUBLE PRECISION NOT NULL,
    "concept" TEXT NOT NULL,
    "reference" TEXT NOT NULL DEFAULT '',
    "paymentCode" TEXT NOT NULL DEFAULT '',
    "clientId" TEXT,
    "paymentRecordId" TEXT,
    "createdBy" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankTransaction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BankTransaction_paymentRecordId_key" ON "BankTransaction"("paymentRecordId");
CREATE INDEX IF NOT EXISTS "BankTransaction_bankAccountId_createdAt_idx" ON "BankTransaction"("bankAccountId", "createdAt");
CREATE INDEX IF NOT EXISTS "BankTransaction_reference_idx" ON "BankTransaction"("reference");
CREATE INDEX IF NOT EXISTS "BankTransaction_paymentCode_idx" ON "BankTransaction"("paymentCode");

DO $$ BEGIN
  ALTER TABLE "PaymentRecord" ADD CONSTRAINT "PaymentRecord_bankAccountId_fkey"
    FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_bankAccountId_fkey"
    FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_clientId_fkey"
    FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_paymentRecordId_fkey"
    FOREIGN KEY ("paymentRecordId") REFERENCES "PaymentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;