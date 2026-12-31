import { centsToDecimalString } from "@/lib/money";

export type FinancialProfileType = "SINGLE" | "FAMILY_OR_FREELANCER";

export type IndicatorLevel =
  | "OPTIMAL"
  | "HEALTHY"
  | "ADEQUATE"
  | "WARNING"
  | "CRITICAL"
  | "NO_DATA";

export type SpendingPaceLevel = "ON_TRACK" | "WARNING" | "DANGER" | "NO_BUDGET";

export type GoalHorizon = "SHORT_TERM" | "MEDIUM_TERM" | "LONG_TERM";

export interface HealthIndicator {
  key:
    | "savingRatio"
    | "debtServiceRatio"
    | "debtToAssetRatio"
    | "emergencyFundCoverage"
    | "liquidityRatio";
  label: string;
  value: number;
  unit: "%" | "bulan";
  level: IndicatorLevel;
  targetLabel: string;
  summary: string;
}

export interface SpendingPaceIndicator {
  timeElapsedRatio: number;
  variableSpendRatio: number;
  spendingPaceIndex: number;
  remainingDailyAllowance: string;
  daysElapsed: number;
  totalDaysInMonth: number;
  remainingDays: number;
  level: SpendingPaceLevel;
  summary: string;
}

export interface GoalPlanEvaluation {
  goalId: string;
  name: string;
  horizon: GoalHorizon;
  monthsRemaining: number;
  targetNow: string;
  targetFutureValue: string;
  currentBalance: string;
  requiredMonthlySaving: string;
  isFeasible: boolean;
  monthlyGap: string;
  suggestedInstruments: string[];
  adjustmentLevers: string[];
}

export const FINANCIAL_HEALTH_DISCLAIMER =
  "Disclaimer: Informasi ini bersifat edukasi dan simulasi perencanaan keuangan pribadi berbasis aturan (rule-based), bukan nasihat investasi, hukum, atau pajak resmi. Sebelum mengambil keputusan keuangan berisiko tinggi, pastikan produk dan penyedianya berizin resmi (OJK/LPS/Kemenkeu).";

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

function centsToNumber(cents: bigint): number {
  return Number(cents) / 100;
}

function numberToCents(amount: number): bigint {
  if (!Number.isFinite(amount) || amount <= 0) return 0n;
  return BigInt(Math.round(amount * 100));
}

/**
 * 1. Saving Ratio (%) = (saving_monthly / income_net) × 100%
 * Ideal >= 20%, Cukup/OJK 10–<20%, Waspada 1–<10%, Kritis <= 0%.
 */
export function evaluateSavingRatio(
  savingMonthlyCents: bigint,
  incomeNetCents: bigint,
): HealthIndicator {
  if (incomeNetCents <= 0n) {
    return {
      key: "savingRatio",
      label: "Rasio Tabungan (Saving Ratio)",
      value: 0,
      unit: "%",
      level: "NO_DATA",
      targetLabel: ">= 20% (minimal OJK 10%)",
      summary: "Belum ada pemasukan tercatat pada bulan ini untuk menghitung rasio tabungan.",
    };
  }

  const ratio = roundOneDecimal(
    (centsToNumber(savingMonthlyCents) / centsToNumber(incomeNetCents)) * 100,
  );

  let level: IndicatorLevel;
  let summary: string;

  if (ratio >= 20) {
    level = "HEALTHY";
    summary = `Rasio tabungan ${ratio}% sudah memenuhi target ideal >= 20% dari pemasukan.`;
  } else if (ratio >= 10) {
    level = "ADEQUATE";
    summary = `Rasio tabungan ${ratio}% memenuhi batas minimal OJK (10%), namun masih bisa ditingkatkan menuju 20%.`;
  } else if (ratio > 0) {
    level = "WARNING";
    summary = `Rasio tabungan ${ratio}% masih di bawah 10%. Pertimbangkan menyisihkan tabungan di awal gajian (Pay Yourself First).`;
  } else {
    level = "CRITICAL";
    summary = "Belum ada alokasi tabungan bersih bulan ini (<= 0%). Evaluasi pos pengeluaran fleksibel.";
  }

  return {
    key: "savingRatio",
    label: "Rasio Tabungan (Saving Ratio)",
    value: ratio,
    unit: "%",
    level,
    targetLabel: ">= 20% (minimal OJK 10%)",
    summary,
  };
}

