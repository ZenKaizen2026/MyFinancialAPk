import {
  AssetLiquidity,
  Prisma,
  TransactionType,
  WalletClassification,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  calculateGoalPlan,
  evaluateDebtServiceRatio,
  evaluateDebtToAssetRatio,
  evaluateEmergencyFundCoverage,
  evaluateLiquidityRatio,
  evaluateSavingRatio,
  evaluateSpendingPace,
} from "@/lib/financial-health-engine";
import { financialHealthQuerySchema } from "@/lib/validations";

const mockPrisma = vi.hoisted(() => ({
  wallet: {
    findMany: vi.fn(),
  },
  transaction: {
    findMany: vi.fn(),
  },
  budget: {
    findMany: vi.fn(),
  },
  savingGoal: {
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import { getFinancialHealthReport } from "@/services/financial-health.service";

describe("Phase 5A — Rule-Based Financial Health Engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mengevaluasi Saving Ratio sesuai ambang batas OJK (>=20% sehat, 10–<20% cukup, <10% waspada, <=0% kritis)", () => {
    expect(evaluateSavingRatio(250000000n, 1000000000n).level).toBe("HEALTHY");
    expect(evaluateSavingRatio(150000000n, 1000000000n).level).toBe("ADEQUATE");
    expect(evaluateSavingRatio(50000000n, 1000000000n).level).toBe("WARNING");
    expect(evaluateSavingRatio(0n, 1000000000n).level).toBe("CRITICAL");
  });

  it("mengevaluasi DSR (<=30% sehat, 30–35% waspada, >35% kritis) & Debt-to-Asset (<=50% sehat)", () => {
    expect(evaluateDebtServiceRatio(250000000n, 1000000000n).level).toBe("HEALTHY");
    expect(evaluateDebtServiceRatio(330000000n, 1000000000n).level).toBe("WARNING");
    expect(evaluateDebtServiceRatio(400000000n, 1000000000n).level).toBe("CRITICAL");

    expect(evaluateDebtToAssetRatio(400000000n, 1000000000n).level).toBe("HEALTHY");
    expect(evaluateDebtToAssetRatio(600000000n, 1000000000n).level).toBe("WARNING");
    expect(evaluateDebtToAssetRatio(1200000000n, 1000000000n).level).toBe("CRITICAL");
  });

  it("mengevaluasi Emergency Fund Coverage (SINGLE vs FAMILY_OR_FREELANCER) & Liquidity Ratio", () => {
    // 4 bulan pengeluaran: HEALTHY untuk SINGLE (3–6 bln), WARNING untuk FAMILY (6–12 bln)
    expect(evaluateEmergencyFundCoverage(1600000000n, 400000000n, "SINGLE").level).toBe("HEALTHY");
    expect(
      evaluateEmergencyFundCoverage(1600000000n, 400000000n, "FAMILY_OR_FREELANCER").level,
    ).toBe("WARNING");
    expect(evaluateEmergencyFundCoverage(2400000000n, 400000000n, "SINGLE").level).toBe("OPTIMAL");

    expect(evaluateLiquidityRatio(1200000000n, 400000000n).level).toBe("HEALTHY");
    expect(evaluateLiquidityRatio(600000000n, 400000000n).level).toBe("WARNING");
    expect(evaluateLiquidityRatio(200000000n, 400000000n).level).toBe("CRITICAL");
  });

  it("mengevaluasi Early Warning Spending Pace Index & Remaining Daily Allowance", () => {
    // Hari ke-15 dari 30 hari (50% waktu berlalu), belanja 50% budget -> index 1.00 (ON_TRACK)
    const onTrack = evaluateSpendingPace({
      variableSpentCents: 150000000n,
      variableBudgetCents: 300000000n,
      daysElapsed: 15,
      totalDaysInMonth: 30,
    });
    expect(onTrack.level).toBe("ON_TRACK");
    expect(onTrack.spendingPaceIndex).toBe(1);

    // Hari ke-15 dari 30 hari (50%), belanja 55% budget -> index 1.10 (WARNING)
    const warning = evaluateSpendingPace({
      variableSpentCents: 165000000n,
      variableBudgetCents: 300000000n,
      daysElapsed: 15,
      totalDaysInMonth: 30,
    });
    expect(warning.level).toBe("WARNING");
    expect(warning.spendingPaceIndex).toBe(1.1);

    // Hari ke-15 dari 30 hari (50%), belanja 70% budget -> index 1.40 (DANGER)
    const danger = evaluateSpendingPace({
      variableSpentCents: 210000000n,
      variableBudgetCents: 300000000n,
      daysElapsed: 15,
      totalDaysInMonth: 30,
    });
    expect(danger.level).toBe("DANGER");
    expect(danger.spendingPaceIndex).toBe(1.4);
  });

  it("menghitung Goal-Based Planning (Kasus A jangka pendek & Kasus B jangka menengah dengan inflasi + PMT)", () => {
    // Kasus A: Laptop Rp 9.000.000 dalam 10 bulan, saldo awal Rp 1.000.000 -> Rp 800.000/bulan
    const shortTerm = calculateGoalPlan({
      goalId: "g-laptop",
      name: "Beli Laptop Kerja",
      targetNowCents: 900000000n,
      currentBalanceCents: 100000000n,
      monthsRemaining: 10,
      freeSavingCapacityCents: 100000000n,
    });
    expect(shortTerm.horizon).toBe("SHORT_TERM");
    expect(shortTerm.requiredMonthlySaving).toBe("800000.00");
    expect(shortTerm.isFeasible).toBe(true);

    // Kasus B: Dana nikah Rp 100jt, 36 bulan, saldo awal Rp 10jt, inflasi 4%, return 6%/tahun
    const mediumTerm = calculateGoalPlan({
      goalId: "g-nikah",
      name: "Dana Nikah",
      targetNowCents: 10000000000n,
      currentBalanceCents: 1000000000n,
      monthsRemaining: 36,
      annualInflationRate: 0.04,
      annualReturnRate: 0.06,
      freeSavingCapacityCents: 150000000n,
    });
    expect(mediumTerm.horizon).toBe("MEDIUM_TERM");
    expect(mediumTerm.targetFutureValue).toBe("112486400.00");
    expect(mediumTerm.isFeasible).toBe(false);
    expect(mediumTerm.adjustmentLevers).toHaveLength(3);
  });

  it("getFinancialHealthReport mengagregasi data userId secara terisolasi dan memvalidasi query Zod", async () => {
    const query = financialHealthQuerySchema.parse({
      month: "2026-12",
      profile: "SINGLE",
    });
    expect(query.annualInflationRate).toBe(0.04);

    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-bank",
        classification: WalletClassification.ASSET,
        liquidityTier: AssetLiquidity.CASH_LIQUID,
        currentBalance: new Prisma.Decimal("15000000.00"),
      },
      {
        id: "w-goal",
        classification: WalletClassification.ASSET,
        liquidityTier: AssetLiquidity.CASH_LIQUID,
        currentBalance: new Prisma.Decimal("5000000.00"),
      },
      {
        id: "w-cc",
        classification: WalletClassification.LIABILITY,
        liquidityTier: null,
        currentBalance: new Prisma.Decimal("2000000.00"),
      },
    ]);

    mockPrisma.transaction.findMany.mockResolvedValue([
      {
        type: TransactionType.INCOME,
        amount: new Prisma.Decimal("10000000.00"),
        toWalletId: null,
      },
      {
        type: TransactionType.EXPENSE,
        amount: new Prisma.Decimal("4000000.00"),
        toWalletId: null,
      },
      {
        type: TransactionType.TRANSFER,
        amount: new Prisma.Decimal("2500000.00"),
        toWalletId: "w-goal",
      },
      {
        type: TransactionType.TRANSFER,
        amount: new Prisma.Decimal("1000000.00"),
        toWalletId: "w-cc",
      },
    ]);

    mockPrisma.budget.findMany.mockResolvedValue([
      { limitAmount: new Prisma.Decimal("5000000.00") },
    ]);

    mockPrisma.savingGoal.findMany.mockResolvedValue([
      {
        id: "g-1",
        walletId: "w-goal",
        name: "Dana Darurat",
        targetAmount: new Prisma.Decimal("15000000.00"),
        deadline: new Date("2027-10-01T00:00:00.000Z"),
        wallet: {
          id: "w-goal",
          currentBalance: new Prisma.Decimal("5000000.00"),
        },
      },
    ]);

    const report = await getFinancialHealthReport("user-a", {
      month: "2026-12",
      profile: "SINGLE",
      now: new Date("2026-12-15T12:00:00.000Z"),
    });

    expect(report.month).toBe("2026-12");
    expect(report.overallScore).toBeGreaterThanOrEqual(80);
    expect(report.metrics.monthlyIncome).toBe("10000000.00");
    expect(report.metrics.monthlySaving).toBe("2500000.00");
    expect(report.metrics.monthlyDebtPayment).toBe("1000000.00");
    expect(report.indicators).toHaveLength(5);
    expect(report.goalPlans).toHaveLength(1);
    expect(report.disclaimer).toContain("Disclaimer:");
    expect(mockPrisma.wallet.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-a" } }),
    );
  });
});
