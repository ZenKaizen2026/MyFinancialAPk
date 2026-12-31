import { randomUUID } from "node:crypto";
import {
  Prisma,
  TransactionType,
  WalletClassification,
} from "@prisma/client";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type {
  CreateCodSettlementInput,
  CreateTransactionInput,
  CreateTransferInput,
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
  transferGroupId: string | null;
  type: TransactionType;
  amount: string;
  date: string;
  note: string | null;
  createdAt: string;
}

export interface TransferResult {
  transfer: TransactionDTO;
  adminFeeTransaction: TransactionDTO | null;
  transferGroupId: string | null;
}

export interface CodSettlementResult {
  transfer: TransactionDTO;
  incomeTransaction: TransactionDTO | null;
  transferGroupId: string | null;
}

export interface TransactionListResult {
  data: TransactionDTO[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

interface WalletBalanceSnapshot {
  id: string;
  classification: WalletClassification;
  currentBalance: Prisma.Decimal;
  allowNegative?: boolean;
  negativeLimit?: Prisma.Decimal | null;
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
  transferGroupId?: string | null;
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
    transferGroupId: tx.transferGroupId ?? null,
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
      if (wallet.classification === WalletClassification.LIABILITY) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Nominal pembayaran melebihi sisa liabilitas/utang pada dompet tujuan.",
          400,
        );
      }

      if (!wallet.allowNegative) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Saldo dompet tidak mencukupi (saldo tidak diperbolehkan minus).",
          400,
        );
      }

      if (wallet.negativeLimit != null) {
        const limitCents = decimalStringToCents(wallet.negativeLimit.toString());
        if (nextCents < -limitCents) {
          throw new ServiceError(
            "VALIDATION_ERROR",
            "Transaksi melebihi batas maksimal saldo minus yang diizinkan pada dompet ini.",
            400,
          );
        }
      }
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

const MAX_CSV_EXPORT_ROWS = 5000;

function buildTransactionListQuery(
  userId: string,
  filters: Partial<TransactionFilterInput> = {},
): {
  where: Prisma.TransactionWhereInput;
  orderBy: Prisma.TransactionOrderByWithRelationInput[];
} {
  const fromValue = filters.from ?? filters.startDate;
  const toValue = filters.to ?? filters.endDate;
  const sortBy = filters.sortBy ?? "date";
  const sortOrder = filters.sortOrder ?? "desc";

  const dateFilter: Prisma.DateTimeFilter = {};
  if (fromValue) {
    dateFilter.gte = parseStartDate(fromValue);
  }
  if (toValue) {
    dateFilter.lte = parseEndDate(toValue);
  }

  const amountFilter: Prisma.DecimalFilter = {};
  if (filters.minAmount !== undefined) {
    amountFilter.gte = new Prisma.Decimal(normalizeDecimal(filters.minAmount));
  }
  if (filters.maxAmount !== undefined) {
    amountFilter.lte = new Prisma.Decimal(normalizeDecimal(filters.maxAmount));
  }

  const effectiveWalletIds = Array.from(
    new Set([
      ...(filters.walletId ? [filters.walletId] : []),
      ...(filters.walletIds ?? []),
    ]),
  );

  const effectiveCategoryIds = Array.from(
    new Set([
      ...(filters.categoryId ? [filters.categoryId] : []),
      ...(filters.categoryIds ?? []),
    ]),
  );

  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(filters.type ? { type: filters.type } : {}),
    ...(effectiveWalletIds.length === 1
      ? {
          OR: [{ walletId: effectiveWalletIds[0] }, { toWalletId: effectiveWalletIds[0] }],
        }
      : effectiveWalletIds.length > 1
        ? {
            OR: [
              { walletId: { in: effectiveWalletIds } },
              { toWalletId: { in: effectiveWalletIds } },
            ],
          }
        : {}),
    ...(effectiveCategoryIds.length === 1
      ? { categoryId: effectiveCategoryIds[0] }
      : effectiveCategoryIds.length > 1
        ? { categoryId: { in: effectiveCategoryIds } }
        : {}),
    ...(fromValue || toValue ? { date: dateFilter } : {}),
    ...(filters.minAmount !== undefined || filters.maxAmount !== undefined
      ? { amount: amountFilter }
      : {}),
    ...(filters.search
      ? {
          note: {
            contains: filters.search,
            mode: "insensitive",
          },
        }
      : {}),
  };

  const orderBy: Prisma.TransactionOrderByWithRelationInput[] =
    sortBy === "amount"
      ? [{ amount: sortOrder }, { date: "desc" }, { createdAt: "desc" }]
      : sortBy === "createdAt"
        ? [{ createdAt: sortOrder }]
        : [{ date: sortOrder }, { createdAt: sortOrder }];

  return { where, orderBy };
}

