"use client";

import * as React from "react";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { Button } from "@/components/ui/button";
import { generateAvailableMonths } from "@/lib/types";

interface PageHeaderProps {
  breadcrumb: string;
  title: string;
  showMonthPicker?: boolean;
  action?: React.ReactNode;
}

/**
 * Header halaman standar di dalam App Shell (Breadcrumb mikro + H1 Outfit + Pemilih Bulan + CTA Catat Transaksi).
 */
export function PageHeader({
  breadcrumb,
  title,
  showMonthPicker = true,
  action,
}: PageHeaderProps) {
  const { selectedMonth, setSelectedMonth, openCreateTransactionModal } = useFinance();

  const monthOptions = React.useMemo(
    () => generateAvailableMonths(12, new Date(), selectedMonth),
    [selectedMonth],
  );

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--muted-foreground)] mb-1">
          {breadcrumb}
        </p>
        <h1 className="text-[26px] sm:text-[36px] font-medium tracking-[-0.02em] leading-[1.15] text-[var(--foreground)] break-words">
          {title}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
        {showMonthPicker && (
          <label className="relative inline-flex items-center h-10 rounded-[var(--radius-pill)] bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md pl-3.5 pr-8 text-xs sm:text-sm font-medium text-[var(--foreground)] cursor-pointer hover:bg-[var(--surface-card)] transition-colors">
            <MyFinancialIcon
              name="act-calendar"
              size={16}
              className="mr-2 text-[var(--primary)]"
            />
            <select
              aria-label="Pilih periode bulan"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none bg-transparent pr-1 focus:outline-none cursor-pointer text-[var(--foreground)]"
            >
              {monthOptions.map((m) => (
                <option
                  key={m.value}
                  value={m.value}
                  className="bg-[var(--surface-card)] text-[var(--foreground)]"
                >
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {action ?? (
          <Button
            variant="primary"
            onClick={() => openCreateTransactionModal("EXPENSE")}
          >
            <MyFinancialIcon name="act-add-plus" size={16} />
            <span>Catat Transaksi</span>
          </Button>
        )}
      </div>
    </div>
  );
}
