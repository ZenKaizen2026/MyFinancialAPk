import {
  AssetLiquidity,
  Prisma,
  WalletClassification,
  type WalletType,
} from "@prisma/client";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type { CreateWalletInput, UpdateWalletInput } from "@/lib/validations";

export interface WalletDTO {
  id: string;
  name: string;
  type: WalletType;
  classification: WalletClassification;
  liquidityTier: AssetLiquidity | null;
  initialBalance: string;
  currentBalance: string;
  allowNegative: boolean;
  negativeLimit: string | null;
  currency: string;
  color: string | null;
  icon: string | null;
  createdAt: string;
}

function normalizeDecimal(value: Prisma.Decimal | string | number): string {
  const raw = typeof value === "string" ? value : value.toString();
  return centsToDecimalString(decimalStringToCents(raw));
}

function toWalletDTO(wallet: {
  id: string;
  name: string;
  type: WalletType;
  classification: WalletClassification;
  liquidityTier: AssetLiquidity | null;
  initialBalance: Prisma.Decimal;
  currentBalance: Prisma.Decimal;
  allowNegative?: boolean;
  negativeLimit?: Prisma.Decimal | null;
  currency: string;
  color: string | null;
  icon: string | null;
  createdAt: Date;
}): WalletDTO {
  return {
    id: wallet.id,
    name: wallet.name,
    type: wallet.type,
    classification: wallet.classification,
    liquidityTier: wallet.liquidityTier,
    initialBalance: normalizeDecimal(wallet.initialBalance),
    currentBalance: normalizeDecimal(wallet.currentBalance),
    allowNegative: wallet.allowNegative ?? false,
    negativeLimit:
      wallet.negativeLimit != null ? normalizeDecimal(wallet.negativeLimit) : null,
    currency: wallet.currency,
    color: wallet.color,
    icon: wallet.icon,
    createdAt: wallet.createdAt.toISOString(),
  };
}

/**
 * Validasi nama dompet unik per pengguna secara case-insensitive.
 */
