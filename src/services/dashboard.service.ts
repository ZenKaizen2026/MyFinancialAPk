import {
  AssetLiquidity,
  TransactionType,
  WalletClassification,
} from "@prisma/client";
import {
  centsToDecimalString,
  decimalStringToCents,
  sumDecimalStrings,
} from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import { type TransactionDTO } from "@/services/transaction.service";
import { listWallets } from "@/services/wallet.service";

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  color: string | null;
  icon: string | null;
  total: string;
  percentage: number;
}

export interface MonthlySeriesItem {
  month: string;
  label: string;
  income: string;
  expense: string;
  net: string;
}

export interface WeeklySeriesItem {
  week: 1 | 2 | 3 | 4;
  label: string;
  rangeLabel: string;
  income: string;
  expense: string;
  net: string;
}

export interface DailyCashflowItem {
  date: string;
  income: string;
  expense: string;
}

export interface DashboardSummaryDTO {
  month: string;
  totalBalance: string;
  monthlyIncome: string;
  monthlyExpense: string;
  netCashflow: string;
  byCategory: CategoryBreakdownItem[];
  monthlySeries: MonthlySeriesItem[];
  weeklySeries: WeeklySeriesItem[];
  dailyCashFlow: DailyCashflowItem[];
  recentTransactions: TransactionDTO[];
}

export interface FinancialSummaryDTO {
  month: string;
  totalAssets: string;
  totalPositiveAssets: string;
  liquidAssets: string;
  investmentAssets: string;
  totalLiabilities: string;
  totalShortTermLiabilities: string;
  negativeWalletsCount: number;
  netWorth: string;
  liquidityRatio: number;
  monthlyIncome: string;
  monthlyExpense: string;
  netCashflow: string;
}

const MONTH_LABELS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

