-- CreateEnum
CREATE TYPE "WalletClassification" AS ENUM ('ASSET', 'LIABILITY');

-- CreateEnum
CREATE TYPE "AssetLiquidity" AS ENUM ('CASH_LIQUID', 'INVESTMENT_FIXED');

-- AlterEnum
ALTER TYPE "WalletType" ADD VALUE 'INVESTMENT';
ALTER TYPE "WalletType" ADD VALUE 'CREDIT_DEBT';

-- AlterEnum
ALTER TYPE "TransactionType" ADD VALUE 'TRANSFER';

-- AlterTable
ALTER TABLE "wallets"
  ADD COLUMN "classification" "WalletClassification" NOT NULL DEFAULT 'ASSET',
  ADD COLUMN "liquidityTier" "AssetLiquidity" DEFAULT 'CASH_LIQUID',
  ADD COLUMN "currentBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
  ALTER COLUMN "initialBalance" SET DATA TYPE DECIMAL(18,2);

-- Backfill currentBalance untuk dompet eksisting agar konsisten dengan riwayat transaksi
UPDATE "wallets" w
SET "currentBalance" = w."initialBalance"
  + COALESCE((
      SELECT SUM(t."amount")
      FROM "transactions" t
      WHERE t."walletId" = w."id" AND t."type" = 'INCOME'
    ), 0)
  - COALESCE((
      SELECT SUM(t."amount")
      FROM "transactions" t
      WHERE t."walletId" = w."id" AND t."type" = 'EXPENSE'
    ), 0);

-- AlterTable
ALTER TABLE "transactions"
  ADD COLUMN "toWalletId" TEXT,
  ALTER COLUMN "categoryId" DROP NOT NULL,
  ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2);

-- CreateTable
CREATE TABLE "saving_goals" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetAmount" DECIMAL(18,2) NOT NULL,
    "deadline" TIMESTAMP(3),
    "icon" TEXT,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saving_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wallets_userId_classification_liquidityTier_idx" ON "wallets"("userId", "classification", "liquidityTier");

-- CreateIndex
CREATE INDEX "transactions_userId_type_date_idx" ON "transactions"("userId", "type", "date" DESC);

-- CreateIndex
CREATE INDEX "transactions_userId_toWalletId_idx" ON "transactions"("userId", "toWalletId");

-- CreateIndex
CREATE UNIQUE INDEX "saving_goals_walletId_key" ON "saving_goals"("walletId");

-- CreateIndex
CREATE INDEX "saving_goals_userId_idx" ON "saving_goals"("userId");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_toWalletId_fkey" FOREIGN KEY ("toWalletId") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saving_goals" ADD CONSTRAINT "saving_goals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saving_goals" ADD CONSTRAINT "saving_goals_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
