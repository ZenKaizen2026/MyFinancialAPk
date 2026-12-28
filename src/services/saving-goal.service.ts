import {
  AssetLiquidity,
  Prisma,
  WalletClassification,
} from "@prisma/client";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type { CreateSavingGoalInput, UpdateSavingGoalInput } from "@/lib/validations";
import { ensureUniqueWalletName } from "@/services/wallet.service";

export interface SavingGoalDTO {
  id: string;
  walletId: string;
  walletName: string;
  name: string;
  currentAmount: string;
  targetAmount: string;
  progressPercentage: number;
  deadline: string | null;
  icon: string | null;
  color: string | null;
  createdAt: string;
}

function toSavingGoalDTO(goal: {
  id: string;
  walletId: string;
  name: string;
  targetAmount: Prisma.Decimal;
  deadline: Date | null;
  icon: string | null;
  color: string | null;
  createdAt: Date;
  wallet: {
    name: string;
    currentBalance: Prisma.Decimal;
  };
}): SavingGoalDTO {
  const currentCents = decimalStringToCents(goal.wallet.currentBalance.toString());
  const targetCents = decimalStringToCents(goal.targetAmount.toString());
  const rawPct =
    targetCents > 0n ? Number((currentCents * 1000n) / targetCents) / 10 : 0;

  return {
    id: goal.id,
    walletId: goal.walletId,
    walletName: goal.wallet.name,
    name: goal.name,
    currentAmount: centsToDecimalString(currentCents),
    targetAmount: centsToDecimalString(targetCents),
    progressPercentage: Math.min(100, Math.max(0, rawPct)),
    deadline: goal.deadline ? goal.deadline.toISOString() : null,
    icon: goal.icon,
    color: goal.color,
    createdAt: goal.createdAt.toISOString(),
  };
}

export async function listSavingGoals(userId: string): Promise<SavingGoalDTO[]> {
  const goals = await prisma.savingGoal.findMany({
    where: { userId },
    include: {
      wallet: { select: { name: true, currentBalance: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return goals.map(toSavingGoalDTO);
}

/**
 * Membuat SavingGoal (Opsi A — Dedicated Wallet) secara atomik:
 * - Mode 1 (`walletId`): menghubungkan ke dompet ASSET eksisting milik user yang belum terikat goal lain.
 * - Mode 2 (`newWallet`): memvalidasi nama dompet unik (case-insensitive), membuat dompet ASSET baru
 *   dengan `liquidityTier = CASH_LIQUID` dan saldo awal `0.00`, lalu membuat SavingGoal dalam 1 `$transaction`.
 */
export async function createSavingGoal(
  userId: string,
  input: CreateSavingGoalInput,
): Promise<SavingGoalDTO> {
  const normalizedTarget = centsToDecimalString(decimalStringToCents(input.targetAmount));

  return prisma.$transaction(async (tx) => {
    let targetWalletId: string;

    if (input.walletId) {
      const existingWallet = await tx.wallet.findFirst({
        where: { id: input.walletId, userId },
        include: { savingGoal: { select: { id: true } } },
      });

      if (!existingWallet) {
        throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
      }

      if (existingWallet.classification !== WalletClassification.ASSET) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Target tabungan hanya dapat dihubungkan ke dompet bertipe Aset.",
          400,
        );
      }

      if (existingWallet.savingGoal) {
        throw new ServiceError(
          "CONFLICT",
          "Dompet tersebut sudah terhubung ke target tabungan lain.",
          409,
        );
      }

      targetWalletId = existingWallet.id;
    } else if (input.newWallet) {
      await ensureUniqueWalletName(tx, userId, input.newWallet.name);

      const createdWallet = await tx.wallet.create({
        data: {
          userId,
          name: input.newWallet.name.trim(),
          type: input.newWallet.type,
          classification: WalletClassification.ASSET,
          liquidityTier: AssetLiquidity.CASH_LIQUID,
          initialBalance: new Prisma.Decimal("0.00"),
          currentBalance: new Prisma.Decimal("0.00"),
          currency: input.newWallet.currency,
          color: input.newWallet.color ?? null,
          icon: input.newWallet.icon ?? null,
        },
        select: { id: true },
      });

      targetWalletId = createdWallet.id;
    } else {
      throw new ServiceError(
        "VALIDATION_ERROR",
        "Pilih dompet ASSET yang sudah ada atau isi data dompet baru.",
        400,
      );
    }

    const createdGoal = await tx.savingGoal.create({
      data: {
        userId,
        walletId: targetWalletId,
        name: input.name.trim(),
        targetAmount: new Prisma.Decimal(normalizedTarget),
        deadline: input.deadline ? new Date(input.deadline) : null,
        color: input.color ?? null,
        icon: input.icon ?? null,
      },
      include: {
        wallet: { select: { name: true, currentBalance: true } },
      },
    });

    return toSavingGoalDTO(createdGoal);
  });
}

export async function updateSavingGoal(
  userId: string,
  id: string,
  input: UpdateSavingGoalInput,
): Promise<SavingGoalDTO> {
  const existing = await prisma.savingGoal.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Target tabungan tidak ditemukan.", 404);
  }

  const updated = await prisma.savingGoal.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.targetAmount !== undefined
        ? {
            targetAmount: new Prisma.Decimal(
              centsToDecimalString(decimalStringToCents(input.targetAmount)),
            ),
          }
        : {}),
      ...(input.deadline !== undefined
        ? { deadline: input.deadline ? new Date(input.deadline) : null }
        : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
    },
    include: {
      wallet: { select: { name: true, currentBalance: true } },
    },
  });

  return toSavingGoalDTO(updated);
}

export async function deleteSavingGoal(
  userId: string,
  id: string,
): Promise<{ deletedId: string }> {
  const existing = await prisma.savingGoal.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Target tabungan tidak ditemukan.", 404);
  }

  await prisma.savingGoal.delete({
    where: { id: existing.id },
  });

  return { deletedId: existing.id };
}