export async function listTransactions(
  userId: string,
  filters: Partial<TransactionFilterInput> = {},
): Promise<TransactionListResult> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const { where, orderBy } = buildTransactionListQuery(userId, filters);

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data: transactions.map(toTransactionDTO),
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1 && totalPages > 0,
    },
  };
}

/**
 * Mengambil seluruh transaksi terfilter milik `userId` (maks 5.000 baris) untuk ekspor CSV Google Sheets.
 */
export async function exportTransactionsForCsv(
  userId: string,
  filters: Partial<TransactionFilterInput> = {},
): Promise<TransactionDTO[]> {
  const { where, orderBy } = buildTransactionListQuery(userId, filters);

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      wallet: { select: { name: true } },
      toWallet: { select: { name: true } },
      category: { select: { name: true, color: true, icon: true } },
    },
    orderBy,
    take: MAX_CSV_EXPORT_ROWS,
  });

  return transactions.map(toTransactionDTO);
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
      select: {
        id: true,
        classification: true,
        currentBalance: true,
        allowNegative: true,
        negativeLimit: true,
      },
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
        select: {
          id: true,
          classification: true,
          currentBalance: true,
          allowNegative: true,
          negativeLimit: true,
        },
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
      select: {
        id: true,
        classification: true,
        currentBalance: true,
        allowNegative: true,
        negativeLimit: true,
      },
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
): Promise<{ deletedId: string; deletedIds?: string[] }> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new ServiceError("NOT_FOUND", "Transaksi tidak ditemukan.", 404);
    }

    // Jika bagian dari transferGroupId (Transfer+AdminFee atau Settlement COD),
    // rollback & hapus seluruh anggota grup secara atomik.
    const groupTransactions = existing.transferGroupId
      ? await tx.transaction.findMany({
          where: { userId, transferGroupId: existing.transferGroupId },
        })
      : [existing];

    const walletIds = Array.from(
      new Set(
        groupTransactions
          .flatMap((item) => [item.walletId, item.toWalletId])
          .filter((w): w is string => Boolean(w)),
      ),
    );

    const wallets = await tx.wallet.findMany({
      where: { userId, id: { in: walletIds } },
      select: {
        id: true,
        classification: true,
        currentBalance: true,
        allowNegative: true,
        negativeLimit: true,
      },
    });

    const walletsById = new Map<string, WalletBalanceSnapshot>(
      wallets.map((w) => [w.id, w]),
    );

    const deltas = new Map<string, bigint>();

    for (const item of groupTransactions) {
      const wallet = walletsById.get(item.walletId);
      const toWallet = item.toWalletId ? (walletsById.get(item.toWalletId) ?? null) : null;

      if (!wallet) {
        throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
      }

      accumulateTransactionDeltas(
        deltas,
        {
          type: item.type,
          amountCents: decimalStringToCents(item.amount.toString()),
          wallet,
          toWallet,
        },
        -1n,
      );
    }

    await applyWalletDeltasStrictly(tx, walletsById, deltas);

    const deletedIds = groupTransactions.map((item) => item.id);

    if (deletedIds.length === 1) {
      await tx.transaction.delete({
        where: { id: existing.id },
      });
    } else {
      await tx.transaction.deleteMany({
        where: { userId, id: { in: deletedIds } },
      });
    }

    return deletedIds.length > 1
      ? { deletedId: existing.id, deletedIds }
      : { deletedId: existing.id };
  });
}

async function resolveAdminFeeCategoryId(
  tx: Prisma.TransactionClient,
  userId: string,
  requestedCategoryId?: string | null,
): Promise<string> {
  if (requestedCategoryId) {
    const category = await tx.category.findFirst({
      where: { id: requestedCategoryId, userId },
      select: { id: true, type: true },
    });

    if (!category) {
      throw new ServiceError("NOT_FOUND", "Kategori biaya admin tidak ditemukan.", 404);
    }

    if (category.type !== TransactionType.EXPENSE) {
      throw new ServiceError(
        "VALIDATION_ERROR",
        "Kategori biaya admin harus bertipe Pengeluaran.",
        400,
      );
    }

    return category.id;
  }

  const existing = await tx.category.findFirst({
    where: {
      userId,
      type: TransactionType.EXPENSE,
      name: { equals: "Biaya Admin", mode: "insensitive" },
    },
    select: { id: true },
  });

  if (existing) {
    return existing.id;
  }

  const created = await tx.category.create({
    data: {
      userId,
      name: "Biaya Admin",
      type: TransactionType.EXPENSE,
      icon: "cat-bills",
      color: "#F59E0B",
      isDefault: false,
    },
    select: { id: true },
  });

  return created.id;
}

/**
 * Transfer Antar Dompet Atomik (dengan dukungan Biaya Admin opsional).
 * - TRANSFER netral terhadap totalIncome, totalExpense, dan Net Worth.
 * - Jika adminFee > 0, dompet asal terpotong `amount + adminFee` dan adminFee tercatat sebagai EXPENSE terikat `transferGroupId`.
 */
