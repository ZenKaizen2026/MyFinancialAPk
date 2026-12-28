"use client";

import { CashFlowComposedChart } from "@/components/dashboard/cashflow-composed-chart";
import { CategoryDonutChart } from "@/components/dashboard/category-donut-chart";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { NetWorthCards } from "@/components/dashboard/net-worth-cards";
import { RecentTransactionsCard } from "@/components/dashboard/recent-transactions-card";
import { WalletListCard } from "@/components/dashboard/wallet-list-card";
import { PageHeader } from "@/components/layout/page-header";
import { useFinance } from "@/components/providers/finance-provider";
import { decimalStringToCents } from "@/lib/money";

/**
 * Halaman Dashboard Utama (`/dashboard` — Adaptasi Screenshot 1).
 * Row 1: 6 col Cash Flow ComposedChart + 6 col 2x2 KPI Cards.
 * Row 2: 3 kolom seimbang (Ringkasan Dompet, Distribusi Kategori, Transaksi Terbaru).
 */
export default function DashboardPage() {
  const {
    summary,
    financialSummary,
    monthlySeries,
    weeklySeries,
    wallets,
    openCreateTransactionModal,
  } = useFinance();

  const isHealthy = decimalStringToCents(summary.netCashFlow) >= 0n;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Ringkasan Keuangan"
        title={isHealthy ? "Keuangan Terlihat Sehat" : "Perlu Pantau Pengeluaran"}
      />

      {/* Row 1: 12 Kolom Bento (6 + 6) */}
      <section
        aria-label="Ringkasan Arus Kas dan Indikator Utama"
        className="grid grid-cols-1 xl:grid-cols-12 gap-4"
      >
        <div className="xl:col-span-6">
          <CashFlowComposedChart
            data={monthlySeries}
            weeklyData={weeklySeries}
          />
        </div>
        <div className="xl:col-span-6">
          <KpiCards
            summary={summary}
            monthlySeries={monthlySeries}
            layout="grid-2x2"
          />
        </div>
      </section>

      {/* Row 1.5: Ringkasan Kekayaan Bersih & Klasifikasi Aset */}
      <NetWorthCards financialSummary={financialSummary} />

      {/* Row 2: 3 Kolom Seimbang */}
      <section
        aria-label="Dompet, Distribusi Kategori, dan Transaksi Terbaru"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        <WalletListCard wallets={wallets} />
        <CategoryDonutChart
          items={summary.expenseByCategory}
          totalExpense={summary.totalExpense}
        />
        <RecentTransactionsCard
          transactions={summary.recentTransactions}
          onCreateTransaction={() => openCreateTransactionModal("EXPENSE")}
        />
      </section>
    </div>
  );
}
