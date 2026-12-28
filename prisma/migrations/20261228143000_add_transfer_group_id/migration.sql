-- AlterTable: tambah transferGroupId opsional (backward-compatible) untuk mengikat TRANSFER dengan biaya admin / pendapatan COD
ALTER TABLE "transactions" ADD COLUMN "transferGroupId" TEXT;

-- CreateIndex
CREATE INDEX "transactions_userId_transferGroupId_idx" ON "transactions"("userId", "transferGroupId");
