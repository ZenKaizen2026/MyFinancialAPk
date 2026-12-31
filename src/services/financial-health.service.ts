import {
  AssetLiquidity,
  TransactionType,
  WalletClassification,
} from "@prisma/client";
import {
  calculateGoalPlan,
  computeOverallHealthScore,
  evaluateDebtServiceRatio,
  evaluateDebtToAssetRatio,
  evaluateEmergencyFundCoverage,
  evaluateLiquidityRatio,
  evaluateSavingRatio,
  evaluateSpendingPace,
  FINANCIAL_HEALTH_DISCLAIMER,
  type FinancialProfileType,
  type GoalPlanEvaluation,
  type HealthIndicator,
  type SpendingPaceIndicator,
} from "@/lib/financial-health-engine";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";

export interface FinancialHealthReportDTO {
  month: string;
  profile: FinancialProfileType;
  overallScore: number;
  metrics: {
    monthlyIncome: string;
    monthlyExpense: string;
    monthlySaving: string;
    monthlyDebtPayment: string;
    freeSavingCapacity: string;
    totalAssets: string;
    liquidAssets: string;
    totalLiabilities: string;
    totalMonthlyBudget: string;
  };
  indicators: HealthIndicator[];
  spendingPace: SpendingPaceIndicator;
  goalPlans: GoalPlanEvaluation[];
  recommendations: string[];
  disclaimer: string;
}

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

function resolveMonthWindow(month?: string, now: Date = new Date()): {
  key: string;
  start: Date;
  end: Date;
  totalDaysInMonth: number;
  daysElapsed: number;
} {
  let year: number;
  let monthIndex: number;
  let key: string;

  if (!month) {
    year = now.getUTCFullYear();
    monthIndex = now.getUTCMonth();
    key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  } else {
    const match = MONTH_PATTERN.exec(month.trim());
    if (!match) {
      throw new ServiceError(
        "VALIDATION_ERROR",
        "Format bulan harus YYYY-MM (contoh: 2026-12).",
        400,
      );
    }
    year = Number(match[1]);
    monthIndex = Number(match[2]) - 1;
    key = `${match[1]}-${match[2]}`;
  }

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));
  const totalDaysInMonth = end.getUTCDate();

  let daysElapsed: number;
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth();

  if (year < currentYear || (year === currentYear && monthIndex < currentMonth)) {
    daysElapsed = totalDaysInMonth;
  } else if (year === currentYear && monthIndex === currentMonth) {
    daysElapsed = now.getUTCDate();
  } else {
    daysElapsed = 1;
  }

  return { key, start, end, totalDaysInMonth, daysElapsed };
}

function monthsBetween(from: Date, to: Date): number {
  const yearDiff = to.getUTCFullYear() - from.getUTCFullYear();
  const monthDiff = to.getUTCMonth() - from.getUTCMonth();
  return Math.max(1, yearDiff * 12 + monthDiff);
}

/**
 * Mengagregasi data aktual pengguna (`userId` terisolasi ketat) lalu menjalankan
 * mesin evaluasi kesehatan finansial deterministik (Fase 5A — 100% gratis, tanpa API Key).
 */