function resolveTargetMonth(month?: string): { year: number; monthIndex: number; key: string } {
  if (!month) {
    const now = new Date();
    const year = now.getUTCFullYear();
    const monthIndex = now.getUTCMonth();
    const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    return { year, monthIndex, key };
  }

  const match = MONTH_PATTERN.exec(month.trim());
  if (!match) {
    throw new ServiceError(
      "VALIDATION_ERROR",
      "Format bulan harus YYYY-MM (contoh: 2026-12).",
      400,
    );
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  return { year, monthIndex, key: `${match[1]}-${match[2]}` };
}

function formatMonthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Memetakan tanggal dalam bulan (1..31) ke 4 bucket mingguan tetap:
 * M1: 1–7, M2: 8–14, M3: 15–21, M4: 22–akhir bulan.
 */
export function getMonthWeekBucket(dayOfMonth: number): 1 | 2 | 3 | 4 {
  if (dayOfMonth <= 7) return 1;
  if (dayOfMonth <= 14) return 2;
  if (dayOfMonth <= 21) return 3;
  return 4;
}

export async function getDashboardSummary(
  userId: string,
  month?: string,
): Promise<DashboardSummaryDTO> {
  const target = resolveTargetMonth(month);

  // Rentang 6 bulan terakhir (termasuk bulan target) untuk Recharts ComposedChart
  const seriesStart = new Date(Date.UTC(target.year, target.monthIndex - 5, 1, 0, 0, 0, 0));
  const targetEnd = new Date(Date.UTC(target.year, target.monthIndex + 1, 0, 23, 59, 59, 999));

  const [wallets, windowTransactions, recentRaw] = await Promise.all([
    listWallets(userId),
    prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: seriesStart,
          lte: targetEnd,
        },
      },
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
      orderBy: { date: "asc" },
    }),
    prisma.transaction.findMany({
      where: { userId },
      include: {
        wallet: { select: { name: true } },
        toWallet: { select: { name: true } },
        category: { select: { name: true, color: true, icon: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
  ]);

  const totalBalance = sumDecimalStrings(wallets.map((w) => w.currentBalance));

  // Siapkan bucket 6 bulan
  const monthBuckets = new Map<string, { label: string; income: bigint; expense: bigint }>();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(target.year, target.monthIndex - offset, 1));
    const key = formatMonthKey(d);
    const label = MONTH_LABELS_ID[d.getUTCMonth()] ?? key;
    monthBuckets.set(key, { label, income: 0n, expense: 0n });
  }

  // Siapkan bucket 4 minggu tetap (M1: 1-7, M2: 8-14, M3: 15-21, M4: 22-akhir bulan)
  const lastDayOfTargetMonth = targetEnd.getUTCDate();
  const weekRanges: Record<1 | 2 | 3 | 4, string> = {
    1: "1–7",
    2: "8–14",
    3: "15–21",
    4: `22–${lastDayOfTargetMonth}`,
  };
  const weekBuckets = new Map<1 | 2 | 3 | 4, { income: bigint; expense: bigint }>([
    [1, { income: 0n, expense: 0n }],
    [2, { income: 0n, expense: 0n }],
    [3, { income: 0n, expense: 0n }],
    [4, { income: 0n, expense: 0n }],
  ]);

  let monthlyIncomeCents = 0n;
  let monthlyExpenseCents = 0n;

  const categoryTotals = new Map<
    string,
    { categoryId: string; categoryName: string; color: string | null; icon: string | null; total: bigint }
  >();
  const dailyTotals = new Map<string, { income: bigint; expense: bigint }>();

  for (const tx of windowTransactions) {
    if (tx.type === TransactionType.TRANSFER) {
      continue;
    }

    const amountCents = decimalStringToCents(tx.amount.toString());
    const txMonthKey = formatMonthKey(tx.date);

    const monthBucket = monthBuckets.get(txMonthKey);
    if (monthBucket) {
      if (tx.type === TransactionType.INCOME) {
        monthBucket.income += amountCents;
      } else {
        monthBucket.expense += amountCents;
      }
    }

    if (txMonthKey === target.key) {
      const dayKey = formatDateKey(tx.date);
      const dayBucket = dailyTotals.get(dayKey) ?? { income: 0n, expense: 0n };
      const weekNum = getMonthWeekBucket(tx.date.getUTCDate());
      const weekBucket = weekBuckets.get(weekNum)!;

      if (tx.type === TransactionType.INCOME) {
        monthlyIncomeCents += amountCents;
        dayBucket.income += amountCents;
        weekBucket.income += amountCents;
      } else {
        monthlyExpenseCents += amountCents;
        dayBucket.expense += amountCents;
        weekBucket.expense += amountCents;

        if (tx.category) {
          const existingCat = categoryTotals.get(tx.category.id);
          if (existingCat) {
            existingCat.total += amountCents;
          } else {
            categoryTotals.set(tx.category.id, {
              categoryId: tx.category.id,
              categoryName: tx.category.name,
              color: tx.category.color,
              icon: tx.category.icon,
              total: amountCents,
            });
          }
        }
      }

      dailyTotals.set(dayKey, dayBucket);
    }
  }

  const byCategory: CategoryBreakdownItem[] = Array.from(categoryTotals.values())
    .sort((a, b) => (b.total > a.total ? 1 : b.total < a.total ? -1 : 0))
    .map((item) => {
      const percentage =
        monthlyExpenseCents > 0n
          ? Number((item.total * 1000n) / monthlyExpenseCents) / 10
          : 0;
      return {
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        color: item.color,
        icon: item.icon,
        total: centsToDecimalString(item.total),
        percentage,
      };
    });

  const monthlySeries: MonthlySeriesItem[] = Array.from(monthBuckets.entries()).map(
    ([monthKey, bucket]) => ({
      month: monthKey,
      label: bucket.label,
      income: centsToDecimalString(bucket.income),
      expense: centsToDecimalString(bucket.expense),
      net: centsToDecimalString(bucket.income - bucket.expense),
    }),
  );

  const weeklySeries: WeeklySeriesItem[] = ([1, 2, 3, 4] as const).map((week) => {
    const bucket = weekBuckets.get(week)!;
    return {
      week,
      label: `M${week}`,
      rangeLabel: weekRanges[week],
      income: centsToDecimalString(bucket.income),
      expense: centsToDecimalString(bucket.expense),
      net: centsToDecimalString(bucket.income - bucket.expense),
    };
  });

  const dailyCashFlow: DailyCashflowItem[] = Array.from(dailyTotals.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => ({
      date,
      income: centsToDecimalString(bucket.income),
      expense: centsToDecimalString(bucket.expense),
    }));

  const recentTransactions: TransactionDTO[] = recentRaw.map((tx) => ({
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
    amount: centsToDecimalString(decimalStringToCents(tx.amount.toString())),
    date: tx.date.toISOString(),
    note: tx.note,
    createdAt: tx.createdAt.toISOString(),
  }));

  return {
    month: target.key,
    totalBalance,
    monthlyIncome: centsToDecimalString(monthlyIncomeCents),
    monthlyExpense: centsToDecimalString(monthlyExpenseCents),
    netCashflow: centsToDecimalString(monthlyIncomeCents - monthlyExpenseCents),
    byCategory,
    monthlySeries,
    weeklySeries,
    dailyCashFlow,
    recentTransactions,
  };
}

