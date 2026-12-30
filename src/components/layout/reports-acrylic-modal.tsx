"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  MyFinancialIcon,
  type MyFinancialIconName,
} from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatIDR } from "@/lib/money";
import { formatMonthLabelID } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ReportOption {
  id: string;
  title: string;
  description: string;
  meta: string;
  icon: MyFinancialIconName;
}

/**
 * Modal Reports Akrilik (Adaptasi Screenshot 4 + `glass.jpg`).
 * 4 opsi kartu bertumpuk yang bisa dipilih, tombol Batal + Download.
 */
export function ReportsAcrylicModal() {
  const { isReportsModalOpen, closeReportsModal, selectedMonth, summary, wallets } =
    useFinance();
  const [selectedId, setSelectedId] = React.useState<string>("financial-summary");
  const [isDownloading, setIsDownloading] = React.useState(false);

  const reportOptions: ReportOption[] = [
    {
      id: "financial-summary",
      title: "Ringkasan Keuangan Bulanan",
      description: "Total saldo, pemasukan, pengeluaran, dan rasio arus kas bersih.",
      meta: `Saldo ${formatIDR(summary.totalBalance)}`,
      icon: "nav-dashboard",
    },
    {
      id: "cashflow-statement",
      title: "Laporan Arus Kas (Cash Flow)",
      description: "Perbandingan arus masuk & keluar harian sepanjang periode terpilih.",
      meta: `Bersih ${formatIDR(summary.netCashFlow)}`,
      icon: "nav-cashflow",
    },
    {
      id: "expense-breakdown",
      title: "Pengeluaran per Kategori",
      description: "Distribusi pengeluaran berdasarkan kategori untuk evaluasi anggaran.",
      meta: `${summary.expenseByCategory.length} kategori aktif`,
      icon: "nav-expenses",
    },
    {
      id: "wallet-balances",
      title: "Posisi Saldo Multi-Dompet",
      description: "Rincian saldo terkini seluruh rekening bank, e-wallet, dan tunai.",
      meta: `${wallets.length} dompet tercatat`,
      icon: "nav-wallets",
    },
  ];

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const [yearStr, monthStr] = selectedMonth.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr);
      const params = new URLSearchParams();

      if (year && month) {
        const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
        params.set("from", `${yearStr}-${monthStr}-01`);
        params.set("to", `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`);
      }

      if (selectedId === "expense-breakdown") {
        params.set("type", "EXPENSE");
      }

      const res = await fetch(`/api/v1/transactions/export?${params.toString()}`, {
        credentials: "include",
      });

      if (!res.ok) {
        toast.error("Gagal mengunduh laporan CSV", {
          description: "Coba lagi beberapa saat atau pastikan sesi login aktif.",
        });
        return;
      }

      const blob = await res.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `myfinancial-${selectedId}-${selectedMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);

      const chosen = reportOptions.find((r) => r.id === selectedId);
      closeReportsModal();
      toast.success(`CSV "${chosen?.title ?? "Laporan"}" diunduh!`, {
        description: `Periode ${formatMonthLabelID(selectedMonth)} — Kompatibel langsung dengan Google Sheets.`,
      });
    } catch {
      toast.error("Gagal terhubung ke server saat mengunduh laporan.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Dialog
      open={isReportsModalOpen}
      onOpenChange={(open) => {
        if (!open) closeReportsModal();
      }}
      title="Laporan Keuangan"
      description={`Pilih jenis laporan untuk periode ${formatMonthLabelID(selectedMonth)}.`}
      footer={
        <>
          <Button variant="ghost" onClick={closeReportsModal}>
            Batal
          </Button>
          <Button
            variant="primary"
            isLoading={isDownloading}
            loadingText="Menyiapkan..."
            onClick={handleDownload}
          >
            <MyFinancialIcon name="act-download" size={16} />
            <span>Download Laporan</span>
          </Button>
        </>
      }
    >
      <div className="space-y-3" role="radiogroup" aria-label="Pilihan jenis laporan">
        {reportOptions.map((option) => {
          const isSelected = option.id === selectedId;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedId(option.id)}
              className={cn(
                "w-full rounded-[var(--radius-inner)] border p-4 text-left flex items-center gap-3.5 transition-all cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-card)]/70 hover:bg-[var(--surface-card)]/90"
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-tile)]",
                  isSelected
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "bg-[var(--surface-subtle)] text-[var(--foreground-secondary)]"
                )}
              >
                <MyFinancialIcon name={option.icon} size={20} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="text-sm font-medium text-[var(--foreground)] truncate">
                    {option.title}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums text-[var(--muted-foreground)] shrink-0">
                    {option.meta}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs text-[var(--muted-foreground)] line-clamp-1">
                  {option.description}
                </span>
              </span>

              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isSelected
                    ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "border-[var(--border-input)] bg-transparent"
                )}
              >
                {isSelected && <Check className="size-3.5" strokeWidth={2.25} />}
              </span>
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}