export async function getFinancialHealthReport(
  userId: string,
  options: {
    month?: string;
    profile?: FinancialProfileType;
    annualInflationRate?: number;
    annualReturnRate?: number;
    now?: Date;
  } = {},
): Promise<FinancialHealthReportDTO> {
  const now = options.now ?? new Date();
  const profile: FinancialProfileType = options.profile ?? "SINGLE";
  const target = resolveMonthWindow(options.month, now);

  const [wallets, monthTransactions, budgets, savingGoals] = await Promise.all([
    prisma.wallet.findMany({
      where: { userId },
      select: {
        id: true,
        classification: true,
        liquidityTier: true,
        currentBalance: true,
      },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: target.start, lte: target.end },
      },
      select: {
        type: true,
        amount: true,
        toWalletId: true,
      },
    }),
    prisma.budget.findMany({
      where: { userId, month: target.key },
      select: { limitAmount: true },
    }),
    prisma.savingGoal.findMany({
      where: { userId },
      include: {
        wallet: { select: { id: true, currentBalance: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const savingGoalWalletIds = new Set(savingGoals.map((g) => g.walletId));
  const walletMetaById = new Map(wallets.map((w) => [w.id, w]));

  let totalAssetsCents = 0n;
  let liquidAssetsCents = 0n;
  let totalLiabilitiesCents = 0n;

  for (const w of wallets) {
    const balanceCents = decimalStringToCents(w.currentBalance.toString());
    if (w.classification === WalletClassification.LIABILITY) {
      totalLiabilitiesCents += balanceCents;
    } else {
      totalAssetsCents += balanceCents;
      if (w.liquidityTier !== AssetLiquidity.INVESTMENT_FIXED) {
        liquidAssetsCents += balanceCents;
      }
    }
  }

  let monthlyIncomeCents = 0n;
  let monthlyExpenseCents = 0n;
  let monthlySavingTransferCents = 0n;
  let monthlyDebtPaymentCents = 0n;

  for (const tx of monthTransactions) {
    const amountCents = decimalStringToCents(tx.amount.toString());

    if (tx.type === TransactionType.INCOME) {
      monthlyIncomeCents += amountCents;
    } else if (tx.type === TransactionType.EXPENSE) {
      monthlyExpenseCents += amountCents;
    } else if (tx.type === TransactionType.TRANSFER && tx.toWalletId) {
      const destWallet = walletMetaById.get(tx.toWalletId);
      if (destWallet?.classification === WalletClassification.LIABILITY) {
        monthlyDebtPaymentCents += amountCents;
      } else if (
        savingGoalWalletIds.has(tx.toWalletId) ||
        destWallet?.liquidityTier === AssetLiquidity.INVESTMENT_FIXED
      ) {
        monthlySavingTransferCents += amountCents;
      }
    }
  }

  // Jika belum ada transfer tabungan/investasi eksplisit, gunakan surplus kas bersih (> 0)
  const netSurplusCents =
    monthlyIncomeCents > monthlyExpenseCents
      ? monthlyIncomeCents - monthlyExpenseCents
      : 0n;
  const effectiveMonthlySavingCents =
    monthlySavingTransferCents > 0n ? monthlySavingTransferCents : netSurplusCents;

  const freeSavingCapacityCents =
    netSurplusCents > monthlyDebtPaymentCents
      ? netSurplusCents - monthlyDebtPaymentCents
      : 0n;

  const totalMonthlyBudgetCents = budgets.reduce(
    (sum, b) => sum + decimalStringToCents(b.limitAmount.toString()),
    0n,
  );

  const indicators: HealthIndicator[] = [
    evaluateSavingRatio(effectiveMonthlySavingCents, monthlyIncomeCents),
    evaluateDebtServiceRatio(monthlyDebtPaymentCents, monthlyIncomeCents),
    evaluateDebtToAssetRatio(totalLiabilitiesCents, totalAssetsCents),
    evaluateEmergencyFundCoverage(liquidAssetsCents, monthlyExpenseCents, profile),
    evaluateLiquidityRatio(liquidAssetsCents, monthlyExpenseCents),
  ];

  const spendingPace = evaluateSpendingPace({
    variableSpentCents: monthlyExpenseCents,
    variableBudgetCents: totalMonthlyBudgetCents,
    daysElapsed: target.daysElapsed,
    totalDaysInMonth: target.totalDaysInMonth,
  });

  const goalPlans: GoalPlanEvaluation[] = savingGoals.map((goal) => {
    const monthsRemaining = goal.deadline ? monthsBetween(now, goal.deadline) : 12;
    return calculateGoalPlan({
      goalId: goal.id,
      name: goal.name,
      targetNowCents: decimalStringToCents(goal.targetAmount.toString()),
      currentBalanceCents: decimalStringToCents(goal.wallet.currentBalance.toString()),
      monthsRemaining,
      annualInflationRate: options.annualInflationRate,
      annualReturnRate: options.annualReturnRate,
      freeSavingCapacityCents,
    });
  });

  const recommendations: string[] = [];
  for (const ind of indicators) {
    if (ind.level === "CRITICAL" || ind.level === "WARNING") {
      recommendations.push(ind.summary);
    }
  }
  if (spendingPace.level === "DANGER" || spendingPace.level === "WARNING") {
    recommendations.push(spendingPace.summary);
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Kondisi indikator kesehatan finansial Anda berada di jalur sehat. Pertahankan kebiasaan pencatatan rutin dan alokasi tabungan di awal bulan.",
    );
  }

  return {
    month: target.key,
    profile,
    overallScore: computeOverallHealthScore(indicators),
    metrics: {
      monthlyIncome: centsToDecimalString(monthlyIncomeCents),
      monthlyExpense: centsToDecimalString(monthlyExpenseCents),
      monthlySaving: centsToDecimalString(effectiveMonthlySavingCents),
      monthlyDebtPayment: centsToDecimalString(monthlyDebtPaymentCents),
      freeSavingCapacity: centsToDecimalString(freeSavingCapacityCents),
      totalAssets: centsToDecimalString(totalAssetsCents),
      liquidAssets: centsToDecimalString(liquidAssetsCents),
      totalLiabilities: centsToDecimalString(totalLiabilitiesCents),
      totalMonthlyBudget: centsToDecimalString(totalMonthlyBudgetCents),
    },
    indicators,
    spendingPace,
    goalPlans,
    recommendations,
    disclaimer: FINANCIAL_HEALTH_DISCLAIMER,
  };
}
