"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { PageHeader } from "@/components/layout/page-header";
import { useFinance } from "@/components/providers/finance-provider";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import {
  CurrencyInput,
  normalizeToDecimalString,
} from "@/components/shared/currency-input";
import { EmptyState } from "@/components/shared/empty-state";
import { SavingGoalsSection } from "@/components/wallets/saving-goals-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import {
  centsToDecimalString,
  decimalStringToCents,
  formatBalanceDisplay,
  formatIDR,
  MASKED_BALANCE_LABEL,
} from "@/lib/money";
import {
  resolveWalletIcon,
  WALLET_TYPE_LABELS,
  type Wallet,
} from "@/lib/types";
import { walletFormSchema, type WalletFormValues } from "@/lib/validations";

/**
 * Halaman Manajemen Dompet (`/wallets`) dengan Modal Akrilik Tambah/Edit Dompet.
 */
export default function WalletsPage() {
  const router = useRouter();
  const {
    wallets,
    summary,
    isBalanceHidden,
    toggleBalanceVisibility,
    createWallet,
    updateWallet,
    deleteWallet,
    openCreateTransactionModal,
  } = useFinance();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingWallet, setEditingWallet] = React.useState<Wallet | null>(null);
  const [deletingWallet, setDeletingWallet] = React.useState<Wallet | null>(null);
  const [isDeletingWallet, setIsDeletingWallet] = React.useState(false);

  const form = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: {
      name: "",
      type: "BANK",
      initialBalance: "0.00",
      allowNegative: false,
      negativeLimit: "",
      icon: "wallet-bank",
    },
  });

  const watchedAllowNegative = form.watch("allowNegative") ?? false;
  const isEditingNegativeWallet = editingWallet
    ? decimalStringToCents(editingWallet.currentBalance) < 0n
    : false;

  const openCreate = React.useCallback(() => {
    setEditingWallet(null);
    form.reset({
      name: "",
      type: "BANK",
      initialBalance: "0.00",
      allowNegative: false,
      negativeLimit: "",
      icon: "wallet-bank",
    });
    setModalOpen(true);
  }, [form]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") === "1") {
      openCreate();
      router.replace("/wallets", { scroll: false });
    }
  }, [openCreate, router]);

  const openEdit = (wallet: Wallet) => {
    setEditingWallet(wallet);
    form.reset({
      name: wallet.name,
      type: wallet.type,
      initialBalance: wallet.initialBalance,
      allowNegative: wallet.allowNegative ?? false,
      negativeLimit: wallet.negativeLimit ?? "",
      icon: resolveWalletIcon(wallet.type, wallet.icon) as
        | "nav-wallets"
        | "wallet-bank"
        | "wallet-ewallet"
        | "wallet-shopeepay"
        | "wallet-gopay",
    });
    setModalOpen(true);
  };

  const openSettleNegativeWallet = (targetWallet: Wallet) => {
    const balanceCents = decimalStringToCents(targetWallet.currentBalance);
    const deficitAmount =
      balanceCents < 0n ? centsToDecimalString(-balanceCents) : "0.00";
    const donorWallet =
      wallets.find(
        (w) =>
          w.id !== targetWallet.id &&
          decimalStringToCents(w.currentBalance) > 0n
      ) ?? wallets.find((w) => w.id !== targetWallet.id);

    openCreateTransactionModal("TRANSFER", {
      fromWalletId: donorWallet?.id,
      toWalletId: targetWallet.id,
      amount: deficitAmount,
      note: `Pelunasan selisih ${targetWallet.name}`,
    });
  };

  const onSubmit = async (values: WalletFormValues) => {
    const normalizedBalance = normalizeToDecimalString(values.initialBalance);
    const allowNegative = Boolean(values.allowNegative);
    const normalizedLimit =
      allowNegative && values.negativeLimit && values.negativeLimit.trim() !== ""
        ? normalizeToDecimalString(values.negativeLimit)
        : null;

    if (editingWallet) {
      const res = await updateWallet(editingWallet.id, {
        name: values.name,
        type: values.type,
        initialBalance: normalizedBalance,
        allowNegative,
        negativeLimit: normalizedLimit,
        icon: values.icon ?? null,
      });
      if (!res.ok) {
        toast.error("Gagal memperbarui dompet", { description: res.message });
        return;
      }
      toast.success("Dompet berhasil diperbarui");
    } else {
      const res = await createWallet({
        name: values.name,
        type: values.type,
        initialBalance: normalizedBalance,
        allowNegative,
        negativeLimit: normalizedLimit,
        icon: values.icon ?? null,
      });
      if (!res.ok) {
        toast.error("Gagal menambah dompet", { description: res.message });
        return;
      }
      toast.success(`Dompet "${values.name}" ditambahkan`);
    }
    setModalOpen(false);
  };

  const confirmDeleteWallet = async () => {
    if (!deletingWallet) return;
    setIsDeletingWallet(true);
    const res = await deleteWallet(deletingWallet.id);
    setIsDeletingWallet(false);
    if (!res.ok) {
      toast.error("Tidak dapat menghapus dompet", {
        description: res.message,
      });
      return;
    }
    toast.success(`Dompet "${deletingWallet.name}" dihapus`);
    setDeletingWallet(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Manajemen Rekening"
        title="Dompet & Rekening"
        showMonthPicker={false}
        action={
          <Button variant="primary" onClick={openCreate}>
            <MyFinancialIcon name="act-add-plus" size={16} />
            <span>Tambah Dompet</span>
          </Button>
        }
      />

      {/* Hero Ringkasan Saldo */}
      <Card variant="hero" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium text-white/80">
              Total Saldo Gabungan ({wallets.length} Dompet)
            </p>
            <button
              type="button"
              onClick={toggleBalanceVisibility}
              aria-label={isBalanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
              aria-pressed={isBalanceHidden}
              title={isBalanceHidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
              className="inline-flex size-7 items-center justify-center rounded-full bg-white/15 text-white/90 hover:bg-white/25 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isBalanceHidden ? (
                <EyeOff className="size-3.5" aria-hidden="true" />
              ) : (
                <Eye className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-[-0.02em] tabular-nums text-white">
            {formatBalanceDisplay(summary.totalBalance, isBalanceHidden)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            Mata Uang: IDR
          </span>
        </div>
      </Card>

      {/* Grid Dompet */}
      {wallets.length === 0 ? (
        <Card variant="default">
          <EmptyState
            title="Belum ada dompet tercatat"
            description="Tambahkan rekening bank, e-wallet, atau kas tunai agar saldo terpantau otomatis."
            actionLabel="Tambah Dompet Pertama"
            onAction={openCreate}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {wallets.map((wallet) => {
            const balanceCents = decimalStringToCents(wallet.currentBalance);
            const isNegative = balanceCents < 0n;

            return (
              <Card
                key={wallet.id}
                variant="wash"
                className="flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--primary)]">
                      <MyFinancialIcon
                        name={resolveWalletIcon(wallet.type, wallet.icon)}
                        size={24}
                      />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[var(--foreground)] truncate">
                        {wallet.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="neutral">
                          {WALLET_TYPE_LABELS[wallet.type]}
                        </Badge>
                        {isNegative ? (
                          <Badge variant="expense">Minus · Perlu Pelunasan</Badge>
                        ) : wallet.allowNegative ? (
                          <Badge variant="neutral">Bisa Minus</Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Saldo Saat Ini
                  </p>
                  <p
                    className={
                      isNegative
                        ? "mt-1 text-2xl font-semibold tabular-nums text-[var(--expense)]"
                        : "mt-1 text-2xl font-semibold tabular-nums text-[var(--foreground)]"
                    }
                  >
                    {formatBalanceDisplay(wallet.currentBalance, isBalanceHidden)}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--muted-foreground)] tabular-nums">
                    Saldo awal: {formatBalanceDisplay(wallet.initialBalance, isBalanceHidden)}
                    {wallet.allowNegative && wallet.negativeLimit
                      ? isBalanceHidden
                        ? ` · Maks. minus: ${MASKED_BALANCE_LABEL}`
                        : ` · Maks. minus: -${formatIDR(wallet.negativeLimit)}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  {isNegative && wallets.length >= 2 && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => openSettleNegativeWallet(wallet)}
                    >
                      Lunasi Selisih
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(wallet)}
                  >
                    Ubah
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[var(--expense)] hover:bg-[var(--expense-bg)] hover:text-[var(--expense)]"
                    onClick={() => setDeletingWallet(wallet)}
                  >
                    Hapus
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Section Target Tabungan (Saving Goals) */}
      <SavingGoalsSection />

      {/* Pop-up Konfirmasi Hapus Dompet */}
      <ConfirmDeleteDialog
        open={Boolean(deletingWallet)}
        onOpenChange={(open) => {
          if (!open) setDeletingWallet(null);
        }}
        title="Hapus Dompet?"
        itemName={deletingWallet?.name}
        description="Dompet yang sudah dihapus tidak dapat dikembalikan. Dompet yang masih memiliki transaksi atau target tabungan aktif tidak dapat dihapus."
        isDeleting={isDeletingWallet}
        onConfirm={confirmDeleteWallet}
      />

      {/* Modal Akrilik Dompet */}
      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingWallet ? "Ubah Dompet" : "Tambah Dompet Baru"}
        description="Catat rekening bank, e-wallet, atau kas tunai untuk memantau saldo."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              form="wallet-form"
              variant="primary"
              isLoading={form.formState.isSubmitting}
              loadingText="Menyimpan..."
            >
              <span>{editingWallet ? "Simpan Perubahan" : "Simpan Dompet"}</span>
            </Button>
          </>
        }
      >
        <form
          id="wallet-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div>
            <Label htmlFor="wallet-name">Nama Dompet</Label>
            <Input
              id="wallet-name"
              placeholder="Mis. BCA Utama, GoPay, Dompet Tunai"
              hasError={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError message={form.formState.errors.name?.message} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="wallet-type">Tipe Dompet</Label>
              <Select id="wallet-type" {...form.register("type")}>
                <option value="BANK">Rekening Bank</option>
                <option value="EWALLET">E-Wallet</option>
                <option value="CASH">Tunai</option>
                <option value="OTHER">Lainnya</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="wallet-icon">Ikon</Label>
              <Select id="wallet-icon" {...form.register("icon")}>
                <option value="wallet-bank">Bank</option>
                <option value="wallet-ewallet">E-Wallet</option>
                <option value="wallet-shopeepay">ShopeePay</option>
                <option value="wallet-gopay">GoPay</option>
                <option value="nav-wallets">Dompet Tunai</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="wallet-balance">Saldo Awal (IDR)</Label>
            <Controller
              control={form.control}
              name="initialBalance"
              render={({ field }) => (
                <CurrencyInput
                  id="wallet-balance"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  hasError={Boolean(form.formState.errors.initialBalance)}
                />
              )}
            />
            <FieldError message={form.formState.errors.initialBalance?.message} />
          </div>

          {/* Toggle Izinkan Saldo Minus (Overdraft / Talangan) */}
          <div className="rounded-[var(--radius-inner)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="wallet-allow-negative"
                  className="text-sm font-medium text-[var(--foreground)] cursor-pointer"
                >
                  Izinkan Saldo Minus
                </label>
                <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
                  Cocok untuk dompet driver (COD/talangan) atau akun fleksibel.
                  Saldo minus otomatis tercatat sebagai kewajiban sementara.
                </p>
              </div>
              <button
                id="wallet-allow-negative"
                type="button"
                role="switch"
                aria-checked={watchedAllowNegative}
                disabled={isEditingNegativeWallet && watchedAllowNegative}
                onClick={() => {
                  const next = !watchedAllowNegative;
                  form.setValue("allowNegative", next, { shouldValidate: true });
                  if (!next) {
                    form.setValue("negativeLimit", "", { shouldValidate: true });
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed ${
                  watchedAllowNegative
                    ? "bg-[var(--primary)]"
                    : "bg-[var(--border-strong)]"
                }`}
              >
                <span
                  className={`inline-block size-4 transform rounded-full bg-white shadow-sm transition-transform ${
                    watchedAllowNegative ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {isEditingNegativeWallet && watchedAllowNegative && (
              <p className="text-[11px] font-medium text-[var(--expense)]">
                Lunasi saldo minus terlebih dahulu sebelum menonaktifkan mode ini.
              </p>
            )}

            {watchedAllowNegative && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <Label htmlFor="wallet-negative-limit">
                  Batas Maksimal Minus (Opsional)
                </Label>
                <Controller
                  control={form.control}
                  name="negativeLimit"
                  render={({ field }) => (
                    <CurrencyInput
                      id="wallet-negative-limit"
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="Kosongkan jika tanpa batas (mis. 500000)"
                      hasError={Boolean(form.formState.errors.negativeLimit)}
                    />
                  )}
                />
                <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
                  Batas pengaman opsional agar saldo minus tidak melebihi nominal tertentu.
                </p>
                <FieldError
                  message={form.formState.errors.negativeLimit?.message}
                />
              </div>
            )}
          </div>
        </form>
      </Dialog>
    </div>
  );
}
