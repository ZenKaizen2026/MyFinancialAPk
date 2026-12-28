import {
  Prisma,
  TransactionType,
  WalletClassification,
} from "@prisma/client";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type {
  CreateTransactionInput,
  TransactionFilterInput,
  UpdateTransactionInput,
} from "@/lib/validations";

export interface TransactionDTO {
  id: string;
  walletId: string;
  walletName: string;
  toWalletId: string | null;
  toWalletName: string | null;
  categoryId: string | null;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  type: TransactionType;
  amount: string;
  date: string;
  note: string | null;
  createdAt: string;
}

export interface TransactionListResult {
  data: TransactionDTO[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface WalletBalanceSnapshot {
  id: string;
  classification: WalletClassification;
  currentBalance: Prisma.Decimal;
}

function normalizeDecimal(value: Prisma.Decimal | string): string {
  return centsToDecimalString(decimalStringToCents(value.toString()));
}

function parseStartDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00.000Z`);
  }
  return new Date(value);
}

function parseEndDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T23:59:59.999Z`);
  }
  return new Date(value);
}

function toTransactionDTO(tx: {
  id: string;
  walletId: string;
  toWalletId?: string | null;
  categoryId: string | null;
  type: TransactionType;
  amount: Prisma.Decimal;
  date: Date;
  note: string | null;
  createdAt: Date;
  wallet: { name: string };
  toWallet?: { name: string } | null;
  category: { name: string; color: string | null; icon: string | null } | null;
}): TransactionDTO {
  return {
    id: tx.id,
    walletId: tx.walletId,
    walletName: tx.wallet.name,
    toWalletId: tx.toWalletId ?? null,
    toWalletName: tx.toWallet?.name ?? null,
    categoryId: tx.categoryId,
    categoryName: tx.category?.name ?? "Transfer",
    categoryColor: tx.category?.color ?? null,
    categoryIcon: tx.category?.icon ?? null,
    type: tx.type,
    amount: normalizeDecimal(tx.amount),
    date: tx.date.toISOString(),
    note: tx.note,
    createdAt: tx.createdAt.toISOString(),
  };
}

/**
 * Menghitung perubahan saldo (delta dalam BigInt sen) untuk setiap dompet yang terdampak
 * oleh satu transaksi. `direction = 1n` untuk menerapkan transaksi, `-1n` untuk rollback.
 */
function accumulateTransactionDeltas(
  deltas: Map<string, bigint>,
  params: {
    type: TransactionType;
    amountCents: bigint;
    wallet: WalletBalanceSnapshot;
    toWallet?: WalletBalanceSnapshot | null;
  },
  direction: 1n | -1n,
): void {
  const addDelta = (walletId: string, delta: bigint) => {
    deltas.set(walletId, (deltas.get(walletId) ?? 0n) + delta * direction);
  };

  if (params.type === TransactionType.INCOME) {
    // INCOME menambah saldo ASSET, atau mengurangi saldo utang pada LIABILITY
    const sign = params.wallet.classification === WalletClassification.LIABILITY ? -1n : 1n;
    addDelta(params.wallet.id, sign * params.amountCents);
    return;
  }

  if (params.type === TransactionType.EXPENSE) {
    // EXPENSE mengurangi saldo ASSET, atau menambah saldo utang pada LIABILITY (mis. kartu kredit)
    const sign = params.wallet.classification === WalletClassification.LIABILITY ? 1n : -1n;
    addDelta(params.wallet.id, sign * params.amountCents);
    return;
  }

  // TRANSFER (Lightweight Double-Entry)
  if (!params.toWallet) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Dompet tujuan wajib diisi untuk transaksi transfer.",
      400,
    );
  }

  if (params.wallet.classification === WalletClassification.LIABILITY) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Transfer keluar hanya dapat dilakukan dari dompet bertipe Aset.",
      400,
    );
  }

  // Sumber (ASSET) selalu berkurang
  addDelta(params.wallet.id, -params.amountCents);

  // Tujuan: ASSET bertambah (tabungan/pindah kas), LIABILITY berkurang (bayar cicilan/utang)
  const destSign = params.toWallet.classification === WalletClassification.LIABILITY ? -1n : 1n;
  addDelta(params.toWallet.id, destSign * params.amountCents);
}

/**
 * Menerapkan seluruh delta saldo secara atomik di dalam `prisma.$transaction`,
 * dengan kebijakan ketat: saldo akhir dompet TIDAK BOLEH negatif (< 0).
 */