export async function ensureUniqueWalletName(
  client: Pick<typeof prisma, "wallet">,
  userId: string,
  name: string,
  excludeId?: string,
): Promise<void> {
  const duplicate = await client.wallet.findFirst({
    where: {
      userId,
      name: {
        equals: name.trim(),
        mode: "insensitive",
      },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new ServiceError(
      "CONFLICT",
      "Nama dompet sudah digunakan. Silakan pilih nama yang berbeda.",
      409,
    );
  }
}

export async function listWallets(userId: string): Promise<WalletDTO[]> {
  const wallets = await prisma.wallet.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

  return wallets.map(toWalletDTO);
}

export async function getWalletById(userId: string, id: string): Promise<WalletDTO> {
  const wallet = await prisma.wallet.findFirst({
    where: { id, userId },
  });

  if (!wallet) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

  return toWalletDTO(wallet);
}

export async function createWallet(
  userId: string,
  input: Omit<CreateWalletInput, "allowNegative"> & { allowNegative?: boolean },
): Promise<WalletDTO> {
  await ensureUniqueWalletName(prisma, userId, input.name);

  const normalizedInitial = normalizeDecimal(input.initialBalance);
  const classification = input.classification ?? WalletClassification.ASSET;
  const liquidityTier =
    classification === WalletClassification.LIABILITY
      ? null
      : (input.liquidityTier ?? AssetLiquidity.CASH_LIQUID);
  const allowNegative =
    classification === WalletClassification.LIABILITY
      ? false
      : (input.allowNegative ?? false);
  const negativeLimit =
    allowNegative && input.negativeLimit != null
      ? new Prisma.Decimal(normalizeDecimal(input.negativeLimit))
      : null;

  const wallet = await prisma.wallet.create({
    data: {
      userId,
      name: input.name.trim(),
      type: input.type,
      classification,
      liquidityTier,
      initialBalance: new Prisma.Decimal(normalizedInitial),
      currentBalance: new Prisma.Decimal(normalizedInitial),
      allowNegative,
      negativeLimit,
      currency: input.currency,
      color: input.color ?? null,
      icon: input.icon ?? null,
    },
  });

  return toWalletDTO(wallet);
}

export async function updateWallet(
  userId: string,
  id: string,
  input: UpdateWalletInput,
): Promise<WalletDTO> {
  const existing = await prisma.wallet.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

  if (input.name !== undefined) {
    await ensureUniqueWalletName(prisma, userId, input.name, existing.id);
  }

  const nextClassification = input.classification ?? existing.classification;
  const nextLiquidityTier =
    nextClassification === WalletClassification.LIABILITY
      ? null
      : input.liquidityTier !== undefined
        ? input.liquidityTier
        : (existing.liquidityTier ?? AssetLiquidity.CASH_LIQUID);

  const existingAllowNegative = existing.allowNegative ?? false;
  const nextAllowNegative =
    nextClassification === WalletClassification.LIABILITY
      ? false
      : input.allowNegative !== undefined
        ? input.allowNegative
        : existingAllowNegative;

  const existingCurrentCents = decimalStringToCents(existing.currentBalance.toString());

  if (!nextAllowNegative && existingCurrentCents < 0n && input.initialBalance === undefined) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Lunasi saldo minus terlebih dahulu sebelum menonaktifkan mode saldo minus.",
      400,
    );
  }

  let nextNegativeLimit: Prisma.Decimal | null | undefined;
  if (!nextAllowNegative) {
    nextNegativeLimit = null;
  } else if (input.negativeLimit !== undefined) {
    nextNegativeLimit =
      input.negativeLimit === null
        ? null
        : new Prisma.Decimal(normalizeDecimal(input.negativeLimit));
  }

  const effectiveLimitCents =
    nextNegativeLimit !== undefined
      ? nextNegativeLimit === null
        ? null
        : decimalStringToCents(nextNegativeLimit.toString())
      : existing.negativeLimit != null
        ? decimalStringToCents(existing.negativeLimit.toString())
        : null;

  let nextInitialDecimal: Prisma.Decimal | undefined;
  let nextCurrentDecimal: Prisma.Decimal | undefined;

  if (input.initialBalance !== undefined) {
    const oldInitialCents = decimalStringToCents(existing.initialBalance.toString());
    const newInitialCents = decimalStringToCents(input.initialBalance);
    const nextCurrentCents = existingCurrentCents + (newInitialCents - oldInitialCents);

    if (nextCurrentCents < 0n) {
      if (!nextAllowNegative) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Perubahan saldo awal membuat saldo saat ini menjadi negatif.",
          400,
        );
      }
      if (effectiveLimitCents !== null && nextCurrentCents < -effectiveLimitCents) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Perubahan saldo awal melebihi batas maksimal saldo minus dompet.",
          400,
        );
      }
    }

    nextInitialDecimal = new Prisma.Decimal(centsToDecimalString(newInitialCents));
    nextCurrentDecimal = new Prisma.Decimal(centsToDecimalString(nextCurrentCents));
  } else if (
    nextAllowNegative &&
    existingCurrentCents < 0n &&
    effectiveLimitCents !== null &&
    existingCurrentCents < -effectiveLimitCents
  ) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Batas saldo minus baru lebih kecil dari saldo minus saat ini.",
      400,
    );
  }

  const updated = await prisma.wallet.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.classification !== undefined ? { classification: nextClassification } : {}),
      ...(input.classification !== undefined || input.liquidityTier !== undefined
        ? { liquidityTier: nextLiquidityTier }
        : {}),
      ...(input.allowNegative !== undefined || input.classification !== undefined
        ? { allowNegative: nextAllowNegative }
        : {}),
      ...(nextNegativeLimit !== undefined ? { negativeLimit: nextNegativeLimit } : {}),
      ...(nextInitialDecimal !== undefined ? { initialBalance: nextInitialDecimal } : {}),
      ...(nextCurrentDecimal !== undefined ? { currentBalance: nextCurrentDecimal } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
    },
  });

  return toWalletDTO(updated);
}

export async function deleteWallet(
  userId: string,
  id: string,
): Promise<{ deletedId: string }> {
  const existing = await prisma.wallet.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

  const [transactionCount, linkedGoal] = await Promise.all([
    prisma.transaction.count({
      where: {
        userId,
        OR: [{ walletId: existing.id }, { toWalletId: existing.id }],
      },
    }),
    prisma.savingGoal.findUnique({
      where: { walletId: existing.id },
      select: { id: true },
    }),
  ]);

  if (transactionCount > 0) {
    throw new ServiceError(
      "CONFLICT",
      "Dompet tidak dapat dihapus karena masih memiliki transaksi terkait.",
      409,
    );
  }

  if (linkedGoal) {
    throw new ServiceError(
      "CONFLICT",
      "Dompet tidak dapat dihapus karena masih terhubung dengan target tabungan.",
      409,
    );
  }

  await prisma.wallet.delete({
    where: { id: existing.id },
  });

  return { deletedId: existing.id };
}
