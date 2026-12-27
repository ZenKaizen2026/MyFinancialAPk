"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Wallet } from "lucide-react";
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
import { formatIDR } from "@/lib/money";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "@/lib/validations";

const TYPE_OPTIONS = [
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
] as const;

function getTodayDateInput(): string {
  return "2026-12-24";
}

/**
 * Form Modal Akrilik untuk Catat / Edit Transaksi.
 * Menggunakan React Hook Form + Zod (`transactionFormSchema`), `CurrencyInput`, dan `sonner` Toast.
 */
export function TransactionModal() {
  const router = useRouter();
  const {
    isTransactionModalOpen,
    editingTransaction,
    closeTransactionModal,
    defaultTransactionType,
    wallets,
    categories,
    createTransaction,
    updateTransaction,
  } = useFinance();

  const isEditing = Boolean(editingTransaction);
  const needsWalletFirst = !isEditing && wallets.length === 0;

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: defaultTransactionType,
      amount: "",
      walletId: wallets[0]?.id ?? "",
      categoryId: "",
      date: getTodayDateInput(),
      note: "",
    },
  });

  const watchedType = form.watch("type");
  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.type === watchedType),
    [categories, watchedType]
  );

  // Sinkronkan nilai awal setiap kali modal dibuka
  React.useEffect(() => {
    if (!isTransactionModalOpen) return;

    if (editingTransaction) {
      form.reset({
        type: editingTransaction.type,
        amount: editingTransaction.amount,
        walletId: editingTransaction.walletId,
        categoryId: editingTransaction.categoryId,
        date: editingTransaction.date.slice(0, 10),
        note: editingTransaction.note ?? "",
      });
    } else {
      const initialCategories = categories.filter(
        (c) => c.type === defaultTransactionType
      );
      form.reset({
        type: defaultTransactionType,
        amount: "",
        walletId: wallets[0]?.id ?? "",
        categoryId: initialCategories[0]?.id ?? "",
        date: getTodayDateInput(),
        note: "",
      });
    }
  }, [
    isTransactionModalOpen,
    editingTransaction,
    defaultTransactionType,
    wallets,
    categories,
    form,
  ]);

  // Pastikan categoryId selalu cocok saat tipe transaksi diganti
  React.useEffect(() => {
    const currentCategoryId = form.getValues("categoryId");
    const isStillValid = filteredCategories.some((c) => c.id === currentCategoryId);
    if (!isStillValid) {
      form.setValue("categoryId", filteredCategories[0]?.id ?? "", {
        shouldValidate: false,
      });
    }
  }, [filteredCategories, form]);

  const onSubmit = async (values: TransactionFormValues) => {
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
        toast.error("Gagal memperbarui transaksi", { description: res.message });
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
              Tambahkan minimal satu dompet (rekening bank, e-wallet, atau tunai)
              agar setiap pemasukan dan pengeluaran terhubung otomatis ke saldo.
            </p>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={isTransactionModalOpen}
      onOpenChange={(open) => {
        if (!open) closeTransactionModal();
      }}
      title={isEditing ? "Ubah Transaksi" : "Catat Transaksi Baru"}
      description="Saldo dompet dan grafik arus kas akan otomatis diperbarui secara presisi."
      footer={
        <>
          <Button variant="ghost" onClick={closeTransactionModal}>
            Batal
          </Button>
          <Button
            type="submit"
            form="transaction-form"
            variant="primary"
            isLoading={form.formState.isSubmitting}
            loadingText="Menyimpan..."
          >
            <MyFinancialIcon name="act-add-plus" size={16} />
            <span>{isEditing ? "Simpan Perubahan" : "Simpan Transaksi"}</span>
          </Button>
        </>
      }
    >
      <form
        id="transaction-form"
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        {/* 1. Segmented Tipe Transaksi */}
        <div>
          <Label>Tipe Transaksi</Label>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <Tabs
                value={field.value}
                onValueChange={field.onChange}
                options={TYPE_OPTIONS}
                aria-label="Pilih tipe transaksi"
                className="w-full grid grid-cols-2"
              />
            )}
          />
        </div>

        {/* 2. Nominal Rupiah */}
        <div>
          <Label htmlFor="tx-amount">Nominal (IDR)</Label>
          <Controller
            control={form.control}
            name="amount"
            render={({ field }) => (
              <CurrencyInput
                id="tx-amount"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="150000"
                hasError={Boolean(form.formState.errors.amount)}
              />
            )}
          />
          <FieldError message={form.formState.errors.amount?.message} />
        </div>

        {/* 3. Dompet & Kategori */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <Label htmlFor="tx-wallet">Dompet / Rekening</Label>
            <Select
              id="tx-wallet"
              hasError={Boolean(form.formState.errors.walletId)}
              {...form.register("walletId")}
            >
              <option value="">Pilih dompet...</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatIDR(w.currentBalance)})
                </option>
              ))}
            </Select>
            <FieldError message={form.formState.errors.walletId?.message} />
          </div>

          <div>
            <Label htmlFor="tx-category">Kategori</Label>
            <Select
              id="tx-category"
              hasError={Boolean(form.formState.errors.categoryId)}
              {...form.register("categoryId")}
            >
              <option value="">Pilih kategori...</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <FieldError message={form.formState.errors.categoryId?.message} />
          </div>
        </div>

        {/* 4. Tanggal */}
        <div>
          <Label htmlFor="tx-date">Tanggal Transaksi</Label>
          <Input
            id="tx-date"
            type="date"
            hasError={Boolean(form.formState.errors.date)}
            {...form.register("date")}
          />
          <FieldError message={form.formState.errors.date?.message} />
        </div>

        {/* 5. Catatan */}
        <div>
          <Label htmlFor="tx-note">Catatan (Opsional)</Label>
          <Input
            id="tx-note"
            placeholder="Mis. Makan siang nasi padang, tagihan listrik..."
            maxLength={255}
            hasError={Boolean(form.formState.errors.note)}
            {...form.register("note")}
          />
          <FieldError message={form.formState.errors.note?.message} />
        </div>
      </form>
    </Dialog>
  );
}
