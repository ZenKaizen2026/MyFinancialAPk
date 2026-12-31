"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftRight, AlertTriangle, Info, Wallet } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import {
  CurrencyInput,
  normalizeToDecimalString,
} from "@/components/shared/currency-input";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import {
  centsToDecimalString,
  decimalStringToCents,
  formatIDR,
} from "@/lib/money";
import type { TransactionType, Wallet as WalletItem } from "@/lib/types";
import {
  codSettlementFormSchema,
  isNonNegativeDecimalString,
  isPositiveDecimalString,
  transactionFormSchema,
  transferFormSchema,
  type CodSettlementFormValues,
  type TransactionFormValues,
  type TransferFormValues,
} from "@/lib/validations";

const MAIN_TYPE_OPTIONS = [
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
  { value: "TRANSFER", label: "Transfer" },
] as const;

const EDIT_STANDARD_TYPE_OPTIONS = [
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
] as const;

const TRANSFER_SUBMODES = [
  { value: "STANDARD", label: "Transfer Biasa" },
  { value: "COD", label: "Mutasi / COD" },
] as const;

type TransferSubMode = "STANDARD" | "COD";

function getTodayDateInput(): string {
  return new Date().toISOString().slice(0, 10);
}

function tryToCents(val?: string): bigint | null {
  if (!val || !val.trim()) return null;
  try {
    return decimalStringToCents(normalizeToDecimalString(val));
  } catch {
    return null;
  }
}

type BalanceOutcome =
  | { status: "ok" }
  | { status: "overdraft_allowed" }
  | { status: "overdraft_limit_exceeded"; limit: string }
  | { status: "blocked" };

function evaluateBalanceOutcome(
  wallet: WalletItem | undefined,
  nextCents: bigint | null
): BalanceOutcome {
  if (!wallet || nextCents === null || nextCents >= 0n) {
    return { status: "ok" };
  }

  if (!wallet.allowNegative) {
    return { status: "blocked" };
  }

  if (wallet.negativeLimit) {
    const limitCents = decimalStringToCents(wallet.negativeLimit);
    if (nextCents < -limitCents) {
      return {
        status: "overdraft_limit_exceeded",
        limit: wallet.negativeLimit,
      };
    }
  }

  return { status: "overdraft_allowed" };
}

/**
 * Form Modal Akrilik untuk Catat / Edit Transaksi + Transfer Antar Dompet + Mutasi / Settlement COD.
 */