/**
 * Mengembalikan ringkasan kekayaan bersih (Net Worth), rasio likuiditas,
 * total aset vs liabilitas, serta arus kas bulanan yang bebas dari transaksi TRANSFER.
 */
export async function getFinancialSummary(
  userId: string,
  month?: string,
): Promise<FinancialSummaryDTO> {
  const target = resolveTargetMonth(month);
  const monthStart = new Date(Date.UTC(target.year, target.monthIndex, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(target.year, target.monthIndex + 1, 0, 23, 59, 59, 999));

  const [wallets, cashflowTotals] = await Promise.all([
    prisma.wallet.findMany({
      where: { userId },
      select: {
        classification: true,
        liquidityTier: true,
        currentBalance: true,
      },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      where: {
        userId,
        type: { in: [TransactionType.INCOME, TransactionType.EXPENSE] },
        date: { gte: monthStart, lte: monthEnd },
      },
      _sum: { amount: true },
    }),
  ]);

  let totalAssetsCents = 0n;
  let liquidAssetsCents = 0n;
  let investmentAssetsCents = 0n;
  let totalLiabilitiesCents = 0n;
  let negativeWalletsCount = 0;

  for (const w of wallets) {
    const balanceCents = decimalStringToCents(w.currentBalance.toString());
    if (w.classification === WalletClassification.LIABILITY) {
      totalLiabilitiesCents += balanceCents;
    } else if (balanceCents < 0n) {
      // Dompet aset yang sedang minus (overdraft/talangan) otomatis menjadi kewajiban jangka pendek
      totalLiabilitiesCents += -balanceCents;
      negativeWalletsCount += 1;
    } else {
      totalAssetsCents += balanceCents;
      if (w.liquidityTier === AssetLiquidity.INVESTMENT_FIXED) {
        investmentAssetsCents += balanceCents;
      } else {
        liquidAssetsCents += balanceCents;
      }
    }
  }

  let monthlyIncomeCents = 0n;
  let monthlyExpenseCents = 0n;
  for (const row of cashflowTotals) {
    const amountCents = row._sum.amount
      ? decimalStringToCents(row._sum.amount.toString())
      : 0n;
    if (row.type === TransactionType.INCOME) {
      monthlyIncomeCents = amountCents;
    } else if (row.type === TransactionType.EXPENSE) {
      monthlyExpenseCents = amountCents;
    }
  }

  const netWorthCents = totalAssetsCents - totalLiabilitiesCents;
  const liquidityRatio =
    totalAssetsCents > 0n
      ? Number((liquidAssetsCents * 1000n) / totalAssetsCents) / 10
      : 0;

  const totalAssetsStr = centsToDecimalString(totalAssetsCents);
  const totalLiabilitiesStr = centsToDecimalString(totalLiabilitiesCents);

  return {
    month: target.key,
    totalAssets: totalAssetsStr,
    totalPositiveAssets: totalAssetsStr,
    liquidAssets: centsToDecimalString(liquidAssetsCents),
    investmentAssets: centsToDecimalString(investmentAssetsCents),
    totalLiabilities: totalLiabilitiesStr,
    totalShortTermLiabilities: totalLiabilitiesStr,
    negativeWalletsCount,
    netWorth: centsToDecimalString(netWorthCents),
    liquidityRatio,
    monthlyIncome: centsToDecimalString(monthlyIncomeCents),
    monthlyExpense: centsToDecimalString(monthlyExpenseCents),
    netCashflow: centsToDecimalString(monthlyIncomeCents - monthlyExpenseCents),
  };
}
