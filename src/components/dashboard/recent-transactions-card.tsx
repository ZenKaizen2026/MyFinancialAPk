"use client";

import Link from "next/link";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIDR } from "@/lib/money";
import {
  formatShortDateID,
  resolveCategoryIcon,
  type Transaction,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface RecentTransactionsCardProps {
  transactions: readonly Transaction[];
  onCreateTransaction: () => void;
}

/**
 * Kartu Transaksi Terbaru (Pola *Upcoming Payments* Screenshot 1 + tautan Lihat Semua).
 */
export function RecentTransactionsCard({
  transactions,
  onCreateTransaction,
}: RecentTransactionsCardProps) {
  return (
    <Card variant="default" className="flex flex-col justify-between h-full">
      <div>
        <CardHeader>
          <div>
            <CardTitle>Transaksi Terbaru</CardTitle>
            <CardDescription>5 aktivitas keuangan terakhir</CardDescription>
          </div>
          <Link
            href="/transactions"
            className="text-xs font-medium text-[var(--primary)] hover:underline"
          >
            Lihat Semua
          </Link>
        </CardHeader>

        {transactions.length === 0 ? (
          <EmptyState
            compact
            title="Belum ada transaksi"
            description="Mulai catat pemasukan atau pengeluaran harianmu sekarang."
            actionLabel="Catat Transaksi"
            onAction={onCreateTransaction}
          />
        ) : (
          <div className="space-y-2.5">
            {transactions.map((tx) => {
              const isIncome = tx.type === "INCOME";
              const isTransfer = tx.type === "TRANSFER";
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] px-3.5 py-2.5 hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-tile)]",
                        isTransfer
                          ? "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                          : isIncome
                            ? "bg-[var(--income-bg)] text-[var(--income)]"
                            : "bg-[var(--surface-card)] text-[var(--foreground-secondary)] border border-[var(--border-subtle)]"
                      )}
                    >
                      <MyFinancialIcon
                        name={
                          isTransfer
                            ? "act-transfer"
                            : resolveCategoryIcon(tx.categoryName)
                        }
                        size={16}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--foreground)] truncate">
                        {tx.note ?? (isTransfer ? "Transfer" : tx.categoryName)}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)] truncate">
                        {isTransfer && tx.toWalletName
                          ? `${tx.walletName} → ${tx.toWalletName}`
                          : tx.walletName}{" "}
                        • {formatShortDateID(tx.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "text-xs sm:text-sm font-semibold tabular-nums shrink-0",
                      isTransfer
                        ? "text-sky-700 dark:text-sky-300"
                        : isIncome
                          ? "text-[var(--income)]"
                          : "text-[var(--expense)]"
                    )}
                  >
                    {isTransfer
                      ? `⇄ ${formatIDR(tx.amount)}`
                      : `${isIncome ? "+" : "-"} ${formatIDR(tx.amount)}`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
