"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  Area,
  AreaChart,
  Line,
  LineChart,
  ResponsiveContainer,
} from "recharts";
import { useFinance } from "@/components/providers/finance-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  decimalStringToCents,
  formatBalanceDisplay,
  formatIDR,
} from "@/lib/money";
import type { DashboardSummary, MonthlyCashFlowItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface KpiCardsProps {
  summary: DashboardSummary;
  monthlySeries: readonly MonthlyCashFlowItem[];
  layout?: "grid-2x2" | "row-4";
}

function formatCompactIDR(decimalString: string): string {
  return formatIDR(decimalString, false);
}

/**
 * 1 Hero Teal KPI Card (Total Saldo) + 3 KPI Sparkline Cards (Pemasukan, Arus Kas Bersih, Pengeluaran).
 * Mendukung mode `grid-2x2` (Dashboard SS 1) dan `row-4` (Cash Flow SS 2 / Expenses SS 3).
 */
export function KpiCards({
  summary,
  monthlySeries,
  layout = "grid-2x2",
}: KpiCardsProps) {
  const { isBalanceHidden, toggleBalanceVisibility } = useFinance();
  const incomeCents = Number(decimalStringToCents(summary.totalIncome));
  const netCents = Number(decimalStringToCents(summary.netCashFlow));
  const savingsRate =
    incomeCents > 0 ? Math.round((netCents / incomeCents) * 100) : 0;

  const sparkBalance = monthlySeries.map((m) => ({ name: m.label, v: m.balance }));
  const sparkIncome = monthlySeries.map((m) => ({ name: m.label, v: m.income }));
  const sparkNet = monthlySeries.map((m) => ({ name: m.label, v: m.net }));
  const sparkExpense = monthlySeries.map((m) => ({ name: m.label, v: m.expense }));

  const gridClass =
    layout === "row-4"
      ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      : "grid grid-cols-1 sm:grid-cols-2 gap-4";

  return (
    <div className={gridClass}>
      {/* 1. Hero Teal Card — Total Saldo */}
      <Card variant="hero" className="flex flex-col justify-between min-h-[172px]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-medium text-white/80">Total Saldo</p>
              <button
                type="button"
                onClick={toggleBalanceVisibility}
                aria-label={isBalanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
                aria-pressed={isBalanceHidden}
                title={isBalanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
                className="inline-flex size-7 items-center justify-center rounded-full bg-white/15 text-white/90 hover:bg-white/25 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {isBalanceHidden ? (
                  <EyeOff className="size-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] tabular-nums text-white">
              {formatBalanceDisplay(summary.totalBalance, isBalanceHidden, false)}
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-white backdrop-blur-sm">
            +8.8%
          </span>
        </div>

        <div className="mt-4 h-12 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparkBalance}>
              <Line
                type="monotone"
                dataKey="v"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth={2.25}
                dot={{ r: 0 }}
                activeDot={{ r: 4, fill: "#FFFFFF" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 2. Pemasukan Bulan Ini */}
      <Card variant="default" className="flex flex-col justify-between min-h-[172px]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Pemasukan Bulan Ini
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums text-[var(--foreground)]">
              {formatCompactIDR(summary.totalIncome)}
            </p>
          </div>
          <Badge variant="income">+9.4%</Badge>
        </div>

        <div className="mt-4 h-12 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkIncome}>
              <defs>
                <linearGradient id="kpiIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="url(#kpiIncomeGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 3. Arus Kas Bersih */}
      <Card variant="default" className="flex flex-col justify-between min-h-[172px]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Arus Kas Bersih
            </p>
            <p
              className={cn(
                "mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums",
                netCents >= 0 ? "text-[var(--foreground)]" : "text-[var(--expense)]"
              )}
            >
              {formatCompactIDR(summary.netCashFlow)}
            </p>
          </div>
          <Badge variant={savingsRate >= 0 ? "income" : "expense"}>
            {savingsRate >= 0 ? `Hemat ${savingsRate}%` : `Defisit ${Math.abs(savingsRate)}%`}
          </Badge>
        </div>

        <div className="mt-4 h-12 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparkNet}>
              <Line
                type="linear"
                dataKey="v"
                stroke="var(--chart-2)"
                strokeWidth={2}
                dot={{ r: 2.5, fill: "var(--chart-2)", strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 4. Pengeluaran Bulan Ini */}
      <Card variant="default" className="flex flex-col justify-between min-h-[172px]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Pengeluaran Bulan Ini
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums text-[var(--foreground)]">
              {formatCompactIDR(summary.totalExpense)}
            </p>
          </div>
          <Badge variant="expense">-9.0% MoM</Badge>
        </div>

        <div className="mt-4 h-12 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkExpense}>
              <defs>
                <linearGradient id="kpiExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--expense-accent)" stopOpacity={0.26} />
                  <stop offset="100%" stopColor="var(--expense-accent)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke="var(--expense-accent)"
                strokeWidth={2}
                fill="url(#kpiExpenseGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
