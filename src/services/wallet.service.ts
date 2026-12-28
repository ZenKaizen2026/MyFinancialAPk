import { Prisma, TransactionType, type WalletType } from "@prisma/client";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type { CreateWalletInput, UpdateWalletInput } from "@/lib/validations";

export interface WalletDTO {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: string;
  currentBalance: string;
  currency: string;
  color: string | null;
  icon: string | null;
  createdAt: string;
}

function normalizeDecimal(value: Prisma.Decimal | string | number): string {
  const raw = typeof value === "string" ? value : value.toString();
  return centsToDecimalString(decimalStringToCents(raw));
}

function computeWalletBalanceCents(
  initialBalance: Prisma.Decimal | string,
  incomeSum: Prisma.Decimal | string | null | undefined,
  expenseSum: Prisma.Decimal | string | null | undefined,
): string {
  const initialCents = decimalStringToCents(initialBalance.toString());
  const incomeCents = incomeSum ? decimalStringToCents(incomeSum.toString()) : 0n;
  const expenseCents = expenseSum ? decimalStringToCents(expenseSum.toString()) : 0n;
  return centsToDecimalString(initialCents + incomeCents - expenseCents);
}

export async function listWallets(userId: string): Promise<WalletDTO[]> {
  const [wallets, groupedTotals] = await Promise.all([
    prisma.wallet.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transaction.groupBy({
      by: ["walletId", "type"],
      where: { userId },
      _sum: { amount: true },
    }),
  ]);

  const totalsByWallet = new Map<
    string,
    { income: Prisma.Decimal | null; expense: Prisma.Decimal | null }
  >();

  for (const row of groupedTotals) {
    const entry = totalsByWallet.get(row.walletId) ?? { income: null, expense: null };
    if (row.type === TransactionType.INCOME) {
      entry.income = row._sum.amount;
    } else if (row.type === TransactionType.EXPENSE) {
      entry.expense = row._sum.amount;
    }
    totalsByWallet.set(row.walletId, entry);
  }

  return wallets.map((wallet) => {
    const totals = totalsByWallet.get(wallet.id);
    return {
      id: wallet.id,
      name: wallet.name,
      type: wallet.type,
      initialBalance: normalizeDecimal(wallet.initialBalance),
      currentBalance: computeWalletBalanceCents(
        wallet.initialBalance,
        totals?.income,
        totals?.expense,
      ),
      currency: wallet.currency,
      color: wallet.color,
      icon: wallet.icon,
      createdAt: wallet.createdAt.toISOString(),
    };
  });
}

export async function getWalletById(userId: string, id: string): Promise<WalletDTO> {
  const wallet = await prisma.wallet.findFirst({
    where: { id, userId },
  });

  if (!wallet) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

  const groupedTotals = await prisma.transaction.groupBy({
    by: ["type"],
    where: { userId, walletId: wallet.id },
    _sum: { amount: true },
  });

  let income: Prisma.Decimal | null = null;
  let expense: Prisma.Decimal | null = null;

  for (const row of groupedTotals) {
    if (row.type === TransactionType.INCOME) {
      income = row._sum.amount;
    } else if (row.type === TransactionType.EXPENSE) {
      expense = row._sum.amount;
    }
  }

  return {
    id: wallet.id,
    name: wallet.name,
    type: wallet.type,
    initialBalance: normalizeDecimal(wallet.initialBalance),
    currentBalance: computeWalletBalanceCents(wallet.initialBalance, income, expense),
    currency: wallet.currency,
    color: wallet.color,
    icon: wallet.icon,
    createdAt: wallet.createdAt.toISOString(),
  };
}

export async function createWallet(
  userId: string,
  input: CreateWalletInput,
): Promise<WalletDTO> {
  const normalizedInitial = normalizeDecimal(input.initialBalance);

  const wallet = await prisma.wallet.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      initialBalance: new Prisma.Decimal(normalizedInitial),
      currency: input.currency,
      color: input.color ?? null,
      icon: input.icon ?? null,
    },
  });

  return {
    id: wallet.id,
    name: wallet.name,
    type: wallet.type,
    initialBalance: normalizedInitial,
    currentBalance: normalizedInitial,
    currency: wallet.currency,
    color: wallet.color,
    icon: wallet.icon,
    createdAt: wallet.createdAt.toISOString(),
  };
}

export async function updateWallet(
  userId: string,
  id: string,
  input: UpdateWalletInput,
): Promise<WalletDTO> {
  const existing = await prisma.wallet.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Dompet tidak ditemukan.", 404);
  }

  await prisma.wallet.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.initialBalance !== undefined
        ? { initialBalance: new Prisma.Decimal(normalizeDecimal(input.initialBalance)) }
        : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
    },
  });

  return getWalletById(userId, existing.id);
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

  const transactionCount = await prisma.transaction.count({
    where: { userId, walletId: existing.id },
  });

  if (transactionCount > 0) {
    throw new ServiceError(
      "CONFLICT",
      "Dompet tidak dapat dihapus karena masih memiliki transaksi terkait.",
      409,
    );
  }

  await prisma.wallet.delete({
    where: { id: existing.id },
  });

  return { deletedId: existing.id };
}
