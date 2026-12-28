import { Prisma, type TransactionType } from "@prisma/client";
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
  categoryId: string | null;
  type: TransactionType;
  amount: Prisma.Decimal;
  date: Date;
  note: string | null;
  createdAt: Date;
  wallet: { name: string };
  category: { name: string; color: string | null; icon: string | null } | null;
}): TransactionDTO {
  return {
    id: tx.id,
    walletId: tx.walletId,
    walletName: tx.wallet.name,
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
    ...(filters.walletId ? { walletId: filters.walletId } : {}),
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
  const [wallet, category] = await Promise.all([
    prisma.wallet.findFirst({
      where: { id: input.walletId, userId },
      select: { id: true },
    }),
    prisma.category.findFirst({
      where: { id: input.categoryId, userId },
      select: { id: true, type: true },
    }),
  ]);

  if (!wallet) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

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

  const normalizedAmount = normalizeDecimal(input.amount);

  const created = await prisma.transaction.create({
    data: {
      userId,
      walletId: wallet.id,
      categoryId: category.id,
      type: input.type,
      amount: new Prisma.Decimal(normalizedAmount),
      date: new Date(input.date),
      note: input.note ?? null,
    },
    include: {
      wallet: { select: { name: true } },
      category: { select: { name: true, color: true, icon: true } },
    },
  });

  return toTransactionDTO(created);
}

export async function updateTransaction(
  userId: string,
  id: string,
  input: UpdateTransactionInput,
): Promise<TransactionDTO> {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Transaksi tidak ditemukan.", 404);
  }

  const targetWalletId = input.walletId ?? existing.walletId;
  const targetCategoryId = input.categoryId ?? existing.categoryId;
  const targetType = input.type ?? existing.type;

  if (!targetCategoryId) {
    throw new ServiceError("VALIDATION_ERROR", "Kategori wajib diisi untuk transaksi ini.", 400);
  }

  const [wallet, category] = await Promise.all([
    input.walletId !== undefined
      ? prisma.wallet.findFirst({
          where: { id: targetWalletId, userId },
          select: { id: true },
        })
      : Promise.resolve({ id: existing.walletId }),
    prisma.category.findFirst({
      where: { id: targetCategoryId, userId },
      select: { id: true, type: true },
    }),
  ]);

  if (!wallet) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

  if (!category) {
    throw new ServiceError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  if (category.type !== targetType) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Tipe kategori tidak cocok dengan tipe transaksi.",
      400,
    );
  }

  const updated = await prisma.transaction.update({
    where: { id: existing.id },
    data: {
      ...(input.walletId !== undefined ? { walletId: wallet.id } : {}),
      ...(input.categoryId !== undefined ? { categoryId: category.id } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.amount !== undefined
        ? { amount: new Prisma.Decimal(normalizeDecimal(input.amount)) }
        : {}),
      ...(input.date !== undefined ? { date: new Date(input.date) } : {}),
      ...(input.note !== undefined ? { note: input.note } : {}),
    },
    include: {
      wallet: { select: { name: true } },
      category: { select: { name: true, color: true, icon: true } },
    },
  });

  return toTransactionDTO(updated);
}

export async function deleteTransaction(
  userId: string,
  id: string,
): Promise<{ deletedId: string }> {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Transaksi tidak ditemukan.", 404);
  }

  await prisma.transaction.delete({
    where: { id: existing.id },
  });

  return { deletedId: existing.id };
}
