-- Idempotente (PostgreSQL): multi-empresa por cuenta, descuento por adelanto, capacidad cloud y cambio de plan próximo ciclo.
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "ownerAccountId" TEXT;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "advanceDiscountMonths" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "advanceDiscountPct" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "capacityMetric" TEXT NOT NULL DEFAULT 'Usuarios simultáneos';
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "capacityLimit" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "capacityUsage" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "capacityAlertPct" INTEGER NOT NULL DEFAULT 80;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "nextPlanName" TEXT;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "nextMonthlyFee" DOUBLE PRECISION;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "nextPlanFrom" TEXT;
DO $$ BEGIN
  ALTER TABLE "Client" ADD CONSTRAINT "Client_ownerAccountId_fkey" FOREIGN KEY ("ownerAccountId") REFERENCES "UserAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Origen del movimiento bancario (MANUAL | EMAIL_ALERT | ...): preparado para lectura automática de alertas del banco.
ALTER TABLE "BankTransaction" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'MANUAL';