export async function createTransfer(
  userId: string,
  input: CreateTransferInput,
): Promise<TransferResult> {
  const normalizedAmount = normalizeDecimal(input.amount);
  const amountCents = decimalStringToCents(normalizedAmount);
  const normalizedFee = normalizeDecimal(input.adminFee ?? "0.00");
  const adminFeeCents = decimalStringToCents(normalizedFee);

  if (amountCents <= 0n) {
    throw new ServiceError("VALIDATION_ERROR", "Nominal transfer harus lebih besar dari 0.", 400);
  }

  if (adminFeeCents < 0n) {
    throw new ServiceError("VALIDATION_ERROR", "Biaya admin tidak boleh negatif.", 400);
  }

  if (input.fromWalletId === input.toWalletId) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Dompet tujuan harus berbeda dengan dompet asal.",
      400,
    );
  }

  return prisma.$transaction(async (tx) => {
    const wallets = await tx.wallet.findMany({
      where: { userId, id: { in: [input.fromWalletId, input.toWalletId] } },
      select: {
        id: true,
        name: true,
        classification: true,
        currentBalance: true,
        allowNegative: true,
        negativeLimit: true,
      },
    });

    const fromWallet = wallets.find((w) => w.id === input.fromWalletId);
    const toWallet = wallets.find((w) => w.id === input.toWalletId);

    if (!fromWallet) {
      throw new ServiceError("NOT_FOUND", "Dompet asal tidak ditemukan.", 404);
    }

    if (!toWallet) {
      throw new ServiceError("NOT_FOUND", "Dompet tujuan tidak ditemukan.", 404);
    }

    const walletsById = new Map<string, WalletBalanceSnapshot>([
      [fromWallet.id, fromWallet],
      [toWallet.id, toWallet],
    ]);

    const deltas = new Map<string, bigint>();
    accumulateTransactionDeltas(
      deltas,
      {
        type: TransactionType.TRANSFER,
        amountCents,
        wallet: fromWallet,
        toWallet,
      },
      1n,
    );

    let feeCategoryId: string | null = null;
    if (adminFeeCents > 0n) {
      feeCategoryId = await resolveAdminFeeCategoryId(
        tx,
        userId,
        input.adminFeeCategoryId,
      );
      accumulateTransactionDeltas(
        deltas,
        {
          type: TransactionType.EXPENSE,
          amountCents: adminFeeCents,
          wallet: fromWallet,
        },
        1n,
      );
    }

    await applyWalletDeltasStrictly(tx, walletsById, deltas);

    const transferGroupId = adminFeeCents > 0n ? randomUUID() : null;
    const txDate = new Date(input.date);
    const trimmedNote = input.note?.trim() || null;

    const transferRecord = await tx.transaction.create({
      data: {
        userId,
        walletId: fromWallet.id,
        toWalletId: toWallet.id,
        categoryId: null,
        transferGroupId,
        type: TransactionType.TRANSFER,
        amount: new Prisma.Decimal(normalizedAmount),
        date: txDate,
        note: trimmedNote,
      },
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
    });

    let feeRecord: TransactionDTO | null = null;
    if (adminFeeCents > 0n && feeCategoryId) {
      const createdFee = await tx.transaction.create({
        data: {
          userId,
          walletId: fromWallet.id,
          toWalletId: null,
          categoryId: feeCategoryId,
          transferGroupId,
          type: TransactionType.EXPENSE,
          amount: new Prisma.Decimal(normalizedFee),
          date: txDate,
          note: trimmedNote
            ? `Biaya admin transfer (${fromWallet.name} → ${toWallet.name}) — ${trimmedNote}`
            : `Biaya admin transfer (${fromWallet.name} → ${toWallet.name})`,
        },
        include: {
          wallet: { select: { name: true } },
          toWallet: { select: { name: true } },
          category: { select: { name: true, color: true, icon: true } },
        },
      });
      feeRecord = toTransactionDTO(createdFee);
    }

    return {
      transfer: toTransactionDTO(transferRecord),
      adminFeeTransaction: feeRecord,
      transferGroupId,
    };
  });
}

/**
 * Mode Cepat Mutasi / Settlement COD (Kasus Driver Ojol):
 * - Saldo dompet asal terpotong X (`deductedAmount`), dompet tujuan menerima tunai Y (`cashReceived`).
 * - Dalam satu transaksi atomik:
 *   (a) TRANSFER sebesar X dari Dompet Asal ke Dompet Tujuan.
 *   (b) Jika Y > X, INCOME sebesar (Y - X) ke Dompet Tujuan dengan kategori pendapatan.
 */
