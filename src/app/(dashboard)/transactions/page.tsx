"use client";

import * as React from "react";
import { toast } from "sonner";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { PageHeader } from "@/components/layout/page-header";
import { useFinance } from "@/components/providers/finance-provider";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { formatIDR } from "@/lib/money";
import {
  formatShortDateID,
  resolveCategoryIcon,
  resolveWalletIcon,
  type Transaction,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type TypeFilter = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER";

const TYPE_TABS = [
  { value: "ALL", label: "Semua" },
  { value: "INCOME", label: "Pemasukan" },
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "TRANSFER", label: "Transfer" },
] as const;

const PAGE_SIZE = 8;

/**
 * Halaman Transaksi (`/transactions`):
 * Filter Bar lengkap + Tabel Desktop (`>= 768px`) + Stacked Card List Mobile (`< 768px`) + Paginasi + EmptyState.
 */
export default function TransactionsPage() {
  const {
    transactions,
    wallets,
    categories,
    openCreateTransactionModal,
    openEditTransactionModal,
    deleteTransaction,
  } = useFinance();

  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("ALL");
  const [walletFilter, setWalletFilter] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [deletingTx, setDeletingTx] = React.useState<Transaction | null>(null);
  const [isDeletingTx, setIsDeletingTx] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "ALL") params.set("type", typeFilter);
      if (walletFilter) params.set("walletId", walletFilter);
      if (categoryFilter) params.set("categoryId", categoryFilter);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (search.trim()) params.set("search", search.trim());

      const qs = params.toString();
      const url = `/api/v1/transactions/export${qs ? `?${qs}` : ""}`;
      const res = await fetch(url, { credentials: "include" });

      if (!res.ok) {
        toast.error("Gagal mengekspor CSV", {
          description: "Pastikan kamu masih login lalu coba lagi.",
        });
        return;
      }

      const blob = await res.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `myfinancial-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);

      toast.success("CSV berhasil diunduh!", {
        description: "Siap langsung di-import ke Google Sheets (UTF-8 + angka numerik rapi).",
      });
    } catch {
      toast.error("Gagal terhubung ke server saat mengekspor CSV.");
    } finally {
      setIsExporting(false);
    }
  };

  const hasActiveFilter = Boolean(
    search.trim() ||
      typeFilter !== "ALL" ||
      walletFilter ||
      categoryFilter ||
      startDate ||
      endDate
  );

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setWalletFilter("");
    setCategoryFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .filter((tx) => {
        if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
        if (
          walletFilter &&
          tx.walletId !== walletFilter &&
          tx.toWalletId !== walletFilter
        ) {
          return false;
        }
        if (categoryFilter && tx.categoryId !== categoryFilter) return false;
        const txDay = tx.date.slice(0, 10);
        if (startDate && txDay < startDate) return false;
        if (endDate && txDay > endDate) return false;
        if (q) {
          const hay =
            `${tx.note ?? ""} ${tx.categoryName} ${tx.walletName} ${tx.toWalletName ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, search, typeFilter, walletFilter, categoryFilter, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  React.useEffect(() => {
    setPage(1);
  }, [search, typeFilter, walletFilter, categoryFilter, startDate, endDate]);

  const confirmDeleteTx = async () => {
    if (!deletingTx) return;
    setIsDeletingTx(true);
    const label = deletingTx.note ?? deletingTx.categoryName;
    const res = await deleteTransaction(deletingTx.id);
    setIsDeletingTx(false);
    if (!res.ok) {
      toast.error("Gagal menghapus transaksi", { description: res.message });
      return;
    }
    toast.success("Transaksi dihapus", {
      description: `"${label}" telah dihapus dan saldo dompet disesuaikan.`,
    });
    setDeletingTx(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Riwayat Arus Kas"
        title="Daftar Transaksi"
        showMonthPicker={false}
        action={
          <Button
            variant="secondary"
            isLoading={isExporting}
            loadingText="Mengekspor..."
            onClick={handleExportCsv}
          >
            <MyFinancialIcon name="act-download" size={16} />
            <span>Export CSV</span>
          </Button>
        }
      />

      {/* Filter Bar */}
      <Card variant="default" className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-64">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari catatan, kategori, dompet..."
              aria-label="Cari transaksi"
            />
          </div>

          <Tabs
            value={typeFilter}
            onValueChange={setTypeFilter}
            options={TYPE_TABS}
            aria-label="Filter tipe transaksi"
            className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex"
          />

          <div className="w-full sm:w-44">
            <Select
              aria-label="Filter dompet"
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
            >
              <option value="">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-full sm:w-48">
            <Select
              aria-label="Filter kategori"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:flex items-center gap-2 w-full sm:w-auto">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Tanggal mulai"
              className="w-full min-w-0 sm:w-36"
            />
            <span className="text-xs text-[var(--muted-foreground)]">s/d</span>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Tanggal akhir"
              className="w-full min-w-0 sm:w-36"
            />
          </div>

          {hasActiveFilter && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset Filter
            </Button>
          )}
        </div>
      </Card>

      {/* Daftar Transaksi */}
      <Card variant="default" className="p-4 sm:p-6">
        {paginated.length === 0 ? (
          <EmptyState
            title={
              hasActiveFilter
                ? "Tidak ada transaksi yang cocok"
                : "Belum ada transaksi tercatat"
            }
            description={
              hasActiveFilter
                ? "Coba ubah atau reset filter pencarian untuk melihat transaksi lainnya."
                : "Mulai catat pemasukan dan pengeluaran harianmu sekarang."
            }
            actionLabel={hasActiveFilter ? "Reset Filter" : "Catat Transaksi"}
            onAction={
              hasActiveFilter
                ? resetFilters
                : () => openCreateTransactionModal("EXPENSE")
            }
          />
        ) : (
          <>
            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="rounded-xl bg-[var(--surface-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                    <th className="py-3 px-4 rounded-l-xl">Tanggal</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Dompet</th>
                    <th className="py-3 px-4">Catatan</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4 text-right rounded-r-xl">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {paginated.map((tx) => {
                    const isIncome = tx.type === "INCOME";
                    const isTransfer = tx.type === "TRANSFER";
                    const wallet = wallets.find((w) => w.id === tx.walletId);
                    const transferDirection =
                      isTransfer && walletFilter
                        ? tx.toWalletId === walletFilter
                          ? "+"
                          : "-"
                        : "⇄";
                    return (
                      <tr
                        key={tx.id}
                        className="h-[56px] hover:bg-[var(--surface-hover)]/70 transition-colors"
                      >
                        <td className="px-4 py-3 text-xs text-[var(--muted-foreground)] whitespace-nowrap tabular-nums">
                          {formatShortDateID(tx.date)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={cn(
                                "flex size-8 items-center justify-center rounded-[var(--radius-tile)]",
                                isTransfer
                                  ? "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                                  : isIncome
                                    ? "bg-[var(--income-bg)] text-[var(--income)]"
                                    : "bg-[var(--surface-subtle)] text-[var(--foreground-secondary)]"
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
                            <span className="font-medium text-[var(--foreground)]">
                              {isTransfer ? "Transfer" : tx.categoryName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--foreground-secondary)]">
                            <MyFinancialIcon
                              name={resolveWalletIcon(
                                wallet?.type ?? "OTHER",
                                wallet?.icon
                              )}
                              size={16}
                              className="text-[var(--primary)]"
                            />
                            {isTransfer && tx.toWalletName
                              ? `${tx.walletName} → ${tx.toWalletName}`
                              : tx.walletName}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs sm:text-sm text-[var(--muted-foreground)] max-w-[260px] truncate">
                          {tx.note ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                          {isTransfer ? (
                            <span className="inline-flex items-center rounded-full bg-sky-500/12 border border-sky-500/20 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                              {transferDirection} {formatIDR(tx.amount)}
                            </span>
                          ) : (
                            <Badge variant={isIncome ? "income" : "expense"}>
                              {isIncome ? "+" : "-"} {formatIDR(tx.amount)}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditTransactionModal(tx)}
                            >
                              Ubah
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[var(--expense)] hover:bg-[var(--expense-bg)] hover:text-[var(--expense)]"
                              onClick={() => setDeletingTx(tx)}
                            >
                              Hapus
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card List (< 768px) */}
            <div className="md:hidden space-y-2.5">
              {paginated.map((tx) => {
                const isIncome = tx.type === "INCOME";
                const isTransfer = tx.type === "TRANSFER";
                const transferDirection =
                  isTransfer && walletFilter
                    ? tx.toWalletId === walletFilter
                      ? "+"
                      : "-"
                    : "⇄";
                return (
                  <div
                    key={tx.id}
                    className="rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-tile)]",
                            isTransfer
                              ? "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                              : isIncome
                                ? "bg-[var(--income-bg)] text-[var(--income)]"
                                : "bg-[var(--surface-card)] text-[var(--foreground-secondary)]"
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
                          <p className="text-xs text-[var(--muted-foreground)] truncate">
                            {isTransfer && tx.toWalletName
                              ? `${tx.walletName} → ${tx.toWalletName}`
                              : `${tx.categoryName} • ${tx.walletName}`}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "text-sm font-semibold tabular-nums shrink-0",
                          isTransfer
                            ? "text-sky-700 dark:text-sky-300"
                            : isIncome
                              ? "text-[var(--income)]"
                              : "text-[var(--expense)]"
                        )}
                      >
                        {isTransfer
                          ? `${transferDirection} ${formatIDR(tx.amount)}`
                          : `${isIncome ? "+" : "-"} ${formatIDR(tx.amount)}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                      <span className="text-[11px] text-[var(--muted-foreground)] tabular-nums">
                        {formatShortDateID(tx.date)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditTransactionModal(tx)}
                        >
                          Ubah
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-[var(--expense)]"
                          onClick={() => setDeletingTx(tx)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <p className="text-xs text-[var(--muted-foreground)] tabular-nums">
                Menampilkan {startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, filtered.length)} dari{" "}
                {filtered.length} transaksi
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="glass"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </Button>
                <span className="text-xs font-medium tabular-nums px-2 text-[var(--foreground-secondary)]">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="glass"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
      {/* Pop-up Konfirmasi Hapus Transaksi */}
      <ConfirmDeleteDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open) setDeletingTx(null);
        }}
        title={
          deletingTx?.type === "TRANSFER"
            ? "Hapus Transaksi Transfer?"
            : "Hapus Transaksi?"
        }
        itemName={
          deletingTx
            ? `${deletingTx.note ?? deletingTx.categoryName} (${formatIDR(deletingTx.amount)})`
            : undefined
        }
        description={
          deletingTx?.transferGroupId
            ? "Transaksi ini terikat dalam satu paket Transfer/COD. Menghapusnya akan membatalkan seluruh pasangan transaksi terkait (biaya admin / pendapatan COD) dan mengembalikan saldo kedua dompet secara otomatis."
            : "Transaksi akan dihapus permanen dan saldo dompet terkait akan otomatis dikembalikan."
        }
        isDeleting={isDeletingTx}
        onConfirm={confirmDeleteTx}
      />
    </div>
  );
}
