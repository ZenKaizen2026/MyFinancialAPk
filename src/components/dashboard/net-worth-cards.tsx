"use client";

import { Landmark, PiggyBank, Scale, ShieldAlert } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { decimalStringToCents, formatBalanceDisplay } from "@/lib/money";
import type { FinancialSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NetWorthCardsProps {
  financialSummary: FinancialSummary;
}

/**
 * 4 Kartu Ringkasan Kekayaan Bersih (Fase 3 Manajemen Aset & Tabungan):
 * Kekayaan Bersih (Net Worth), Aset Lancar (Likuid), Aset Investasi, dan Liabilitas.
 */
export function NetWorthCards({ financialSummary }: NetWorthCardsProps) {
  const { isBalanceHidden } = useFinance();
  const netWorthCents = decimalStringToCents(financialSummary.netWorth);
  const liabilitiesCents = decimalStringToCents(financialSummary.totalLiabilities);

  return (
    <section
      aria-label="Ringkasan Kekayaan Bersih dan Klasifikasi Aset"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {/* 1. Kekayaan Bersih (Net Worth) */}
      <Card variant="default" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--muted-foreground)]">
            Kekayaan Bersih (Net Worth)
          </span>
          <span className="flex size-8 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--primary-soft)] text-[var(--primary)]">
            <Scale className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
        <div>
          <p
            className={cn(
              "text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums",
              netWorthCents >= 0n ? "text-[var(--foreground)]" : "text-[var(--expense)]"
            )}
          >
            {formatBalanceDisplay(financialSummary.netWorth, isBalanceHidden, false)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
            Total Aset − Total Liabilitas
          </p>
        </div>
      </Card>

      {/* 2. Aset Lancar (Likuid) */}
      <Card variant="default" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--muted-foreground)]">
            Aset Lancar (Likuid)
          </span>
          <span className="flex size-8 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--income-bg)] text-[var(--income)]">
            <PiggyBank className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums text-[var(--foreground)]">
              {formatBalanceDisplay(financialSummary.liquidAssets, isBalanceHidden, false)}
            </p>
            <Badge variant="income">{financialSummary.liquidityRatio}%</Badge>
          </div>
          <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
            Kas, bank harian, tabungan & e-wallet
          </p>
        </div>
      </Card>

      {/* 3. Aset Investasi */}
      <Card variant="default" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--muted-foreground)]">
            Aset Investasi
          </span>
          <span className="flex size-8 items-center justify-center rounded-[var(--radius-tile)] bg-sky-500/12 text-sky-700 dark:text-sky-300">
            <Landmark className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
        <div>
          <p className="text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums text-[var(--foreground)]">
            {formatBalanceDisplay(financialSummary.investmentAssets, isBalanceHidden, false)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
            Reksa dana, SBN, emas & aset tetap
          </p>
        </div>
      </Card>

      {/* 4. Liabilitas */}
      <Card variant="default" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--muted-foreground)]">
            Total Liabilitas
          </span>
          <span className="flex size-8 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--expense-bg)] text-[var(--expense)]">
            <ShieldAlert className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
        <div>
          <p
            className={cn(
              "text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums",
              liabilitiesCents > 0n
                ? "text-[var(--expense)]"
                : "text-[var(--foreground)]"
            )}
          >
            {formatBalanceDisplay(financialSummary.totalLiabilities, isBalanceHidden, false)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
            Kartu kredit, cicilan & utang aktif
          </p>
        </div>
      </Card>
    </section>
  );
}