export async function createCodSettlement(
  userId: string,
  input: CreateCodSettlementInput,
): Promise<CodSettlementResult> {
  const normalizedDeducted = normalizeDecimal(input.deductedAmount);
  const normalizedReceived = normalizeDecimal(input.cashReceived);
  const deductedCents = decimalStringToCents(normalizedDeducted);
  const receivedCents = decimalStringToCents(normalizedReceived);
  const netIncomeCents = receivedCents - deductedCents;

  if (deductedCents <= 0n || receivedCents <= 0n) {
    throw new ServiceError("VALIDATION_ERROR", "Nominal COD harus lebih besar dari 0.", 400);
  }

  if (netIncomeCents < 0n) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Total tunai diterima tidak boleh lebih kecil dari saldo terpotong.",
      400,
    );
  }

  if (input.fromWalletId === input.toWalletId) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Dompet penerima harus berbeda dengan dompet terpotong.",
      400,
    );
  }

  return prisma.$transaction(async (tx) => {
    const wallets = await tx.wallet.findMany({
      where: { userId, id: { in: [input.fromWalletId, input.toWalletId] } },
      select: {
        id: true,
        name: true,
        classification: true,
        currentBalance: true,
        allowNegative: true,
        negativeLimit: true,
      },
    });

    const fromWallet = wallets.find((w) => w.id === input.fromWalletId);
    const toWallet = wallets.find((w) => w.id === input.toWalletId);

    if (!fromWallet) {
      throw new ServiceError("NOT_FOUND", "Dompet terpotong tidak ditemukan.", 404);
    }

    if (!toWallet) {
      throw new ServiceError("NOT_FOUND", "Dompet penerima tidak ditemukan.", 404);
    }

    let incomeCategoryId: string | null = null;
    if (netIncomeCents > 0n) {
      if (!input.incomeCategoryId) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Kategori pendapatan wajib dipilih untuk selisih pendapatan COD.",
          400,
        );
      }

      const category = await tx.category.findFirst({
        where: { id: input.incomeCategoryId, userId },
        select: { id: true, type: true },
      });

      if (!category) {
        throw new ServiceError("NOT_FOUND", "Kategori pendapatan tidak ditemukan.", 404);
      }

      if (category.type !== TransactionType.INCOME) {
        throw new ServiceError(
          "VALIDATION_ERROR",
          "Kategori selisih COD harus bertipe Pemasukan.",
          400,
        );
      }

      incomeCategoryId = category.id;
    }

    const walletsById = new Map<string, WalletBalanceSnapshot>([
      [fromWallet.id, fromWallet],
      [toWallet.id, toWallet],
    ]);

    const deltas = new Map<string, bigint>();
    accumulateTransactionDeltas(
      deltas,
      {
        type: TransactionType.TRANSFER,
        amountCents: deductedCents,
        wallet: fromWallet,
        toWallet,
      },
      1n,
    );

    if (netIncomeCents > 0n) {
      accumulateTransactionDeltas(
        deltas,
        {
          type: TransactionType.INCOME,
          amountCents: netIncomeCents,
          wallet: toWallet,
        },
        1n,
      );
    }

    await applyWalletDeltasStrictly(tx, walletsById, deltas);

    const transferGroupId = netIncomeCents > 0n ? randomUUID() : null;
    const txDate = new Date(input.date);
    const trimmedNote = input.note?.trim() || null;

    const transferRecord = await tx.transaction.create({
      data: {
        userId,
        walletId: fromWallet.id,
        toWalletId: toWallet.id,
        categoryId: null,
        transferGroupId,
        type: TransactionType.TRANSFER,
        amount: new Prisma.Decimal(normalizedDeducted),
        date: txDate,
        note: trimmedNote
          ? `Mutasi COD — ${trimmedNote}`
          : `Mutasi COD (${fromWallet.name} → ${toWallet.name})`,
      },
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
    });

    let incomeRecord: TransactionDTO | null = null;
    if (netIncomeCents > 0n && incomeCategoryId) {
      const createdIncome = await tx.transaction.create({
        data: {
          userId,
          walletId: toWallet.id,
          toWalletId: null,
          categoryId: incomeCategoryId,
          transferGroupId,
          type: TransactionType.INCOME,
          amount: new Prisma.Decimal(centsToDecimalString(netIncomeCents)),
          date: txDate,
          note: trimmedNote
            ? `Pendapatan bersih COD — ${trimmedNote}`
            : `Pendapatan bersih COD (${fromWallet.name} → ${toWallet.name})`,
        },
        include: {
          wallet: { select: { name: true } },
          toWallet: { select: { name: true } },
          category: { select: { name: true, color: true, icon: true } },
        },
      });
      incomeRecord = toTransactionDTO(createdIncome);
    }

    return {
      transfer: toTransactionDTO(transferRecord),
      incomeTransaction: incomeRecord,
      transferGroupId,
    };
  });
}