export function TransactionModal() {
  const router = useRouter();
  const {
    isTransactionModalOpen,
    editingTransaction,
    transferPrefill,
    closeTransactionModal,
    defaultTransactionType,
    wallets,
    categories,
    createTransaction,
    createTransfer,
    createCodSettlement,
    updateTransaction,
  } = useFinance();

  const isEditing = Boolean(editingTransaction);
  const isEditingTransfer = editingTransaction?.type === "TRANSFER";
  const needsWalletFirst = !isEditing && wallets.length === 0;

  const [activeTab, setActiveTab] = React.useState<TransactionType>(
    defaultTransactionType
  );
  const [transferMode, setTransferMode] =
    React.useState<TransferSubMode>("STANDARD");

  const incomeCategories = React.useMemo(
    () => categories.filter((c) => c.type === "INCOME"),
    [categories]
  );

  // 1. Form Standar (INCOME / EXPENSE)
  const stdForm = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: defaultTransactionType === "INCOME" ? "INCOME" : "EXPENSE",
      amount: "",
      walletId: wallets[0]?.id ?? "",
      categoryId: "",
      date: getTodayDateInput(),
      note: "",
    },
  });

  // 2. Form Transfer Biasa (+ Biaya Admin opsional)
  const transferForm = useForm<TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: {
      fromWalletId: wallets[0]?.id ?? "",
      toWalletId: wallets[1]?.id ?? "",
      amount: "",
      adminFee: "0.00",
      date: getTodayDateInput(),
      note: "",
    },
  });

  // 3. Form Mutasi / Settlement COD
  const codForm = useForm<CodSettlementFormValues>({
    resolver: zodResolver(codSettlementFormSchema),
    defaultValues: {
      fromWalletId: wallets[0]?.id ?? "",
      toWalletId: wallets[1]?.id ?? "",
      deductedAmount: "",
      cashReceived: "",
      incomeCategoryId: incomeCategories[0]?.id ?? "",
      date: getTodayDateInput(),
      note: "",
    },
  });

  const watchedStdType = stdForm.watch("type");
  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.type === watchedStdType),
    [categories, watchedStdType]
  );

  // Sinkronkan nilai awal setiap kali modal dibuka
  React.useEffect(() => {
    if (!isTransactionModalOpen) return;

    const today = getTodayDateInput();
    const firstWalletId = wallets[0]?.id ?? "";
    const secondWalletId = wallets[1]?.id ?? "";

    if (editingTransaction) {
      setActiveTab(editingTransaction.type);
      if (editingTransaction.type === "TRANSFER") {
        setTransferMode("STANDARD");
        transferForm.reset({
          fromWalletId: editingTransaction.walletId,
          toWalletId: editingTransaction.toWalletId ?? secondWalletId,
          amount: editingTransaction.amount,
          adminFee: "0.00",
          date: editingTransaction.date.slice(0, 10),
          note: editingTransaction.note ?? "",
        });
      } else {
        stdForm.reset({
          type: editingTransaction.type,
          amount: editingTransaction.amount,
          walletId: editingTransaction.walletId,
          categoryId: editingTransaction.categoryId ?? "",
          date: editingTransaction.date.slice(0, 10),
          note: editingTransaction.note ?? "",
        });
      }
      return;
    }

    setActiveTab(defaultTransactionType);
    setTransferMode("STANDARD");

    const initialStdType =
      defaultTransactionType === "INCOME" ? "INCOME" : "EXPENSE";
    const initialCategories = categories.filter(
      (c) => c.type === initialStdType
    );

    stdForm.reset({
      type: initialStdType,
      amount: "",
      walletId: firstWalletId,
      categoryId: initialCategories[0]?.id ?? "",
      date: today,
      note: "",
    });

    transferForm.reset({
      fromWalletId: transferPrefill?.fromWalletId ?? firstWalletId,
      toWalletId: transferPrefill?.toWalletId ?? secondWalletId,
      amount: transferPrefill?.amount ?? "",
      adminFee: "0.00",
      date: today,
      note: transferPrefill?.note ?? "",
    });

    codForm.reset({
      fromWalletId: firstWalletId,
      toWalletId: secondWalletId,
      deductedAmount: "",
      cashReceived: "",
      incomeCategoryId: incomeCategories[0]?.id ?? "",
      date: today,
      note: "",
    });
  }, [
    isTransactionModalOpen,
    editingTransaction,
    transferPrefill,
    defaultTransactionType,
    wallets,
    categories,
    incomeCategories,
    stdForm,
    transferForm,
    codForm,
  ]);

  // Sinkronkan tipe pada stdForm saat tab utama berubah antara INCOME <-> EXPENSE
  React.useEffect(() => {
    if (activeTab === "INCOME" || activeTab === "EXPENSE") {
      stdForm.setValue("type", activeTab, { shouldValidate: false });
    }
  }, [activeTab, stdForm]);

  // Pastikan categoryId selalu cocok saat tipe transaksi diganti
  React.useEffect(() => {
    const currentCategoryId = stdForm.getValues("categoryId");
    const isStillValid = filteredCategories.some(
      (c) => c.id === currentCategoryId
    );
    if (!isStillValid) {
      stdForm.setValue("categoryId", filteredCategories[0]?.id ?? "", {
        shouldValidate: false,
      });
    }
  }, [filteredCategories, stdForm]);

  // --- Handlers ---
  const onSubmitStandard = async (values: TransactionFormValues) => {
    const normalizedAmount = normalizeToDecimalString(values.amount);
    const isoDate = `${values.date}T12:00:00.000Z`;

    if (editingTransaction) {
      const res = await updateTransaction(editingTransaction.id, {
        type: values.type,
        amount: normalizedAmount,
        walletId: values.walletId,
        categoryId: values.categoryId,
        date: isoDate,
        note: values.note?.trim() ? values.note.trim() : null,
      });
      if (!res.ok) {
        toast.error("Gagal memperbarui transaksi", {
          description: res.message,
        });
        return;
      }
      toast.success("Transaksi berhasil diperbarui", {
        description: `${values.type === "INCOME" ? "+" : "-"} ${formatIDR(normalizedAmount)}`,
      });
    } else {
      const res = await createTransaction({
        type: values.type,
        amount: normalizedAmount,
        walletId: values.walletId,
        categoryId: values.categoryId,
        date: isoDate,
        note: values.note?.trim() ? values.note.trim() : null,
      });
      if (!res.ok) {
        toast.error("Gagal mencatat transaksi", { description: res.message });
        return;
      }
      toast.success("Transaksi berhasil dicatat", {
        description: `${values.type === "INCOME" ? "+" : "-"} ${formatIDR(normalizedAmount)}`,
      });
    }

    closeTransactionModal();
  };

  const onSubmitTransfer = async (values: TransferFormValues) => {
    const normalizedAmount = normalizeToDecimalString(values.amount);
    const normalizedFee =
      values.adminFee && values.adminFee.trim()
        ? normalizeToDecimalString(values.adminFee)
        : "0.00";
    const isoDate = `${values.date}T12:00:00.000Z`;

    if (editingTransaction && isEditingTransfer) {
      const res = await updateTransaction(editingTransaction.id, {
        type: "TRANSFER",
        walletId: values.fromWalletId,
        toWalletId: values.toWalletId,
        amount: normalizedAmount,
        date: isoDate,
        note: values.note?.trim() ? values.note.trim() : null,
      });
      if (!res.ok) {
        toast.error("Gagal memperbarui transfer", { description: res.message });
        return;
      }
      toast.success("Transfer berhasil diperbarui", {
        description: `Nominal: ${formatIDR(normalizedAmount)}`,
      });
      closeTransactionModal();
      return;
    }

    const res = await createTransfer({
      fromWalletId: values.fromWalletId,
      toWalletId: values.toWalletId,
      amount: normalizedAmount,
      adminFee: normalizedFee,
      date: isoDate,
      note: values.note?.trim() ? values.note.trim() : null,
    });

    if (!res.ok) {
      toast.error("Gagal mencatat transfer", { description: res.message });
      return;
    }

    const feeCents = decimalStringToCents(normalizedFee);
    toast.success("Transfer antar dompet berhasil", {
      description:
        feeCents > 0n
          ? `Transfer ${formatIDR(normalizedAmount)} + biaya admin ${formatIDR(normalizedFee)}.`
          : `Transfer ${formatIDR(normalizedAmount)} berhasil dicatat (netral terhadap cash flow).`,
    });
    closeTransactionModal();
  };

  const onSubmitCod = async (values: CodSettlementFormValues) => {
    const normalizedDeducted = normalizeToDecimalString(values.deductedAmount);
    const normalizedReceived = normalizeToDecimalString(values.cashReceived);
    const deductedCents = decimalStringToCents(normalizedDeducted);
    const receivedCents = decimalStringToCents(normalizedReceived);
    const netIncomeCents = receivedCents - deductedCents;
    const isoDate = `${values.date}T12:00:00.000Z`;

    const res = await createCodSettlement({
      fromWalletId: values.fromWalletId,
      toWalletId: values.toWalletId,
      deductedAmount: normalizedDeducted,
      cashReceived: normalizedReceived,
      incomeCategoryId:
        netIncomeCents > 0n ? values.incomeCategoryId || null : null,
      date: isoDate,
      note: values.note?.trim() ? values.note.trim() : null,
    });

    if (!res.ok) {
      toast.error("Gagal mencatat Settlement COD", {
        description: res.message,
      });
      return;
    }

    toast.success("Mutasi / Settlement COD berhasil", {
      description:
        netIncomeCents > 0n
          ? `Mutasi ${formatIDR(normalizedDeducted)} + Pendapatan bersih ${formatIDR(centsToDecimalString(netIncomeCents))}.`
          : `Mutasi ${formatIDR(normalizedDeducted)} berhasil dicatat.`,
    });
    closeTransactionModal();
  };

  // --- Live Previews untuk Transfer Biasa ---
  const tFromId = transferForm.watch("fromWalletId");
  // --- Live Preview untuk Transaksi Standar (EXPENSE) ---
  const sWalletId = stdForm.watch("walletId");
  const sAmountStr = stdForm.watch("amount");
  const sWallet = wallets.find((w) => w.id === sWalletId);
  const sAmountCents = isPositiveDecimalString(sAmountStr ?? "")
    ? tryToCents(sAmountStr)
    : null;
  const sAfter =
    !isEditing &&
    watchedStdType === "EXPENSE" &&
    sWallet &&
    sAmountCents !== null
      ? decimalStringToCents(sWallet.currentBalance) - sAmountCents
      : null;
  const sOutcome = evaluateBalanceOutcome(sWallet, sAfter);

  const tToId = transferForm.watch("toWalletId");
  const tAmountStr = transferForm.watch("amount");
  const tFeeStr = transferForm.watch("adminFee");
  const tFromWallet = wallets.find((w) => w.id === tFromId);
  const tToWallet = wallets.find((w) => w.id === tToId);
  const tAmountCents = isPositiveDecimalString(tAmountStr ?? "")
    ? tryToCents(tAmountStr)
    : null;
  const tFeeCents =
    tFeeStr && isNonNegativeDecimalString(tFeeStr)
      ? (tryToCents(tFeeStr) ?? 0n)
      : 0n;
  const tFromCurrent = tFromWallet
    ? decimalStringToCents(tFromWallet.currentBalance)
    : 0n;
  const tToCurrent = tToWallet
    ? decimalStringToCents(tToWallet.currentBalance)
    : 0n;
  const tFromAfter =
    tAmountCents !== null ? tFromCurrent - tAmountCents - tFeeCents : null;
  const tToAfter = tAmountCents !== null ? tToCurrent + tAmountCents : null;
  const tOutcome = !isEditing
    ? evaluateBalanceOutcome(tFromWallet, tFromAfter)
    : ({ status: "ok" } as BalanceOutcome);
  const tInsufficient =
    tOutcome.status === "blocked" ||
    tOutcome.status === "overdraft_limit_exceeded";

  // --- Live Previews untuk Mutasi / COD ---
  const cFromId = codForm.watch("fromWalletId");
  const cToId = codForm.watch("toWalletId");
  const cDeductedStr = codForm.watch("deductedAmount");
  const cReceivedStr = codForm.watch("cashReceived");
  const cFromWallet = wallets.find((w) => w.id === cFromId);
  const cToWallet = wallets.find((w) => w.id === cToId);
  const cDeductedCents = isPositiveDecimalString(cDeductedStr ?? "")
    ? tryToCents(cDeductedStr)
    : null;
  const cReceivedCents = isPositiveDecimalString(cReceivedStr ?? "")
    ? tryToCents(cReceivedStr)
    : null;
  const cNetIncomeCents =
    cDeductedCents !== null && cReceivedCents !== null
      ? cReceivedCents - cDeductedCents
      : null;
  const cFromCurrent = cFromWallet
    ? decimalStringToCents(cFromWallet.currentBalance)
    : 0n;
  const cToCurrent = cToWallet
    ? decimalStringToCents(cToWallet.currentBalance)
    : 0n;
  const cFromAfter =
    cDeductedCents !== null ? cFromCurrent - cDeductedCents : null;
  const cToAfter =
    cReceivedCents !== null ? cToCurrent + cReceivedCents : null;
  const cOutcome = evaluateBalanceOutcome(cFromWallet, cFromAfter);
  const cInsufficient =
    cOutcome.status === "blocked" ||
    cOutcome.status === "overdraft_limit_exceeded";

  if (needsWalletFirst) {
    return (
      <Dialog
        open={isTransactionModalOpen}
        onOpenChange={(open) => {
          if (!open) closeTransactionModal();
        }}
        title="Buat Dompet Terlebih Dahulu"
        description="Kamu belum memiliki dompet atau rekening untuk mencatat transaksi."
        maxWidthClassName="max-w-md"
        footer={
          <>
            <Button variant="ghost" onClick={closeTransactionModal}>
              Batal
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                closeTransactionModal();
                router.push("/wallets?create=1");
              }}
            >
              <MyFinancialIcon name="act-add-plus" size={16} />
              <span>Buat Dompet</span>
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3.5 rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--primary-soft)] text-[var(--primary)]">
            <Wallet className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="space-y-1 text-sm">
            <p className="font-medium text-[var(--foreground)]">
              Belum ada dompet yang terdaftar
            </p>
            <p className="text-xs leading-relaxed text-[var(--foreground-secondary)]">
              Tambahkan minimal satu dompet (rekening bank, e-wallet, atau
              tunai) agar setiap pemasukan dan pengeluaran terhubung otomatis ke
              saldo.
            </p>
          </div>
        </div>
      </Dialog>
    );
  }

  const isTransferTab = activeTab === "TRANSFER";
  const needsSecondWallet = isTransferTab && !isEditing && wallets.length < 2;

  const activeFormId = isTransferTab
    ? transferMode === "COD" && !isEditing
      ? "cod-settlement-form"
      : "transfer-form"
    : "transaction-form";

  const isSubmitting =
    stdForm.formState.isSubmitting ||
    transferForm.formState.isSubmitting ||
    codForm.formState.isSubmitting;

  const submitLabel = isEditing
    ? "Simpan Perubahan"
    : isTransferTab
      ? transferMode === "COD"
        ? "Simpan Settlement COD"
        : "Simpan Transfer"
      : "Simpan Transaksi";

  return (
    <Dialog
      open={isTransactionModalOpen}
      onOpenChange={(open) => {
        if (!open) closeTransactionModal();
      }}
      title={
        isEditing
          ? isEditingTransfer
            ? "Ubah Transfer"
            : "Ubah Transaksi"
          : isTransferTab
            ? "Transfer Antar Dompet"
            : "Catat Transaksi Baru"
      }
      description={
        isTransferTab
          ? "Pindahkan saldo antar dompet tanpa mengganggu laporan pemasukan & pengeluaran."
          : "Saldo dompet dan grafik arus kas akan otomatis diperbarui secara presisi."
      }
      footer={
        <>
          <Button variant="ghost" onClick={closeTransactionModal}>
            Batal
          </Button>
          {!needsSecondWallet && (
            <Button
              type="submit"
              form={activeFormId}
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Menyimpan..."
            >
              <MyFinancialIcon
                name={isTransferTab ? "act-transfer" : "act-add-plus"}
                size={16}
              />
              <span>{submitLabel}</span>
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {/* Segmented Tab Utama */}
        {!isEditingTransfer && (
          <div>
            <Label>Tipe Transaksi</Label>
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as TransactionType)}
              options={
                isEditing ? EDIT_STANDARD_TYPE_OPTIONS : MAIN_TYPE_OPTIONS
              }
              aria-label="Pilih tipe transaksi"
              className={
                isEditing
                  ? "w-full grid grid-cols-2"
                  : "w-full grid grid-cols-3"
              }
            />
          </div>
        )}

        {/* ===== MODE 1: FORM PENGELUARAN / PEMASUKAN ===== */}
        {!isTransferTab && (
          <form
            id="transaction-form"
            onSubmit={stdForm.handleSubmit(onSubmitStandard)}
            className="space-y-4"
            noValidate
          >
            <div>
              <Label htmlFor="tx-amount">Nominal (IDR)</Label>
              <Controller
                control={stdForm.control}
                name="amount"
                render={({ field }) => (
                  <CurrencyInput
                    id="tx-amount"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="150000"
                    hasError={Boolean(stdForm.formState.errors.amount)}
                  />
                )}
              />
              <FieldError message={stdForm.formState.errors.amount?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <Label htmlFor="tx-wallet">Dompet / Rekening</Label>
                <Select
                  id="tx-wallet"
                  hasError={Boolean(stdForm.formState.errors.walletId)}
                  {...stdForm.register("walletId")}
                >
                  <option value="">Pilih dompet...</option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatIDR(w.currentBalance)})
                    </option>
                  ))}
                </Select>
                <FieldError
                  message={stdForm.formState.errors.walletId?.message}
                />
              </div>

              <div>
                <Label htmlFor="tx-category">Kategori</Label>
                <Select
                  id="tx-category"
                  hasError={Boolean(stdForm.formState.errors.categoryId)}
                  {...stdForm.register("categoryId")}
                >
                  <option value="">Pilih kategori...</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <FieldError
                  message={stdForm.formState.errors.categoryId?.message}
                />
              </div>
            </div>

            {sWallet && sAfter !== null && sOutcome.status !== "ok" && (
              <div
                className={
                  sOutcome.status === "overdraft_allowed"
                    ? "flex items-start gap-2 rounded-[var(--radius-inner)] border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200"
                    : "flex items-start gap-2 rounded-[var(--radius-inner)] border border-[var(--expense)]/30 bg-[var(--expense-bg)] p-3 text-xs text-[var(--expense)]"
                }
              >
                {sOutcome.status === "overdraft_allowed" ? (
                  <Info className="size-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                )}
                <span>
                  {sOutcome.status === "overdraft_allowed"
                    ? `Saldo ${sWallet.name} akan menjadi ${formatIDR(centsToDecimalString(sAfter))} (tercatat sebagai talangan/kewajiban sementara).`
                    : sOutcome.status === "overdraft_limit_exceeded"
                      ? `Pengeluaran melebihi batas maksimal minus ${sWallet.name} (maks. -${formatIDR(sOutcome.limit)}).`
                      : `Saldo ${sWallet.name} tidak mencukupi (saldo tidak boleh minus).`}
                </span>
              </div>
            )}

            <div>
              <Label htmlFor="tx-date">Tanggal Transaksi</Label>
              <Input
                id="tx-date"
                type="date"
                hasError={Boolean(stdForm.formState.errors.date)}
                {...stdForm.register("date")}
              />
              <FieldError message={stdForm.formState.errors.date?.message} />
            </div>

            <div>
              <Label htmlFor="tx-note">Catatan (Opsional)</Label>
              <Input
                id="tx-note"
                placeholder="Mis. Makan siang nasi padang, tagihan listrik..."
                maxLength={255}
                hasError={Boolean(stdForm.formState.errors.note)}
                {...stdForm.register("note")}
              />
              <FieldError message={stdForm.formState.errors.note?.message} />
            </div>
          </form>
        )}

        {/* ===== MODE 2: TRANSFER ANTAR DOMPET & MUTASI COD ===== */}
        {isTransferTab && needsSecondWallet && (
          <div className="rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--primary-soft)] text-[var(--primary)]">
                <MyFinancialIcon name="act-transfer" size={20} />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Butuh minimal 2 dompet untuk transfer
                </p>
                <p className="text-xs text-[var(--foreground-secondary)]">
                  Tambahkan satu dompet lagi (mis. Tunai atau E-Wallet) agar kamu
                  bisa memindahkan saldo antar dompet atau mencatat Mutasi COD.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                closeTransactionModal();
                router.push("/wallets?create=1");
              }}
            >
              <MyFinancialIcon name="act-add-plus" size={16} />
              <span>Tambah Dompet Kedua</span>
            </Button>
          </div>
        )}

        {isTransferTab && !needsSecondWallet && (
          <>
            {!isEditing && (
              <Tabs
                value={transferMode}
                onValueChange={(val) => setTransferMode(val as TransferSubMode)}
                options={TRANSFER_SUBMODES}
                aria-label="Pilih mode transfer"
                className="w-full grid grid-cols-2"
              />
            )}

            {/* SUB-MODE A: TRANSFER BIASA */}
            {(transferMode === "STANDARD" || isEditing) && (
              <form
                id="transfer-form"
                onSubmit={transferForm.handleSubmit(onSubmitTransfer)}
                className="space-y-4"
                noValidate
              >
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-2.5">
                  <div>
                    <Label htmlFor="tr-from">Dompet Asal</Label>
                    <Select
                      id="tr-from"
                      hasError={Boolean(
                        transferForm.formState.errors.fromWalletId
                      )}
                      {...transferForm.register("fromWalletId")}
                    >
                      <option value="">Pilih asal...</option>
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({formatIDR(w.currentBalance)})
                        </option>
                      ))}
                    </Select>
                    <FieldError
                      message={
                        transferForm.formState.errors.fromWalletId?.message
                      }
                    />
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label="Tukar dompet asal dan tujuan"
                    title="Tukar dompet asal & tujuan"
                    className="h-11 w-full sm:w-11 shrink-0"
                    onClick={() => {
                      const prevFrom = transferForm.getValues("fromWalletId");
                      const prevTo = transferForm.getValues("toWalletId");
                      transferForm.setValue("fromWalletId", prevTo, {
                        shouldValidate: true,
                      });
                      transferForm.setValue("toWalletId", prevFrom, {
                        shouldValidate: true,
                      });
                    }}
                  >
                    <ArrowLeftRight className="size-4" strokeWidth={1.75} />
                  </Button>

                  <div>
                    <Label htmlFor="tr-to">Dompet Tujuan</Label>
                    <Select
                      id="tr-to"
                      hasError={Boolean(
                        transferForm.formState.errors.toWalletId
                      )}
                      {...transferForm.register("toWalletId")}
                    >
                      <option value="">Pilih tujuan...</option>
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({formatIDR(w.currentBalance)})
                        </option>
                      ))}
                    </Select>
                    <FieldError
                      message={
                        transferForm.formState.errors.toWalletId?.message
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label htmlFor="tr-amount">Nominal Transfer (IDR)</Label>
                    <Controller
                      control={transferForm.control}
                      name="amount"
                      render={({ field }) => (
                        <CurrencyInput
                          id="tr-amount"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="50000"
                          hasError={Boolean(
                            transferForm.formState.errors.amount
                          )}
                        />
                      )}
                    />
                    <FieldError
                      message={transferForm.formState.errors.amount?.message}
                    />
                  </div>

                  {!isEditing && (
                    <div>
                      <Label htmlFor="tr-fee">Biaya Admin (Opsional)</Label>
                      <Controller
                        control={transferForm.control}
                        name="adminFee"
                        render={({ field }) => (
                          <CurrencyInput
                            id="tr-fee"
                            value={field.value ?? "0.00"}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            placeholder="0"
                            hasError={Boolean(
                              transferForm.formState.errors.adminFee
                            )}
                          />
                        )}
                      />
                      <FieldError
                        message={
                          transferForm.formState.errors.adminFee?.message
                        }
                      />
                    </div>
                  )}
                </div>

                {/* Live Preview Saldo Akhir */}
                {tFromWallet && tToWallet && tFromAfter !== null && tToAfter !== null && (
                  <div className="rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-3.5 space-y-2 text-xs">
                    <p className="font-semibold text-[var(--foreground)]">
                      Pratinjau Saldo Akhir
                    </p>
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-[var(--foreground-secondary)] truncate">
                        {tFromWallet.name}
                      </span>
                      <span
                        className={
                          tInsufficient
                            ? "font-semibold text-[var(--expense)]"
                            : "font-semibold text-[var(--foreground)]"
                        }
                      >
                        {formatIDR(centsToDecimalString(tFromAfter))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-[var(--foreground-secondary)] truncate">
                        {tToWallet.name}
                      </span>
                      <span className="font-semibold text-[var(--income)]">
                        {formatIDR(centsToDecimalString(tToAfter))}
                      </span>
                    </div>
                    {tFeeCents > 0n && !isEditing && (
                      <p className="text-[11px] text-[var(--muted-foreground)] border-t border-[var(--border-subtle)] pt-1.5">
                        Biaya admin{" "}
                        <span className="font-semibold text-[var(--expense)]">
                          {formatIDR(centsToDecimalString(tFeeCents))}
                        </span>{" "}
                        otomatis dicatat sebagai Pengeluaran.
                      </p>
                    )}
                    {tOutcome.status === "blocked" && (
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--expense)] pt-1">
                        <AlertTriangle className="size-3.5 shrink-0" />
                        <span>
                          Saldo {tFromWallet.name} tidak mencukupi (saldo tidak
                          boleh minus).
                        </span>
                      </p>
                    )}
                    {tOutcome.status === "overdraft_limit_exceeded" && (
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--expense)] pt-1">
                        <AlertTriangle className="size-3.5 shrink-0" />
                        <span>
                          Transfer melebihi batas maksimal minus{" "}
                          {tFromWallet.name} (maks. -{formatIDR(tOutcome.limit)}).
                        </span>
                      </p>
                    )}
                    {tOutcome.status === "overdraft_allowed" && (
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 pt-1">
                        <Info className="size-3.5 shrink-0" />
                        <span>
                          Saldo {tFromWallet.name} akan menjadi{" "}
                          {formatIDR(centsToDecimalString(tFromAfter))} (tercatat
                          sebagai talangan/kewajiban sementara).
                        </span>
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label htmlFor="tr-date">Tanggal Transfer</Label>
                    <Input
                      id="tr-date"
                      type="date"
                      hasError={Boolean(transferForm.formState.errors.date)}
                      {...transferForm.register("date")}
                    />
                    <FieldError
                      message={transferForm.formState.errors.date?.message}
                    />
                  </div>
                  <div>
                    <Label htmlFor="tr-note">Catatan (Opsional)</Label>
                    <Input
                      id="tr-note"
                      placeholder="Mis. Top up ShopeePay, tarik tunai..."
                      maxLength={255}
                      hasError={Boolean(transferForm.formState.errors.note)}
                      {...transferForm.register("note")}
                    />
                    <FieldError
                      message={transferForm.formState.errors.note?.message}
                    />
                  </div>
                </div>
              </form>
            )}

            {/* SUB-MODE B: MUTASI / SETTLEMENT COD */}
            {transferMode === "COD" && !isEditing && (
              <form
                id="cod-settlement-form"
                onSubmit={codForm.handleSubmit(onSubmitCod)}
                className="space-y-4"
                noValidate
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label htmlFor="cod-from">Dompet Terpotong (Aplikasi)</Label>
                    <Select
                      id="cod-from"
                      hasError={Boolean(codForm.formState.errors.fromWalletId)}
                      {...codForm.register("fromWalletId")}
                    >
                      <option value="">Pilih dompet asal...</option>
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({formatIDR(w.currentBalance)})
                        </option>
                      ))}
                    </Select>
                    <FieldError
                      message={codForm.formState.errors.fromWalletId?.message}
                    />
                  </div>

                  <div>
                    <Label htmlFor="cod-to">Dompet Penerima (Tunai)</Label>
                    <Select
                      id="cod-to"
                      hasError={Boolean(codForm.formState.errors.toWalletId)}
                      {...codForm.register("toWalletId")}
                    >
                      <option value="">Pilih dompet tujuan...</option>
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({formatIDR(w.currentBalance)})
                        </option>
                      ))}
                    </Select>
                    <FieldError
                      message={codForm.formState.errors.toWalletId?.message}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label htmlFor="cod-deducted">
                      Saldo Terpotong di Aplikasi
                    </Label>
                    <Controller
                      control={codForm.control}
                      name="deductedAmount"
                      render={({ field }) => (
                        <CurrencyInput
                          id="cod-deducted"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="51000"
                          hasError={Boolean(
                            codForm.formState.errors.deductedAmount
                          )}
                        />
                      )}
                    />
                    <FieldError
                      message={codForm.formState.errors.deductedAmount?.message}
                    />
                  </div>

                  <div>
                    <Label htmlFor="cod-received">Total Tunai Diterima</Label>
                    <Controller
                      control={codForm.control}
                      name="cashReceived"
                      render={({ field }) => (
                        <CurrencyInput
                          id="cod-received"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="63000"
                          hasError={Boolean(
                            codForm.formState.errors.cashReceived
                          )}
                        />
                      )}
                    />
                    <FieldError
                      message={codForm.formState.errors.cashReceived?.message}
                    />
                  </div>
                </div>

                {/* Kategori Pendapatan (wajib jika tunai diterima > saldo terpotong) */}
                {(cNetIncomeCents === null || cNetIncomeCents > 0n) && (
                  <div>
                    <Label htmlFor="cod-income-cat">
                      Kategori Pendapatan (Selisih Ongkir/COD)
                    </Label>
                    <Select
                      id="cod-income-cat"
                      hasError={Boolean(
                        codForm.formState.errors.incomeCategoryId
                      )}
                      {...codForm.register("incomeCategoryId")}
                    >
                      <option value="">Pilih kategori pemasukan...</option>
                      {incomeCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                    <FieldError
                      message={
                        codForm.formState.errors.incomeCategoryId?.message
                      }
                    />
                  </div>
                )}

                {/* Live Calculation Preview COD */}
                {cFromWallet &&
                  cToWallet &&
                  cDeductedCents !== null &&
                  cReceivedCents !== null &&
                  cNetIncomeCents !== null &&
                  cNetIncomeCents >= 0n &&
                  cFromAfter !== null &&
                  cToAfter !== null && (
                    <div className="rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-3.5 space-y-2 text-xs">
                      <p className="font-semibold text-[var(--foreground)]">
                        Pratinjau Perhitungan COD
                      </p>
                      <div className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-[var(--foreground-secondary)]">
                          Mutasi / Transfer ({cFromWallet.name} →{" "}
                          {cToWallet.name})
                        </span>
                        <span className="font-semibold text-sky-700 dark:text-sky-300">
                          {formatIDR(centsToDecimalString(cDeductedCents))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-[var(--foreground-secondary)]">
                          Pendapatan Bersih (Otomatis)
                        </span>
                        <span className="font-semibold text-[var(--income)]">
                          + {formatIDR(centsToDecimalString(cNetIncomeCents))}
                        </span>
                      </div>
                      <div className="border-t border-[var(--border-subtle)] pt-1.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[var(--muted-foreground)]">
                            Estimasi {cFromWallet.name}
                          </span>
                          <span
                            className={
                              cInsufficient
                                ? "font-semibold text-[var(--expense)]"
                                : "font-medium text-[var(--foreground)]"
                            }
                          >
                            {formatIDR(centsToDecimalString(cFromAfter))}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[var(--muted-foreground)]">
                            Estimasi {cToWallet.name}
                          </span>
                          <span className="font-medium text-[var(--income)]">
                            {formatIDR(centsToDecimalString(cToAfter))}
                          </span>
                        </div>
                      </div>
                      {cOutcome.status === "blocked" && (
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--expense)] pt-1">
                          <AlertTriangle className="size-3.5 shrink-0" />
                          <span>
                            Saldo {cFromWallet.name} tidak mencukupi untuk
                            potongan COD. Aktifkan mode &ldquo;Izinkan Saldo Minus&rdquo;
                            di halaman Dompet jika ini dompet driver/talangan.
                          </span>
                        </p>
                      )}
                      {cOutcome.status === "overdraft_limit_exceeded" && (
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--expense)] pt-1">
                          <AlertTriangle className="size-3.5 shrink-0" />
                          <span>
                            Potongan COD melebihi batas maksimal minus{" "}
                            {cFromWallet.name} (maks. -{formatIDR(cOutcome.limit)}).
                          </span>
                        </p>
                      )}
                      {cOutcome.status === "overdraft_allowed" && (
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 pt-1">
                          <Info className="size-3.5 shrink-0" />
                          <span>
                            Saldo {cFromWallet.name} akan menjadi{" "}
                            {formatIDR(centsToDecimalString(cFromAfter))} (tercatat
                            sebagai talangan COD/kewajiban sementara).
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label htmlFor="cod-date">Tanggal</Label>
                    <Input
                      id="cod-date"
                      type="date"
                      hasError={Boolean(codForm.formState.errors.date)}
                      {...codForm.register("date")}
                    />
                    <FieldError
                      message={codForm.formState.errors.date?.message}
                    />
                  </div>
                  <div>
                    <Label htmlFor="cod-note">Catatan (Opsional)</Label>
                    <Input
                      id="cod-note"
                      placeholder="Mis. Orderan ShopeeFood COD..."
                      maxLength={255}
                      hasError={Boolean(codForm.formState.errors.note)}
                      {...codForm.register("note")}
                    />
                    <FieldError
                      message={codForm.formState.errors.note?.message}
                    />
                  </div>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