/**
 * 2. Debt Service Ratio / DSR (%) = (debt_payment_monthly / income_net) × 100%
 * Sehat <= 30%, Waspada >30%–35%, Kritis > 35%.
 */
export function evaluateDebtServiceRatio(
  debtPaymentMonthlyCents: bigint,
  incomeNetCents: bigint,
): HealthIndicator {
  if (incomeNetCents <= 0n) {
    return {
      key: "debtServiceRatio",
      label: "Rasio Cicilan Utang (DSR)",
      value: 0,
      unit: "%",
      level: debtPaymentMonthlyCents > 0n ? "CRITICAL" : "NO_DATA",
      targetLabel: "<= 30% dari pemasukan",
      summary:
        debtPaymentMonthlyCents > 0n
          ? "Ada pembayaran cicilan tanpa pemasukan tercatat pada bulan ini."
          : "Belum ada pemasukan atau cicilan utang tercatat bulan ini.",
    };
  }

  const ratio = roundOneDecimal(
    (centsToNumber(debtPaymentMonthlyCents) / centsToNumber(incomeNetCents)) * 100,
  );

  let level: IndicatorLevel;
  let summary: string;

  if (ratio <= 30) {
    level = "HEALTHY";
    summary = `Beban cicilan ${ratio}% masih berada dalam batas sehat (<= 30% pemasukan).`;
  } else if (ratio <= 35) {
    level = "WARNING";
    summary = `Beban cicilan ${ratio}% mendekati batas peringatan OJK (35%). Hindari menambah cicilan baru.`;
  } else {
    level = "CRITICAL";
    summary = `Beban cicilan ${ratio}% melebihi 35% (over-leveraged). Stop utang baru dan prioritaskan pelunasan.`;
  }

  return {
    key: "debtServiceRatio",
    label: "Rasio Cicilan Utang (DSR)",
    value: ratio,
    unit: "%",
    level,
    targetLabel: "<= 30% dari pemasukan",
    summary,
  };
}

/**
 * 3. Debt-to-Asset Ratio (%) = (total_debt / total_assets) × 100%
 * Sehat <= 50%, Waspada > 50%, Kritis > 100%.
 */
export function evaluateDebtToAssetRatio(
  totalDebtCents: bigint,
  totalAssetsCents: bigint,
): HealthIndicator {
  if (totalAssetsCents <= 0n) {
    return {
      key: "debtToAssetRatio",
      label: "Rasio Utang terhadap Aset",
      value: totalDebtCents > 0n ? 100 : 0,
      unit: "%",
      level: totalDebtCents > 0n ? "CRITICAL" : "NO_DATA",
      targetLabel: "<= 50% dari total aset",
      summary:
        totalDebtCents > 0n
          ? "Terdapat kewajiban/utang aktif sementara total aset tercatat Rp 0."
          : "Belum ada aset atau utang tercatat.",
    };
  }

  const ratio = roundOneDecimal(
    (centsToNumber(totalDebtCents) / centsToNumber(totalAssetsCents)) * 100,
  );

  let level: IndicatorLevel;
  let summary: string;

  if (ratio <= 50) {
    level = "HEALTHY";
    summary = `Rasio utang terhadap aset ${ratio}% berada di level sehat (<= 50% acuan OJK).`;
  } else if (ratio <= 100) {
    level = "WARNING";
    summary = `Rasio utang terhadap aset ${ratio}% melebihi 50%. Fokus memperbesar aset dan melunasi liabilitas.`;
  } else {
    level = "CRITICAL";
    summary = `Total utang melebihi total aset (${ratio}%). Kekayaan bersih sedang negatif; prioritaskan pelunasan utang.`;
  }

  return {
    key: "debtToAssetRatio",
    label: "Rasio Utang terhadap Aset",
    value: ratio,
    unit: "%",
    level,
    targetLabel: "<= 50% dari total aset",
    summary,
  };
}

