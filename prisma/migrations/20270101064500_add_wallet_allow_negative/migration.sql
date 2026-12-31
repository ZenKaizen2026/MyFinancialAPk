-- AlterTable
ALTER TABLE "wallets"
ADD COLUMN "allowNegative" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "negativeLimit" DECIMAL(18,2);
