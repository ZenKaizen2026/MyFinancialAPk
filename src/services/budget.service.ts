import { Prisma, TransactionType } from "@prisma/client";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type { CreateBudgetInput, UpdateBudgetInput } from "@/lib/validations";

export type BudgetAlertStatus = "SAFE" | "WARNING" | "EXCEEDED";

export interface BudgetDTO {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  month: string;
  limitAmount: string;
  spentAmount: string;
  remainingAmount: string;
  usagePercentage: number;
  alertThreshold: number;
  alertStatus: BudgetAlertStatus;
  createdAt: string;
}

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

function resolveBudgetMonth(month?: string): {
  key: string;
  start: Date;
  end: Date;
} {
  let year: number;
  let monthIndex: number;
  let key: string;

  if (!month) {
    const now = new Date();
    year = now.getUTCFullYear();
    monthIndex = now.getUTCMonth();
    key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  } else {
    const match = MONTH_PATTERN.exec(month.trim());
    if (!match) {
      throw new ServiceError(
        "VALIDATION_ERROR",
        "Format bulan anggaran harus YYYY-MM (contoh: 2026-12).",
        400,
      );
    }
    year = Number(match[1]);
    monthIndex = Number(match[2]) - 1;
    key = `${match[1]}-${match[2]}`;
  }

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));

  return { key, start, end };
}

export function evaluateBudgetAlertStatus(
  spentCents: bigint,
  limitCents: bigint,
  alertThreshold: number,
): BudgetAlertStatus {
  if (limitCents <= 0n) return "EXCEEDED";
  if (spentCents > limitCents) return "EXCEEDED";
  if (spentCents * 100n >= limitCents * BigInt(alertThreshold)) {
    return "WARNING";
  }
  return "SAFE";
}

function toBudgetDTO(
  budget: {
    id: string;
    categoryId: string;
    month: string;
    limitAmount: Prisma.Decimal;
    alertThreshold: number;
    createdAt: Date;
    category: {
      name: string;
      color: string | null;
      icon: string | null;
    };
  },
  spentCents: bigint,
): BudgetDTO {
  const limitCents = decimalStringToCents(budget.limitAmount.toString());
  const remainingCents = limitCents - spentCents;
  const usagePercentage =
    limitCents > 0n ? Number((spentCents * 1000n) / limitCents) / 10 : 0;

  return {
    id: budget.id,
    categoryId: budget.categoryId,
    categoryName: budget.category.name,
    categoryColor: budget.category.color,
    categoryIcon: budget.category.icon,
    month: budget.month,
    limitAmount: centsToDecimalString(limitCents),
    spentAmount: centsToDecimalString(spentCents),
    remainingAmount: centsToDecimalString(remainingCents),
    usagePercentage,
    alertThreshold: budget.alertThreshold,
    alertStatus: evaluateBudgetAlertStatus(
      spentCents,
      limitCents,
      budget.alertThreshold,
    ),
    createdAt: budget.createdAt.toISOString(),
  };
}

async function getCategoryExpenseMap(
  userId: string,
  categoryIds: string[],
  start: Date,
  end: Date,
): Promise<Map<string, bigint>> {
  const spentByCategory = new Map<string, bigint>();
  if (categoryIds.length === 0) return spentByCategory;

  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      type: TransactionType.EXPENSE,
      categoryId: { in: categoryIds },
      date: { gte: start, lte: end },
    },
    _sum: { amount: true },
  });

  for (const row of grouped) {
    if (!row.categoryId || !row._sum.amount) continue;
    spentByCategory.set(
      row.categoryId,
      decimalStringToCents(row._sum.amount.toString()),
    );
  }

  return spentByCategory;
}

/**
 * Daftar anggaran bulanan per kategori beserta total pengeluaran aktual (`EXPENSE` saja)
 * dan status peringatan (`SAFE` | `WARNING` | `EXCEEDED`).
 */
export async function listBudgets(
  userId: string,
  month?: string,
): Promise<BudgetDTO[]> {
  const target = resolveBudgetMonth(month);

  const budgets = await prisma.budget.findMany({
    where: { userId, month: target.key },
    include: {
      category: { select: { name: true, color: true, icon: true } },
    },
    orderBy: [{ createdAt: "asc" }],
  });

  const categoryIds = budgets.map((b) => b.categoryId);
  const spentMap = await getCategoryExpenseMap(
    userId,
    categoryIds,
    target.start,
    target.end,
  );

  return budgets.map((budget) =>
    toBudgetDTO(budget, spentMap.get(budget.categoryId) ?? 0n),
  );
}

export async function createBudget(
  userId: string,
  input: CreateBudgetInput,
): Promise<BudgetDTO> {
  const target = resolveBudgetMonth(input.month);
  const normalizedLimit = centsToDecimalString(decimalStringToCents(input.limitAmount));

  const [category, duplicate] = await Promise.all([
    prisma.category.findFirst({
      where: { id: input.categoryId, userId },
      select: { id: true, type: true },
    }),
    prisma.budget.findFirst({
      where: { userId, categoryId: input.categoryId, month: target.key },
      select: { id: true },
    }),
  ]);

  if (!category) {
    throw new ServiceError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  if (category.type !== TransactionType.EXPENSE) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Anggaran bulanan hanya dapat dibuat untuk kategori bertipe Pengeluaran.",
      400,
    );
  }

  if (duplicate) {
    throw new ServiceError(
      "CONFLICT",
      "Anggaran untuk kategori dan bulan tersebut sudah ada.",
      409,
    );
  }

  const created = await prisma.budget.create({
    data: {
      userId,
      categoryId: category.id,
      month: target.key,
      limitAmount: new Prisma.Decimal(normalizedLimit),
      alertThreshold: input.alertThreshold,
    },
    include: {
      category: { select: { name: true, color: true, icon: true } },
    },
  });

  const spentMap = await getCategoryExpenseMap(
    userId,
    [created.categoryId],
    target.start,
    target.end,
  );

  return toBudgetDTO(created, spentMap.get(created.categoryId) ?? 0n);
}

export async function updateBudget(
  userId: string,
  id: string,
  input: UpdateBudgetInput,
): Promise<BudgetDTO> {
  const existing = await prisma.budget.findFirst({
    where: { id, userId },
    select: { id: true, month: true, categoryId: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Anggaran tidak ditemukan.", 404);
  }

  const updated = await prisma.budget.update({
    where: { id: existing.id },
    data: {
      ...(input.limitAmount !== undefined
        ? {
            limitAmount: new Prisma.Decimal(
              centsToDecimalString(decimalStringToCents(input.limitAmount)),
            ),
          }
        : {}),
      ...(input.alertThreshold !== undefined
        ? { alertThreshold: input.alertThreshold }
        : {}),
    },
    include: {
      category: { select: { name: true, color: true, icon: true } },
    },
  });

  const target = resolveBudgetMonth(updated.month);
  const spentMap = await getCategoryExpenseMap(
    userId,
    [updated.categoryId],
    target.start,
    target.end,
  );

  return toBudgetDTO(updated, spentMap.get(updated.categoryId) ?? 0n);
}

export async function deleteBudget(
  userId: string,
  id: string,
): Promise<{ deletedId: string }> {
  const existing = await prisma.budget.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Anggaran tidak ditemukan.", 404);
  }

  await prisma.budget.delete({
    where: { id: existing.id },
  });

  return { deletedId: existing.id };
}