/**
 * 4. Emergency Fund Coverage (bulan) = liquid_assets / expense_total
 * SINGLE: 3–6 bulan | FAMILY_OR_FREELANCER: 6–12 bulan.
 */
export function evaluateEmergencyFundCoverage(
  liquidAssetsCents: bigint,
  monthlyExpenseCents: bigint,
  profile: FinancialProfileType = "SINGLE",
): HealthIndicator {
  const targetLabel =
    profile === "FAMILY_OR_FREELANCER"
      ? "6–12× pengeluaran bulanan"
      : "3–6× pengeluaran bulanan";

  if (monthlyExpenseCents <= 0n) {
    return {
      key: "emergencyFundCoverage",
      label: "Kecukupan Dana Darurat",
      value: 0,
      unit: "bulan",
      level: "NO_DATA",
      targetLabel,
      summary: "Belum ada pengeluaran bulanan tercatat untuk menghitung kecukupan dana darurat.",
    };
  }

  const months = roundOneDecimal(
    centsToNumber(liquidAssetsCents) / centsToNumber(monthlyExpenseCents),
  );

  const [critMax, warnMax, optMin] =
    profile === "FAMILY_OR_FREELANCER" ? [3, 6, 12] : [1, 3, 6];

  let level: IndicatorLevel;
  let summary: string;

  if (months >= optMin) {
    level = "OPTIMAL";
    summary = `Dana likuid mencakup ${months} bulan pengeluaran (optimal untuk profil Anda).`;
  } else if (months >= warnMax) {
    level = "HEALTHY";
    summary = `Dana likuid mencakup ${months} bulan pengeluaran (sehat; teruskan hingga ${optMin} bulan untuk optimal).`;
  } else if (months >= critMax) {
    level = "WARNING";
    summary = `Dana likuid baru mencakup ${months} bulan pengeluaran (target minimal ${warnMax} bulan).`;
  } else {
    level = "CRITICAL";
    summary = `Dana darurat sangat tipis (${months} bulan pengeluaran, di bawah ${critMax} bulan). Prioritaskan mengisi dana darurat terlebih dahulu.`;
  }

  return {
    key: "emergencyFundCoverage",
    label: "Kecukupan Dana Darurat",
    value: months,
    unit: "bulan",
    level,
    targetLabel,
    summary,
  };
}

/**
 * 5. Liquidity Ratio (bulan) = liquid_assets / expense_total
 * Acuan OJK: Sehat >= 3 bulan, Waspada 1–<3 bulan, Kritis < 1 bulan.
 */
export function evaluateLiquidityRatio(
  liquidAssetsCents: bigint,
  monthlyExpenseCents: bigint,
): HealthIndicator {
  if (monthlyExpenseCents <= 0n) {
    return {
      key: "liquidityRatio",
      label: "Rasio Likuiditas (OJK)",
      value: 0,
      unit: "bulan",
      level: "NO_DATA",
      targetLabel: ">= 3 bulan pengeluaran",
      summary: "Belum ada pengeluaran bulanan tercatat untuk menghitung rasio likuiditas.",
    };
  }

  const months = roundOneDecimal(
    centsToNumber(liquidAssetsCents) / centsToNumber(monthlyExpenseCents),
  );

  let level: IndicatorLevel;
  let summary: string;

  if (months >= 3) {
    level = "HEALTHY";
    summary = `Aset likuid mencukupi ${months} bulan pengeluaran (memenuhi standar sehat OJK >= 3 bulan).`;
  } else if (months >= 1) {
    level = "WARNING";
    summary = `Aset likuid baru mencukupi ${months} bulan pengeluaran (waspada, target minimal OJK 3 bulan).`;
  } else {
    level = "CRITICAL";
    summary = `Aset likuid kurang dari 1 bulan pengeluaran (${months} bulan). Perkuat cadangan kas segera.`;
  }

  return {
    key: "liquidityRatio",
    label: "Rasio Likuiditas (OJK)",
    value: months,
    unit: "bulan",
    level,
    targetLabel: ">= 3 bulan pengeluaran",
    summary,
  };
}

