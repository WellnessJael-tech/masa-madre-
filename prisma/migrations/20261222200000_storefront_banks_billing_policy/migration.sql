-- Migracion PostgreSQL: Storefront dinamico, multi-banco Teseo y politica de corte por cliente.
-- Idempotente: segura en bases existentes o tras deploy parcial.

ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "suspendAfterMonths" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "suspendAfterDays" INTEGER;

CREATE TABLE IF NOT EXISTS "StorefrontPlan" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "badge" TEXT NOT NULL DEFAULT '',
    "popular" BOOLEAN NOT NULL DEFAULT false,
    "points" INTEGER NOT NULL DEFAULT 10,
    "monthlyDop" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "storageGb" TEXT NOT NULL DEFAULT '',
    "concurrentUsers" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "covers" TEXT NOT NULL DEFAULT '[]',
    "notCovered" TEXT NOT NULL DEFAULT '[]',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StorefrontPlan_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StorefrontPlan_code_key" ON "StorefrontPlan"("code");

CREATE TABLE IF NOT EXISTS "CampaignConfig" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "slotsTotal" INTEGER NOT NULL DEFAULT 6,
    "slotsRemaining" INTEGER NOT NULL DEFAULT 4,
    "giveawaySlots" INTEGER NOT NULL DEFAULT 10,
    "discountPct" INTEGER NOT NULL DEFAULT 50,
    "offerText" TEXT NOT NULL DEFAULT '',
    "giveawayTitle" TEXT NOT NULL DEFAULT '',
    "giveawayBody" TEXT NOT NULL DEFAULT '',
    "requirementsJson" TEXT NOT NULL DEFAULT '[]',
    "legalDisclaimer" TEXT NOT NULL DEFAULT '',
    "slotsJson" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CampaignConfig_slug_key" ON "CampaignConfig"("slug");

CREATE TABLE IF NOT EXISTS "BankAccount" (
    "id" TEXT NOT NULL,
    "alias" TEXT NOT NULL DEFAULT '',
    "bank" TEXT NOT NULL,
    "holder" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "accountType" TEXT NOT NULL DEFAULT 'Cuenta Corriente',
    "currency" TEXT NOT NULL DEFAULT 'DOP',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankAccount_pkey" PRIMARY KEY ("id")
);