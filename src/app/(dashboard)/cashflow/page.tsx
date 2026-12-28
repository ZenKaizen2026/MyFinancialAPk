"use client";

import * as React from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { WalletListCard } from "@/components/dashboard/wallet-list-card";
import { PageHeader } from "@/components/layout/page-header";
import { useFinance } from "@/components/providers/finance-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { formatIDR } from "@/lib/money";

type TrackerMode = "MONTHLY" | "WEEKLY";

const TRACKER_MODES = [
  { value: "MONTHLY", label: "Bulanan" },
  { value: "WEEKLY", label: "Mingguan (M1–M4)" },
] as const;

function formatAxisCompact(value: number): string {
  if (value === 0) return "0";
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(0)} jt`;
  }
  if (Math.abs(value) >= 1_000) {
    return `${Math.round(value / 1_000)} rb`;
  }
  return String(value);
}

function CashFlowTrackerTooltip({
  active,
  payload,
  label,
  mode,
}: {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    payload?: { rangeLabel?: string; week?: number; income?: number; expense?: number };
  }>;
  label?: string;
  mode: TrackerMode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const net = payload.find((p) => p.dataKey === "net")?.value ?? 0;
  const meta = payload[0]?.payload;

  const heading =
    mode === "WEEKLY" && meta?.week && meta?.rangeLabel
      ? `Minggu ${meta.week} (Tgl ${meta.rangeLabel})`
      : `${label} 2026`;

  return (
    <div className="rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3.5 py-2 text-xs shadow-lg tabular-nums space-y-1">
      <p className="font-semibold">{heading}</p>
      {meta?.income !== undefined && (
        <p className="opacity-85">Pemasukan: {formatIDR(meta.income.toFixed(2))}</p>
      )}
      {meta?.expense !== undefined && (
        <p className="opacity-85">Pengeluaran: {formatIDR(meta.expense.toFixed(2))}</p>
      )}
      <p className="font-medium border-t border-white/15 pt-1">
        Arus Kas Bersih: {formatIDR(net.toFixed(2))}
      </p>
    </div>
  );
}

/**
 * Halaman Arus Kas (`/cashflow`):
 * Row 1: 4 KPI Cards sejajar.
 * Row 2: 8 col Cash Flow Tracker (mode Bulanan & Mingguan M1–M4) + 4 col Ringkasan Dompet.
 * Row 3: Panel perbandingan 6 bulan / 4 minggu.
 */
export default function CashFlowPage() {
  const { summary, monthlySeries, weeklySeries, wallets } = useFinance();
  const [mode, setMode] = React.useState<TrackerMode>("MONTHLY");
  const [activeMonth, setActiveMonth] = React.useState<string>("Des");
  const [activeWeek, setActiveWeek] = React.useState<string>("M1");

  const activeMonthPoint =
    monthlySeries.find((m) => m.label === activeMonth) ??
    monthlySeries[monthlySeries.length - 1];
  const activeMonthIndex = monthlySeries.findIndex(
    (m) => m.label === activeMonthPoint?.label
  );
  const prevMonthPoint =
    activeMonthIndex > 0 ? monthlySeries[activeMonthIndex - 1] : undefined;

  const activeWeekPoint =
    weeklySeries.find((w) => w.label === activeWeek) ?? weeklySeries[0];
  const activeWeekIndex = weeklySeries.findIndex(
    (w) => w.label === activeWeekPoint?.label
  );
  const prevWeekPoint =
    activeWeekIndex > 0 ? weeklySeries[activeWeekIndex - 1] : undefined;

  const currentPoint = mode === "WEEKLY" ? activeWeekPoint : activeMonthPoint;
  const previousPoint = mode === "WEEKLY" ? prevWeekPoint : prevMonthPoint;

  const hasPrevComparison = Boolean(
    currentPoint && previousPoint && previousPoint.net !== 0
  );
  const growthPct =
    hasPrevComparison && currentPoint && previousPoint
      ? Math.round(
          ((currentPoint.net - previousPoint.net) / Math.abs(previousPoint.net)) * 100
        )
      : 0;

  const chartSeries = mode === "WEEKLY" ? [...weeklySeries] : [...monthlySeries];
  const activeLabel = mode === "WEEKLY" ? activeWeekPoint?.label : activeMonthPoint?.label;

  return (
    <div className="space-y-4">
      <PageHeader breadcrumb="Analisis Arus Kas" title="Cash Flow Tracker" />

      {/* Row 1: 4 KPI Cards Sejajar */}
      <KpiCards summary={summary} monthlySeries={monthlySeries} layout="row-4" />

      {/* Row 2: 8 col Cash Flow Tracker + 4 col Ringkasan Dompet */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card variant="default" className="xl:col-span-8 flex flex-col justify-between">
          <CardHeader className="flex-wrap gap-3">
            <div>
              <CardTitle>Cash Flow Tracker</CardTitle>
              <CardDescription>
                {mode === "WEEKLY"
                  ? "Progres arus kas mingguan (Tgl 1–7, 8–14, 15–21, 22–akhir bulan)"
                  : "Arus kas bersih bulanan & pertumbuhan akumulasi saldo"}
              </CardDescription>
            </div>
            <Tabs
              value={mode}
              onValueChange={(val) => setMode(val as TrackerMode)}
              options={TRACKER_MODES}
              aria-label="Pilih mode Cash Flow Tracker"
            />
          </CardHeader>

          {/* Selector Pill Bulan atau Minggu */}
          <div className="mb-4 flex items-center gap-1.5 flex-wrap">
            {mode === "WEEKLY"
              ? weeklySeries.map((w) => {
                  const selected = w.label === activeWeekPoint?.label;
                  return (
                    <button
                      key={w.week}
                      type="button"
                      onClick={() => setActiveWeek(w.label)}
                      className={
                        selected
                          ? "rounded-full bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3 py-1 text-xs font-medium cursor-pointer"
                          : "rounded-full bg-[var(--surface-subtle)] text-[var(--muted-foreground)] px-3 py-1 text-xs font-medium hover:bg-[var(--surface-hover)] cursor-pointer"
                      }
                    >
                      {w.label} ({w.rangeLabel})
                    </button>
                  );
                })
              : monthlySeries.map((m) => {
                  const selected = m.label === activeMonthPoint?.label;
                  return (
                    <button
                      key={m.monthKey}
                      type="button"
                      onClick={() => setActiveMonth(m.label)}
                      className={
                        selected
                          ? "rounded-full bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3 py-1 text-xs font-medium cursor-pointer"
                          : "rounded-full bg-[var(--surface-subtle)] text-[var(--muted-foreground)] px-3 py-1 text-xs font-medium hover:bg-[var(--surface-hover)] cursor-pointer"
                      }
                    >
                      {m.label}
                    </button>
                  );
                })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 space-y-2 pb-2">
              <Badge variant={hasPrevComparison && growthPct < 0 ? "expense" : "income"}>
                {mode === "WEEKLY"
                  ? `Minggu ${activeWeekPoint?.week ?? 1} (Tgl ${activeWeekPoint?.rangeLabel ?? "1–7"})`
                  : `Bulan Terpilih: ${activeMonthPoint?.label ?? "Des"}`}
              </Badge>
              <p className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--foreground)]">
                {hasPrevComparison
                  ? growthPct >= 0
                    ? `+${growthPct}%`
                    : `${growthPct}%`
                  : "0%"}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Arus kas bersih tercatat{" "}
                <span className="font-semibold text-[var(--foreground)] tabular-nums">
                  {formatIDR((currentPoint?.net ?? 0).toFixed(2))}
                </span>{" "}
                {hasPrevComparison
                  ? mode === "WEEKLY"
                    ? `dibanding ${previousPoint?.label ?? "minggu sebelumnya"}.`
                    : `dibanding bulan ${previousPoint?.label ?? "sebelumnya"}.`
                  : mode === "WEEKLY"
                    ? "— belum ada data minggu sebelumnya untuk perbandingan rasio."
                    : "— belum ada data bulan sebelumnya untuk perbandingan rasio."}
              </p>
            </div>

            <div className="md:col-span-8 h-[230px] sm:h-[240px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartSeries}
                  margin={{ top: 12, right: 8, left: -12, bottom: 0 }}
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
                    tickFormatter={formatAxisCompact}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  />
                  <Tooltip content={<CashFlowTrackerTooltip mode={mode} />} />

                  <Bar dataKey="net" barSize={mode === "WEEKLY" ? 18 : 10} radius={[8, 8, 8, 8]}>
                    {chartSeries.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={
                          entry.label === activeLabel
                            ? "var(--primary)"
                            : "var(--chart-muted)"
                        }
                      />
                    ))}
                  </Bar>

                  <Line
                    type="monotone"
                    dataKey="net"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    dot={{
                      r: 5,
                      fill: "var(--surface-card)",
                      stroke: "var(--chart-1)",
                      strokeWidth: 2.5,
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        <div className="xl:col-span-4">
          <WalletListCard wallets={wallets} />
        </div>
      </section>

      {/* Row 3: Panel Ringkasan Perbandingan (4 Minggu atau 6 Bulan) */}
      <Card variant="default">
        <CardHeader>
          <div>
            <CardTitle>
              {mode === "WEEKLY"
                ? "Perbandingan Arus Kas 4 Minggu (M1–M4)"
                : "Perbandingan Arus Kas 6 Bulan"}
            </CardTitle>
            <CardDescription>
              {mode === "WEEKLY"
                ? "Rincian pemasukan, pengeluaran, dan surplus bersih per rentang 7 hari"
                : "Rincian pemasukan, pengeluaran, dan surplus bersih per bulan"}
            </CardDescription>
          </div>
        </CardHeader>

        {mode === "WEEKLY" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {weeklySeries.map((item) => {
              const isSelected = item.label === activeWeekPoint?.label;
              return (
                <button
                  key={item.week}
                  type="button"
                  onClick={() => setActiveWeek(item.label)}
                  className={
                    isSelected
                      ? "rounded-[var(--radius-inner)] border border-[var(--primary)] bg-[var(--primary-soft)] p-3.5 text-left transition-colors cursor-pointer"
                      : "rounded-[var(--radius-inner)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  }
                >
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Minggu {item.week} (Tgl {item.rangeLabel})
                  </p>
                  <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">Masuk</p>
                  <p className="text-xs font-semibold tabular-nums text-[var(--income)]">
                    {formatIDR(item.income.toFixed(2))}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">Keluar</p>
                  <p className="text-xs font-semibold tabular-nums text-[var(--expense)]">
                    {formatIDR(item.expense.toFixed(2))}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {monthlySeries.map((item) => {
              const isSelected = item.label === activeMonthPoint?.label;
              return (
                <button
                  key={item.monthKey}
                  type="button"
                  onClick={() => setActiveMonth(item.label)}
                  className={
                    isSelected
                      ? "rounded-[var(--radius-inner)] border border-[var(--primary)] bg-[var(--primary-soft)] p-3.5 text-left transition-colors cursor-pointer"
                      : "rounded-[var(--radius-inner)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  }
                >
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    {item.label} 2026
                  </p>
                  <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">Masuk</p>
                  <p className="text-xs font-semibold tabular-nums text-[var(--income)]">
                    {formatIDR(item.income.toFixed(2))}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">Keluar</p>
                  <p className="text-xs font-semibold tabular-nums text-[var(--expense)]">
                    {formatIDR(item.expense.toFixed(2))}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