/**
 * 6. Early Warning Spending Pace Index
 * Time Elapsed Ratio = (daysElapsed / totalDaysInMonth) × 100%
 * Variable Spend Ratio = (spent / budget) × 100%
 * Spending Pace Index = Variable Spend Ratio / Time Elapsed Ratio
 * Remaining Daily Allowance = max(0, budget - spent) / remainingDays
 */
export function evaluateSpendingPace(params: {
  variableSpentCents: bigint;
  variableBudgetCents: bigint;
  daysElapsed: number;
  totalDaysInMonth: number;
}): SpendingPaceIndicator {
  const safeTotalDays = Math.max(1, params.totalDaysInMonth);
  const safeElapsed = Math.min(safeTotalDays, Math.max(1, params.daysElapsed));
  const remainingDays = Math.max(1, safeTotalDays - safeElapsed + 1);
  const timeElapsedRatio = roundOneDecimal((safeElapsed / safeTotalDays) * 100);

  if (params.variableBudgetCents <= 0n) {
    return {
      timeElapsedRatio,
      variableSpendRatio: 0,
      spendingPaceIndex: 0,
      remainingDailyAllowance: "0.00",
      daysElapsed: safeElapsed,
      totalDaysInMonth: safeTotalDays,
      remainingDays,
      level: "NO_BUDGET",
      summary:
        "Belum ada anggaran bulanan aktif pada bulan ini. Tambahkan anggaran di /api/v1/budgets untuk mengaktifkan peringatan dini laju belanja.",
    };
  }

  const rawSpendRatio =
    (centsToNumber(params.variableSpentCents) /
      centsToNumber(params.variableBudgetCents)) *
    100;
  const variableSpendRatio = roundOneDecimal(rawSpendRatio);
  const rawTimeRatio = (safeElapsed / safeTotalDays) * 100;
  const spendingPaceIndex = roundTwoDecimals(
    rawTimeRatio > 0 ? rawSpendRatio / rawTimeRatio : 0,
  );

  const remainingCents =
    params.variableBudgetCents > params.variableSpentCents
      ? params.variableBudgetCents - params.variableSpentCents
      : 0n;
  const remainingDailyAllowanceCents = remainingCents / BigInt(remainingDays);

  let level: SpendingPaceLevel;
  let summary: string;

  if (spendingPaceIndex > 1.2 || variableSpendRatio >= 100) {
    level = "DANGER";
    summary = `Bahaya overspending: indeks laju belanja ${spendingPaceIndex} (${variableSpendRatio}% anggaran terpakai pada hari ke-${safeElapsed}).`;
  } else if (spendingPaceIndex > 1.0) {
    level = "WARNING";
    summary = `Peringatan dini: laju belanja (${spendingPaceIndex}) lebih cepat dari tanggal berjalan (${timeElapsedRatio}% bulan berlalu).`;
  } else {
    level = "ON_TRACK";
    summary = `Laju belanja terkendali (indeks ${spendingPaceIndex} <= 1.00).`;
  }

  return {
    timeElapsedRatio,
    variableSpendRatio,
    spendingPaceIndex,
    remainingDailyAllowance: centsToDecimalString(remainingDailyAllowanceCents),
    daysElapsed: safeElapsed,
    totalDaysInMonth: safeTotalDays,
    remainingDays,
    level,
    summary,
  };
}

/**
 * 7. Goal-Based Planning (Penyesuaian Inflasi FV, Tabungan Bulanan PMT, & Feasibility Check)
 * Mengacu pada docs/myfinancial_ai_knowledge_base.md Bagian 3.4.
 */
