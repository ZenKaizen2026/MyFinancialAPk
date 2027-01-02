"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { PageHeader } from "@/components/layout/page-header";
import { useFinance } from "@/components/providers/finance-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { decimalStringToCents, formatIDR } from "@/lib/money";
import { resolveCategoryIcon } from "@/lib/types";

function formatAxisJuta(value: number): string {
  if (value === 0) return "0";
  if (value < 1_000_000) return `${Math.round(value / 1_000)} rb`;
  return `${(value / 1_000_000).toFixed(1)} jt`;
}

function ExpenseBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { name: string; totalStr: string; percentage: number } }>;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3 py-2 text-xs shadow-lg tabular-nums">
      <p className="font-semibold">{item.name}</p>
      <p className="mt-0.5">
        {formatIDR(item.totalStr)} ({item.percentage}%)
      </p>
    </div>
  );
}

/**
 * Halaman Pengeluaran & Kategori (`/expenses` — Adaptasi Screenshot 3).
 * Row 1: 4 KPI Cards (Hero Teal Total Pengeluaran + Sisa Arus Kas + Kategori Terbesar + Jumlah Transaksi).
 * Row 2: 8 col Bar Chart Arsiran Diagonal Teal + 4 col Daftar Kategori Teratas.
 * Row 3: 4 col Porsi per Kategori (progress bar arsiran) + 8 col Tren Pengeluaran (line chart).
 */
