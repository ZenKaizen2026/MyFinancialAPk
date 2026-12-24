"use client";

import * as React from "react";
import Link from "next/link";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { decimalStringToCents, formatIDR } from "@/lib/money";
import {
  resolveCategoryIcon,
  type ExpenseByCategoryItem,
} from "@/lib/types";

interface CategoryDonutChartProps {
  items: readonly ExpenseByCategoryItem[];
  totalExpense: string;
}

const SLICE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function CustomDonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { name: string; totalStr: string; percentage: number } }>;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3 py-1.5 text-xs shadow-lg tabular-nums">
      <p className="font-medium">{item.name}</p>
      <p className="opacity-85">
        {formatIDR(item.totalStr)} ({item.percentage}%)
      </p>
    </div>
  );
}

/**
 * Kartu Distribusi Kategori Pengeluaran (Recharts Donut PieChart + 3 kategori teratas).
 */
export function CategoryDonutChart({
  items,
  totalExpense,
}: CategoryDonutChartProps) {
  const chartData = React.useMemo(
    () =>
      items.map((item, idx) => ({
        name: item.categoryName,
        value: Number(decimalStringToCents(item.total)) / 100,
        totalStr: item.total,
        percentage: item.percentage,
        color: item.color ?? SLICE_COLORS[idx % SLICE_COLORS.length] ?? "var(--chart-1)",
      })),
    [items]
  );

  const topThree = items.slice(0, 3);

  return (
    <Card variant="default" className="flex flex-col justify-between h-full">
      <CardHeader className="mb-2">
        <div>
          <CardTitle>Distribusi Kategori</CardTitle>
          <CardDescription>Proporsi pengeluaran bulan ini</CardDescription>
        </div>
        <Link
          href="/expenses"
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          Detail
        </Link>
      </CardHeader>

      {chartData.length === 0 ? (
        <EmptyState
          compact
          title="Belum ada pengeluaran"
          description="Catat pengeluaran pertamamu untuk melihat distribusi kategori."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={SLICE_COLORS[idx % SLICE_COLORS.length] ?? "var(--chart-1)"}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomDonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] text-[var(--muted-foreground)]">Total</span>
              <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
                {formatIDR(totalExpense)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {topThree.map((cat, idx) => (
              <div
                key={cat.categoryId}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--surface-card)] text-[var(--foreground-secondary)]"
                    style={{
                      color: SLICE_COLORS[idx % SLICE_COLORS.length],
                    }}
                  >
                    <MyFinancialIcon name={resolveCategoryIcon(cat.categoryName)} size={16} />
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-[var(--foreground)] truncate">
                    {cat.categoryName}
                  </span>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-xs sm:text-sm font-semibold text-[var(--foreground)]">
                    {formatIDR(cat.total)}
                  </p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {cat.percentage}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
