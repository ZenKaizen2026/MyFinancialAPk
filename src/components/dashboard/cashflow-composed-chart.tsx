"use client";

import * as React from "react";
import Link from "next/link";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIDR } from "@/lib/money";
import type { MonthlyCashFlowItem } from "@/lib/types";

interface CashFlowComposedChartProps {
  data: readonly MonthlyCashFlowItem[];
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  dataKey?: string;
}

function CustomCashFlowTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const income = payload.find((p) => p.dataKey === "income")?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === "expense")?.value ?? 0;
  const net = payload.find((p) => p.dataKey === "net")?.value ?? 0;

  return (
    <div className="rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3.5 py-2.5 text-xs shadow-lg space-y-1">
      <p className="font-semibold opacity-80">{label} 2026</p>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="opacity-75">Pemasukan</span>
        <span className="font-semibold">{formatIDR(income.toFixed(2))}</span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="opacity-75">Pengeluaran</span>
        <span className="font-semibold">{formatIDR(expense.toFixed(2))}</span>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-1 tabular-nums">
        <span className="opacity-75">Arus Kas Bersih</span>
        <span className="font-semibold">{formatIDR(net.toFixed(2))}</span>
      </div>
    </div>
  );
}

function formatAxisJuta(value: number): string {
  if (value === 0) return "0";
  return `${(value / 1_000_000).toFixed(0)} jt`;
}

const HEALTH_PILLS = [
  { label: "Likuiditas", colorVar: "var(--chart-1)", bandVar: "var(--chart-band-liquidity)" },
  { label: "Pemasukan", colorVar: "var(--chart-2)", bandVar: "var(--chart-band-revenue)" },
  { label: "Pengeluaran", colorVar: "var(--chart-3)", bandVar: "var(--chart-band-expense)" },
  { label: "Cadangan", colorVar: "var(--chart-4)", bandVar: "var(--chart-band-risk)" },
] as const;

/**
 * Grafik Cash Flow Dashboard (Recharts `ComposedChart`):
 * Memadukan pita vertikal gaya `Today's Financial Health` + Bar warna lembut + Area gradient lembut + Garis tren dengan node dot.
 */
export function CashFlowComposedChart({ data }: CashFlowComposedChartProps) {
  const chartData = React.useMemo(() => [...data], [data]);

  return (
    <Card variant="default" className="flex flex-col justify-between h-full">
      <div>
        <CardHeader className="mb-3 flex-wrap gap-2">
          <div className="min-w-0">
            <CardTitle>Cash Flow & Kesehatan Finansial</CardTitle>
            <CardDescription className="mt-0.5">
              Perbandingan pemasukan, pengeluaran, dan tren arus kas bersih 6 bulan terakhir.
            </CardDescription>
          </div>
          <Link
            href="/cashflow"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--primary)] transition-colors"
          >
            <MyFinancialIcon name="act-calendar" size={16} />
            <span>Detail</span>
          </Link>
        </CardHeader>

        {/* Pill legenda warna pita Today's Financial Health */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {HEALTH_PILLS.map((pill) => (
            <span
              key={pill.label}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)]"
              style={{ backgroundColor: pill.bandVar }}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: pill.colorVar }}
                aria-hidden="true"
              />
              {pill.label}
            </span>
          ))}
        </div>
      </div>

      <div className="h-[240px] sm:h-[265px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="cashflowAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {/* Pita warna pastel lembut gaya Today's Financial Health */}
            <ReferenceArea x1="Jul" x2="Agu" fill="var(--chart-band-liquidity)" fillOpacity={0.45} />
            <ReferenceArea x1="Sep" x2="Okt" fill="var(--chart-band-revenue)" fillOpacity={0.35} />
            <ReferenceArea x1="Nov" x2="Des" fill="var(--chart-band-liquidity)" fillOpacity={0.45} />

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
            <Tooltip content={<CustomCashFlowTooltip />} />

            {/* Area gradient lembut untuk Pemasukan */}
            <Area
              type="monotone"
              dataKey="income"
              name="Pemasukan"
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="url(#cashflowAreaGrad)"
            />

            {/* Bar warna lembut untuk Pengeluaran */}
            <Bar
              dataKey="expense"
              name="Pengeluaran"
              barSize={22}
              radius={[8, 8, 4, 4]}
              fill="var(--chart-3)"
              fillOpacity={0.72}
            />

            {/* Garis tren terhubung dengan titik node untuk Arus Kas Bersih */}
            <Line
              type="monotone"
              dataKey="net"
              name="Arus Kas Bersih"
              stroke="var(--chart-2)"
              strokeWidth={2.5}
              dot={{
                r: 4,
                fill: "var(--surface-card)",
                stroke: "var(--chart-2)",
                strokeWidth: 2,
              }}
              activeDot={{
                r: 6,
                fill: "var(--chart-2)",
                stroke: "var(--surface-card)",
                strokeWidth: 2,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