export function calculateGoalPlan(params: {
  goalId: string;
  name: string;
  targetNowCents: bigint;
  currentBalanceCents: bigint;
  monthsRemaining: number;
  annualInflationRate?: number;
  annualReturnRate?: number;
  freeSavingCapacityCents: bigint;
}): GoalPlanEvaluation {
  const months = Math.max(1, Math.round(params.monthsRemaining));
  const years = months / 12;

  let horizon: GoalHorizon;
  let suggestedInstruments: string[];

  if (months < 12) {
    horizon = "SHORT_TERM";
    suggestedInstruments = ["Tabungan terpisah", "Deposito jangka pendek", "Reksa Dana Pasar Uang (RDPU)"];
  } else if (months <= 60) {
    horizon = "MEDIUM_TERM";
    suggestedInstruments = ["RDPU", "Reksa Dana Pendapatan Tetap (RDPT)", "SBN Ritel", "Emas"];
  } else {
    horizon = "LONG_TERM";
    suggestedInstruments = ["SBN Ritel", "RDPT", "Reksa Dana Campuran/Saham", "Emas"];
  }

  const targetNowNum = centsToNumber(params.targetNowCents);
  const currentNum = centsToNumber(params.currentBalanceCents);

  // Sesuai Bagian 3.4: penyesuaian inflasi diterapkan untuk horizon >= 2 tahun (24 bulan)
  const effectiveInflation =
    months >= 24 ? Math.max(0, params.annualInflationRate ?? 0.04) : 0;
  const targetFVNum =
    effectiveInflation > 0
      ? targetNowNum * Math.pow(1 + effectiveInflation, years)
      : targetNowNum;

  // Kasus A (< 12 bulan): tanpa asumsi imbal hasil (r = 0); Kasus B: bunga majemuk bulanan
  const effectiveReturn =
    months >= 12 ? Math.max(0, params.annualReturnRate ?? 0) : 0;
  const monthlyRate = effectiveReturn / 12;

  let requiredMonthlyNum: number;
  if (monthlyRate <= 0) {
    const remaining = Math.max(0, targetFVNum - currentNum);
    requiredMonthlyNum = remaining / months;
  } else {
    const compoundFactor = Math.pow(1 + monthlyRate, months);
    const fvCurrent = currentNum * compoundFactor;
    const remaining = Math.max(0, targetFVNum - fvCurrent);
    requiredMonthlyNum =
      remaining > 0 ? remaining * (monthlyRate / (compoundFactor - 1)) : 0;
  }

  const targetFutureValueCents = numberToCents(targetFVNum);
  const requiredMonthlyCents = numberToCents(requiredMonthlyNum);
  const isFeasible = requiredMonthlyCents <= params.freeSavingCapacityCents;
  const monthlyGapCents = isFeasible
    ? 0n
    : requiredMonthlyCents - (params.freeSavingCapacityCents > 0n ? params.freeSavingCapacityCents : 0n);

  const adjustmentLevers = isFeasible
    ? []
    : [
        "Perpanjang durasi target waktu agar setoran bulanan lebih ringan.",
        "Sesuaikan nominal target secara bertahap sesuai kemampuan arus kas.",
        "Cari ruang efisiensi pada pengeluaran variabel atau tambah sumber pemasukan.",
      ];

  return {
    goalId: params.goalId,
    name: params.name,
    horizon,
    monthsRemaining: months,
    targetNow: centsToDecimalString(params.targetNowCents),
    targetFutureValue: centsToDecimalString(targetFutureValueCents),
    currentBalance: centsToDecimalString(params.currentBalanceCents),
    requiredMonthlySaving: centsToDecimalString(requiredMonthlyCents),
    isFeasible,
    monthlyGap: centsToDecimalString(monthlyGapCents),
    suggestedInstruments,
    adjustmentLevers,
  };
}

/**
 * Menghitung skor kesehatan finansial agregat (0–100) dari indikator yang memiliki data.
 */
export function computeOverallHealthScore(indicators: readonly HealthIndicator[]): number {
  const scoreMap: Record<Exclude<IndicatorLevel, "NO_DATA">, number> = {
    OPTIMAL: 100,
    HEALTHY: 90,
    ADEQUATE: 70,
    WARNING: 45,
    CRITICAL: 15,
  };

  const active = indicators.filter((ind) => ind.level !== "NO_DATA");
  if (active.length === 0) return 0;

  const total = active.reduce((sum, ind) => {
    const level = ind.level as Exclude<IndicatorLevel, "NO_DATA">;
    return sum + scoreMap[level];
  }, 0);

  return Math.round(total / active.length);
}