async function applyWalletDeltasStrictly(
  tx: Prisma.TransactionClient,
  walletsById: Map<string, WalletBalanceSnapshot>,
  deltas: Map<string, bigint>,
): Promise<void> {
  // Validasi semua saldo akhir terlebih dahulu sebelum melakukan write apa pun
  const nextBalances = new Map<string, bigint>();

  for (const [walletId, delta] of deltas.entries()) {
    if (delta === 0n) continue;

    const wallet = walletsById.get(walletId);
    if (!wallet) {
      throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
    }

    const currentCents = decimalStringToCents(wallet.currentBalance.toString());
    const nextCents = currentCents + delta;

    if (nextCents < 0n) {
      const message =
        wallet.classification === WalletClassification.LIABILITY
          ? "Nominal pembayaran melebihi sisa liabilitas/utang pada dompet tujuan."
          : "Saldo dompet tidak mencukupi (saldo tidak diperbolehkan minus).";
      throw new ServiceError("VALIDATION_ERROR", message, 400);
    }

    nextBalances.set(walletId, nextCents);
  }

  for (const [walletId, nextCents] of nextBalances.entries()) {
    await tx.wallet.update({
      where: { id: walletId },
      data: {
        currentBalance: new Prisma.Decimal(centsToDecimalString(nextCents)),
      },
    });
  }
}

export async function listTransactions(
  userId: string,
  filters: Partial<TransactionFilterInput> = {},
): Promise<TransactionListResult> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const fromValue = filters.from ?? filters.startDate;
  const toValue = filters.to ?? filters.endDate;

  const dateFilter: Prisma.DateTimeFilter = {};
  if (fromValue) {
    dateFilter.gte = parseStartDate(fromValue);
  }
  if (toValue) {
    dateFilter.lte = parseEndDate(toValue);
  }

  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.walletId
      ? {
          OR: [{ walletId: filters.walletId }, { toWalletId: filters.walletId }],
        }
      : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(fromValue || toValue ? { date: dateFilter } : {}),
    ...(filters.search
      ? {
          note: {
            contains: filters.search,
            mode: "insensitive",
          },
        }
      : {}),
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    data: transactions.map(toTransactionDTO),
    meta: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export async function getTransactionById(
  userId: string,
  id: string,
): Promise<TransactionDTO> {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: {
      wallet: { select: { name: true } },
      toWallet: { select: { name: true } },
      category: { select: { name: true, color: true, icon: true } },
    },
  });

  if (!transaction) {
    throw new ServiceError("NOT_FOUND", "Transaksi tidak ditemukan.", 404);
  }

  return toTransactionDTO(transaction);
}

export async function createTransaction(
  userId: string,
  input: CreateTransactionInput,
): Promise<TransactionDTO> {
  const normalizedAmount = normalizeDecimal(input.amount);
  const amountCents = decimalStringToCents(normalizedAmount);

  if (amountCents <= 0n) {
    throw new ServiceError("VALIDATION_ERROR", "Nominal transaksi harus lebih besar dari 0.", 400);
  }

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findFirst({
      where: { id: input.walletId, userId },
      select: { id: true, classification: true, currentBalance: true },
    });

    if (!wallet) {
      throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
    }

    const walletsById = new Map<string, WalletBalanceSnapshot>([[wallet.id, wallet]]);
    let toWallet: WalletBalanceSnapshot | null = null;
    let resolvedCategoryId: string | null = null;

    if (input.type === TransactionType.TRANSFER) {
      if (!input.toWalletId) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Dompet tujuan wajib dipilih untuk transaksi transfer.",
          400,
        );
      }

      if (input.toWalletId === wallet.id) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Dompet tujuan harus berbeda dengan dompet asal.",
          400,
        );
      }

      if (input.categoryId) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Transaksi transfer tidak menggunakan kategori.",
          400,
        );
      }

      toWallet = await tx.wallet.findFirst({
        where: { id: input.toWalletId, userId },
        select: { id: true, classification: true, currentBalance: true },
      });

      if (!toWallet) {
        throw new ServiceError("NOT_FOUND", "Dompet tujuan tidak ditemukan.", 404);
      }

      walletsById.set(toWallet.id, toWallet);
    } else {
      if (!input.categoryId) {
        throw new ServiceError("VALIDATION_ERROR", "Kategori wajib dipilih.", 400);
      }

      const category = await tx.category.findFirst({
        where: { id: input.categoryId, userId },
        select: { id: true, type: true },
      });

      if (!category) {
        throw new ServiceError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
      }

      if (category.type !== input.type) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Tipe kategori tidak cocok dengan tipe transaksi.",
          400,
        );
      }

      resolvedCategoryId = category.id;
    }

    const deltas = new Map<string, bigint>();
    accumulateTransactionDeltas(
      deltas,
      {
        type: input.type,
        amountCents,
        wallet,
        toWallet,
      },
      1n,
    );

    await applyWalletDeltasStrictly(tx, walletsById, deltas);

    const created = await tx.transaction.create({
      data: {
        userId,
        walletId: wallet.id,
        toWalletId: toWallet?.id ?? null,
        categoryId: resolvedCategoryId,
        type: input.type,
        amount: new Prisma.Decimal(normalizedAmount),
        date: new Date(input.date),
        note: input.note ?? null,
      },
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
    });

    return toTransactionDTO(created);
  });
}