export default function ExpensesPage() {
  const {
    selectedMonth,
    summary,
    monthlySeries,
    transactions,
    openCreateTransactionModal,
  } = useFinance();

  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string>(
    summary.expenseByCategory[0]?.categoryId ?? ""
  );

  const expenseCount = React.useMemo(
    () =>
      transactions.filter(
        (t) => t.type === "EXPENSE" && t.date.slice(0, 7) === selectedMonth
      ).length,
    [transactions, selectedMonth]
  );

  const expenseMomLabel = React.useMemo(() => {
    const currentItem = monthlySeries[monthlySeries.length - 1];
    const previousItem = monthlySeries[monthlySeries.length - 2];
    const curr = currentItem?.expense ?? 0;
    const prev = previousItem?.expense ?? 0;

    if (prev <= 0) {
      return curr > 0 ? "Bulan pertama" : "0% MoM";
    }
    const pct = ((curr - prev) / prev) * 100;
    const sign = pct > 0 ? "+" : "";
    return `${sign}${pct.toFixed(1)}% MoM`;
  }, [monthlySeries]);

  const netCashFlowCents = decimalStringToCents(summary.netCashFlow);
  const topCategory = summary.expenseByCategory[0];

  const barData = React.useMemo(
    () =>
      summary.expenseByCategory.map((item) => ({
        id: item.categoryId,
        name: item.categoryName,
        shortName: item.categoryName.split(" ")[0] ?? item.categoryName,
        value: Number(decimalStringToCents(item.total)) / 100,
        totalStr: item.total,
        percentage: item.percentage,
      })),
    [summary.expenseByCategory]
  );

  const activeCategoryId = React.useMemo(() => {
    if (barData.some((item) => item.id === selectedCategoryId)) {
      return selectedCategoryId;
    }
    return barData[0]?.id ?? "";
  }, [barData, selectedCategoryId]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Pengeluaran & Tabungan"
        title="Analisis Pengeluaran"
      />

      {/* Row 1: 4 KPI Cards Sejajar */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card variant="hero" className="flex flex-col justify-between min-h-[144px]">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-white/80">Total Pengeluaran</p>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
              {expenseMomLabel}
            </span>
          </div>
          <p className="mt-3 text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] tabular-nums text-white">
            {formatIDR(summary.totalExpense)}
          </p>
        </Card>

        <Card variant="default" className="flex flex-col justify-between min-h-[144px]">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Sisa Arus Kas (Tabungan)
            </p>
            <Badge variant={netCashFlowCents >= 0n ? "income" : "expense"}>
              {netCashFlowCents >= 0n ? "Surplus" : "Defisit"}
            </Badge>
          </div>
          <p className="mt-3 text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums text-[var(--foreground)]">
            {formatIDR(summary.netCashFlow)}
          </p>
        </Card>

        <Card variant="default" className="flex flex-col justify-between min-h-[144px]">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Kategori Terbesar
            </p>
            <Badge variant="warning">{topCategory?.percentage ?? 0}%</Badge>
          </div>
          <div className="mt-3">
            <p className="text-base sm:text-lg font-semibold text-[var(--foreground)] truncate">
              {topCategory?.categoryName ?? "Belum ada"}
            </p>
            <p className="text-xs text-[var(--muted-foreground)] tabular-nums">
              {topCategory ? formatIDR(topCategory.total) : "Rp 0"}
            </p>
          </div>
        </Card>

        <Card variant="default" className="flex flex-col justify-between min-h-[144px]">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Frekuensi Pengeluaran
            </p>
            <Badge variant="neutral">Bulan ini</Badge>
          </div>
          <p className="mt-3 text-2xl font-semibold tabular-nums text-[var(--foreground)]">
            {expenseCount}{" "}
            <span className="text-sm font-normal text-[var(--muted-foreground)]">
              transaksi
            </span>
          </p>
        </Card>
      </section>

      {/* Row 2: 8 col Bar Chart Arsiran Diagonal + 4 col Daftar Kategori Teratas */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card variant="default" className="xl:col-span-8">
          <CardHeader>
            <div>
              <CardTitle>Pengeluaran per Kategori</CardTitle>
              <CardDescription>
                Klik batang kategori untuk menyorot nominal pengeluaran
              </CardDescription>
            </div>
          </CardHeader>

          {barData.length === 0 ? (
            <EmptyState
              compact
              title="Belum ada pengeluaran"
              description="Catat pengeluaran pertamamu agar grafik kategori terisi."
              actionLabel="Catat Pengeluaran"
              onAction={() => openCreateTransactionModal("EXPENSE")}
            />
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 10, right: 8, left: -8, bottom: 0 }}
                >
                  <defs>
                    <pattern
                      id="tealDiagonalHatch"
                      width="8"
                      height="8"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width="8" height="8" fill="var(--primary-soft)" />
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="8"
                        stroke="var(--chart-1)"
                        strokeWidth="2.5"
                        strokeOpacity="0.45"
                      />
                    </pattern>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border-subtle)"
                  />
                  <XAxis
                    dataKey="shortName"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatAxisJuta}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  />
                  <Tooltip content={<ExpenseBarTooltip />} />
                  <Bar
                    dataKey="value"
                    radius={[12, 12, 6, 6]}
                    maxBarSize={56}
                    onClick={(entry) => {
                      if (entry?.id) setSelectedCategoryId(String(entry.id));
                    }}
                    className="cursor-pointer"
                  >
                    {barData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={
                          entry.id === activeCategoryId
                            ? "var(--primary)"
                            : "url(#tealDiagonalHatch)"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card variant="default" className="xl:col-span-4">
          <CardHeader>
            <div>
              <CardTitle>Kategori Teratas</CardTitle>
              <CardDescription>Urutan pengeluaran terbesar</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-2.5">
            {summary.expenseByCategory.map((item) => {
              const isSelected = item.categoryId === activeCategoryId;
              return (
                <button
                  key={item.categoryId}
                  type="button"
                  onClick={() => setSelectedCategoryId(item.categoryId)}
                  className={
                    isSelected
                      ? "w-full flex items-center justify-between gap-3 rounded-[var(--radius-inner)] border border-[var(--primary)] bg-[var(--primary-soft)] px-3.5 py-3 text-left cursor-pointer"
                      : "w-full flex items-center justify-between gap-3 rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] px-3.5 py-3 text-left hover:bg-[var(--surface-hover)] cursor-pointer"
                  }
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--surface-card)] text-[var(--primary)]">
                      <MyFinancialIcon
                        name={resolveCategoryIcon(item.categoryName)}
                        size={16}
                      />
                    </span>
                    <span className="text-sm font-medium text-[var(--foreground)] truncate">
                      {item.categoryName}
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-semibold tabular-nums text-[var(--foreground)] shrink-0">
                    {formatIDR(item.total)}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      </section>

      {/* Row 3: 4 col Porsi per Kategori + 8 col Tren Pengeluaran */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card variant="default" className="xl:col-span-4">
          <CardHeader>
            <div>
              <CardTitle>Porsi per Kategori</CardTitle>
              <CardDescription>Persentase dari total pengeluaran</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-4">
            {summary.expenseByCategory.map((item) => (
              <div key={item.categoryId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--foreground)] truncate">
                    {item.categoryName}
                  </span>
                  <span className="font-semibold tabular-nums text-[var(--muted-foreground)]">
                    {item.percentage}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, item.percentage)}%`,
                      backgroundImage:
                        "repeating-linear-gradient(45deg, var(--primary) 0px, var(--primary) 6px, var(--primary-accent) 6px, var(--primary-accent) 12px)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="default" className="xl:col-span-8">
          <CardHeader>
            <div>
              <CardTitle>Tren Pengeluaran 6 Bulan</CardTitle>
              <CardDescription>
                Pantau konsistensi pengeluaran agar tetap di bawah pemasukan
              </CardDescription>
            </div>
            <Badge variant="income">Terkendali</Badge>
          </CardHeader>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={[...monthlySeries]}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border-subtle)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatAxisJuta}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  formatter={(val: number) => [formatIDR(val.toFixed(2)), "Pengeluaran"]}
                  contentStyle={{
                    backgroundColor: "var(--tooltip-bg)",
                    color: "var(--tooltip-fg)",
                    borderRadius: "12px",
                    border: "none",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  stroke="var(--expense-accent)"
                  strokeWidth={2.5}
                  dot={{
                    r: 4,
                    fill: "var(--surface-card)",
                    stroke: "var(--expense-accent)",
                    strokeWidth: 2,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>
    </div>
  );
}
