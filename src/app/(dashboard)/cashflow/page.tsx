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
import { formatIDR } from "@/lib/money";

function formatAxisJuta(value: number): string {
  if (value === 0) return "0";
  return `${(value / 1_000_000).toFixed(0)} jt`;
}

function CashFlowTrackerTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const net = payload.find((p) => p.dataKey === "net")?.value ?? 0;
  const balance = payload.find((p) => p.dataKey === "balance")?.value ?? 0;

  return (
    <div className="rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] px-3.5 py-2 text-xs shadow-lg tabular-nums space-y-1">
      <p className="font-semibold">{label} 2026</p>
      <p>Arus Kas Bersih: {formatIDR(net.toFixed(2))}</p>
      <p className="opacity-80">Akumulasi Saldo: {formatIDR(balance.toFixed(2))}</p>
    </div>
  );
}

/**
 * Halaman Arus Kas (`/cashflow` — Adaptasi Screenshot 2).
 * Row 1: 4 KPI Cards sejajar.
 * Row 2: 8 col Cash Flow Tracker (stem/lollipop + pill bulan aktif) + 4 col Ringkasan Dompet (`wash`).
 * Row 3: Panel perbandingan arus kas bulanan.
 */
export default function CashFlowPage() {
  const { summary, monthlySeries, wallets } = useFinance();
  const [activeMonth, setActiveMonth] = React.useState<string>("Des");

  const activePoint =
    monthlySeries.find((m) => m.label === activeMonth) ??
    monthlySeries[monthlySeries.length - 1];

  const activeIndex = monthlySeries.findIndex((m) => m.label === activeMonth);
  const prevPoint =
    activeIndex > 0 ? monthlySeries[activeIndex - 1] : undefined;
  const hasPrevComparison = Boolean(activePoint && prevPoint && prevPoint.net !== 0);
  const growthPct =
    hasPrevComparison && activePoint && prevPoint
      ? Math.round(
          ((activePoint.net - prevPoint.net) / Math.abs(prevPoint.net)) * 100
        )
      : 0;

  return (
    <div className="space-y-4">
      <PageHeader breadcrumb="Analisis Arus Kas" title="Cash Flow Tracker" />

      {/* Row 1: 4 KPI Cards Sejajar */}
      <KpiCards summary={summary} monthlySeries={monthlySeries} layout="row-4" />

      {/* Row 2: 8 col Cash Flow Tracker + 4 col Ringkasan Dompet */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card variant="default" className="xl:col-span-8 flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle>Cash Flow Tracker</CardTitle>
              <CardDescription>
                Arus kas bersih bulanan & pertumbuhan akumulasi saldo
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {monthlySeries.map((m) => {
                const selected = m.label === activeMonth;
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
          </CardHeader>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 space-y-2 pb-2">
              <Badge variant={hasPrevComparison && growthPct < 0 ? "expense" : "income"}>
                Bulan Terpilih: {activePoint?.label ?? "Des"}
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
                  {formatIDR((activePoint?.net ?? 0).toFixed(2))}
                </span>{" "}
                {hasPrevComparison
                  ? `dibanding bulan ${prevPoint?.label ?? "sebelumnya"}.`
                  : "— belum ada data bulan sebelumnya untuk perbandingan rasio."}
              </p>
            </div>

            <div className="md:col-span-8 h-[230px] sm:h-[240px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={[...monthlySeries]}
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
                    tickFormatter={formatAxisJuta}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  />
                  <Tooltip content={<CashFlowTrackerTooltip />} />

                  {/* Stem / Lollipop bar tipis */}
                  <Bar dataKey="net" barSize={10} radius={[8, 8, 8, 8]}>
                    {monthlySeries.map((entry) => (
                      <Cell
                        key={entry.monthKey}
                        fill={
                          entry.label === activeMonth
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

      {/* Row 3: Panel Ringkasan Perbandingan Bulanan */}
      <Card variant="default">
        <CardHeader>
          <div>
            <CardTitle>Perbandingan Arus Kas 6 Bulan</CardTitle>
            <CardDescription>
              Rincian pemasukan, pengeluaran, dan surplus bersih per bulan
            </CardDescription>
          </div>
        </CardHeader>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {monthlySeries.map((item) => {
            const isSelected = item.label === activeMonth;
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
      </Card>
    </div>
  );
}