export async function updateTransaction(
  userId: string,
  id: string,
  input: UpdateTransactionInput,
): Promise<TransactionDTO> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new ServiceError("NOT_FOUND", "Transaksi tidak ditemukan.", 404);
    }

    const nextType = input.type ?? existing.type;
    const nextWalletId = input.walletId ?? existing.walletId;
    const nextToWalletId =
      nextType === TransactionType.TRANSFER
        ? (input.toWalletId !== undefined ? input.toWalletId : existing.toWalletId)
        : null;
    const nextCategoryId =
      nextType === TransactionType.TRANSFER
        ? null
        : (input.categoryId !== undefined ? input.categoryId : existing.categoryId);

    const nextAmountStr =
      input.amount !== undefined
        ? normalizeDecimal(input.amount)
        : normalizeDecimal(existing.amount);
    const nextAmountCents = decimalStringToCents(nextAmountStr);
    const oldAmountCents = decimalStringToCents(existing.amount.toString());

    if (nextAmountCents <= 0n) {
      throw new ServiceError("VALIDATION_ERROR", "Nominal transaksi harus lebih besar dari 0.", 400);
    }

    if (nextType === TransactionType.TRANSFER) {
      if (!nextToWalletId) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Dompet tujuan wajib dipilih untuk transaksi transfer.",
          400,
        );
      }
      if (nextToWalletId === nextWalletId) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Dompet tujuan harus berbeda dengan dompet asal.",
          400,
        );
      }
    } else {
      if (!nextCategoryId) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Kategori wajib diisi untuk transaksi pemasukan/pengeluaran.",
          400,
        );
      }

      const category = await tx.category.findFirst({
        where: { id: nextCategoryId, userId },
        select: { id: true, type: true },
      });

      if (!category) {
        throw new ServiceError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
      }

      if (category.type !== nextType) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Tipe kategori tidak cocok dengan tipe transaksi.",
          400,
        );
      }
    }

    // Muat semua dompet terkait (lama & baru) dengan filter userId (anti-IDOR)
    const walletIds = Array.from(
      new Set(
        [existing.walletId, existing.toWalletId, nextWalletId, nextToWalletId].filter(
          (w): w is string => Boolean(w),
        ),
      ),
    );

    const wallets = await tx.wallet.findMany({
      where: { userId, id: { in: walletIds } },
      select: { id: true, classification: true, currentBalance: true },
    });

    const walletsById = new Map<string, WalletBalanceSnapshot>(
      wallets.map((w) => [w.id, w]),
    );

    const oldWallet = walletsById.get(existing.walletId);
    const oldToWallet = existing.toWalletId ? (walletsById.get(existing.toWalletId) ?? null) : null;
    const newWallet = walletsById.get(nextWalletId);
    const newToWallet = nextToWalletId ? (walletsById.get(nextToWalletId) ?? null) : null;

    if (!oldWallet || !newWallet) {
      throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
    }

    if (nextType === TransactionType.TRANSFER && !newToWallet) {
      throw new ServiceError("NOT_FOUND", "Dompet tujuan tidak ditemukan.", 404);
    }

    // Hitung net delta: rollback transaksi lama (-1n), lalu terapkan transaksi baru (+1n)
    const deltas = new Map<string, bigint>();
    accumulateTransactionDeltas(
      deltas,
      {
        type: existing.type,
        amountCents: oldAmountCents,
        wallet: oldWallet,
        toWallet: oldToWallet,
      },
      -1n,
    );
    accumulateTransactionDeltas(
      deltas,
      {
        type: nextType,
        amountCents: nextAmountCents,
        wallet: newWallet,
        toWallet: newToWallet,
      },
      1n,
    );

    await applyWalletDeltasStrictly(tx, walletsById, deltas);

    const updated = await tx.transaction.update({
      where: { id: existing.id },
      data: {
        walletId: newWallet.id,
        toWalletId: nextToWalletId,
        categoryId: nextCategoryId,
        type: nextType,
        amount: new Prisma.Decimal(nextAmountStr),
        ...(input.date !== undefined ? { date: new Date(input.date) } : {}),
        ...(input.note !== undefined ? { note: input.note } : {}),
      },
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
    });

    return toTransactionDTO(updated);
  });
}

export async function deleteTransaction(
  userId: string,
  id: string,
): Promise<{ deletedId: string }> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new ServiceError("NOT_FOUND", "Transaksi tidak ditemukan.", 404);
    }

    const walletIds = [existing.walletId, existing.toWalletId].filter(
      (w): w is string => Boolean(w),
    );

    const wallets = await tx.wallet.findMany({
      where: { userId, id: { in: walletIds } },
      select: { id: true, classification: true, currentBalance: true },
    });

    const walletsById = new Map<string, WalletBalanceSnapshot>(
      wallets.map((w) => [w.id, w]),
    );

    const wallet = walletsById.get(existing.walletId);
    const toWallet = existing.toWalletId ? (walletsById.get(existing.toWalletId) ?? null) : null;

    if (!wallet) {
      throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
    }

    const deltas = new Map<string, bigint>();
    accumulateTransactionDeltas(
      deltas,
      {
        type: existing.type,
        amountCents: decimalStringToCents(existing.amount.toString()),
        wallet,
        toWallet,
      },
      -1n,
    );

    await applyWalletDeltasStrictly(tx, walletsById, deltas);

    await tx.transaction.delete({
      where: { id: existing.id },
    });

    return { deletedId: existing.id };
  });
}
