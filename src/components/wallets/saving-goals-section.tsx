"use client";

import * as React from "react";
import { Calendar, PiggyBank, Target } from "lucide-react";
import { toast } from "sonner";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import {
  CurrencyInput,
  normalizeToDecimalString,
} from "@/components/shared/currency-input";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { formatIDR } from "@/lib/money";
import { formatShortDateID, type SavingGoal, type WalletType } from "@/lib/types";
import { isPositiveDecimalString } from "@/lib/validations";

const WALLET_LINK_MODES = [
  { value: "NEW", label: "Buat Dompet Baru" },
  { value: "EXISTING", label: "Pakai Dompet Ada" },
] as const;

type WalletLinkMode = "NEW" | "EXISTING";

/**
 * Section Target Tabungan (`Saving Goals`) di halaman `/wallets`.
 * Mendukung Opsi A: buat dompet tabungan baru otomatis ATAU hubungkan ke dompet ASSET eksisting,
 * lengkap dengan progress bar, tombol cepat Nabung (Transfer), dan pop-up konfirmasi hapus akrilik.
 */
export function SavingGoalsSection() {
  const {
    wallets,
    savingGoals,
    createSavingGoal,
    updateSavingGoal,
    deleteSavingGoal,
    openCreateTransactionModal,
  } = useFinance();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<SavingGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = React.useState<SavingGoal | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Form state
  const [name, setName] = React.useState("");
  const [targetAmount, setTargetAmount] = React.useState("");
  const [deadline, setDeadline] = React.useState("");
  const [linkMode, setLinkMode] = React.useState<WalletLinkMode>("NEW");
  const [existingWalletId, setExistingWalletId] = React.useState("");
  const [newWalletName, setNewWalletName] = React.useState("");
  const [newWalletType, setNewWalletType] =
    React.useState<Exclude<WalletType, "CREDIT_DEBT">>("BANK");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  // Hanya dompet ASSET yang belum dipakai oleh target tabungan lain
  const usedWalletIds = React.useMemo(
    () => new Set(savingGoals.map((g) => g.walletId)),
    [savingGoals]
  );

  const eligibleWallets = React.useMemo(
    () =>
      wallets.filter(
        (w) => w.classification !== "LIABILITY" && !usedWalletIds.has(w.id)
      ),
    [wallets, usedWalletIds]
  );

  const openCreate = () => {
    setEditingGoal(null);
    setName("");
    setTargetAmount("");
    setDeadline("");
    setLinkMode("NEW");
    setExistingWalletId(eligibleWallets[0]?.id ?? "");
    setNewWalletName("");
    setNewWalletType("BANK");
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (goal: SavingGoal) => {
    setEditingGoal(goal);
    setName(goal.name);
    setTargetAmount(goal.targetAmount);
    setDeadline(goal.deadline ? goal.deadline.slice(0, 10) : "");
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = "Nama target tabungan wajib diisi.";
    }
    if (!targetAmount.trim() || !isPositiveDecimalString(targetAmount)) {
      nextErrors.targetAmount = "Target nominal harus lebih besar dari Rp 0.";
    }

    if (!editingGoal) {
      if (linkMode === "EXISTING" && !existingWalletId) {
        nextErrors.walletId = "Pilih dompet aset yang tersedia.";
      }
      if (linkMode === "NEW" && !newWalletName.trim()) {
        nextErrors.newWalletName = "Nama dompet tabungan baru wajib diisi.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const normalizedTarget = normalizeToDecimalString(targetAmount);
    const isoDeadline = deadline ? `${deadline}T12:00:00.000Z` : null;

    if (editingGoal) {
      const res = await updateSavingGoal(editingGoal.id, {
        name: name.trim(),
        targetAmount: normalizedTarget,
        deadline: isoDeadline,
      });
      setIsSubmitting(false);
      if (!res.ok) {
        toast.error("Gagal memperbarui target tabungan", {
          description: res.message,
        });
        return;
      }
      toast.success(`Target "${name.trim()}" diperbarui`);
      setModalOpen(false);
      return;
    }

    const res = await createSavingGoal({
      name: name.trim(),
      targetAmount: normalizedTarget,
      deadline: isoDeadline,
      ...(linkMode === "EXISTING"
        ? { walletId: existingWalletId }
        : {
            newWallet: {
              name: newWalletName.trim(),
              type: newWalletType,
              currency: "IDR",
            },
          }),
    });

    setIsSubmitting(false);
    if (!res.ok) {
      toast.error("Gagal membuat target tabungan", {
        description: res.message,
      });
      return;
    }

    toast.success(`Target tabungan "${name.trim()}" berhasil dibuat`, {
      description:
        linkMode === "NEW"
          ? `Dompet "${newWalletName.trim()}" otomatis dibuat dan siap menerima Transfer tabungan.`
          : "Terhubung ke dompet pilihanmu.",
    });
    setModalOpen(false);
  };

  const confirmDelete = async () => {
    if (!deletingGoal) return;
    setIsDeleting(true);
    const res = await deleteSavingGoal(deletingGoal.id);
    setIsDeleting(false);

    if (!res.ok) {
      toast.error("Gagal menghapus target tabungan", {
        description: res.message,
      });
      return;
    }

    toast.success(`Target "${deletingGoal.name}" dihapus`, {
      description: `Saldo di dompet "${deletingGoal.walletName}" tetap aman dan tidak terhapus.`,
    });
    setDeletingGoal(null);
  };

  return (
    <section aria-label="Target Tabungan" className="space-y-4 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--foreground)]">
            Target Tabungan (Saving Goals)
          </h2>
          <p className="text-xs sm:text-sm text-[var(--muted-foreground)]">
            Pisahkan dana darurat atau tujuan finansial ke dompet khusus, lalu
            isi lewat Transfer agar laporan pengeluaran tetap bersih.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <PiggyBank className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Tambah Target</span>
        </Button>
      </div>

      {savingGoals.length === 0 ? (
        <Card variant="default">
          <EmptyState
            compact
            title="Belum ada target tabungan"
            description="Buat target Dana Darurat, Laptop Kerja, atau Liburan — sistem bisa otomatis membuatkan dompet tabungannya."
            actionLabel="Buat Target Pertama"
            onAction={openCreate}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savingGoals.map((goal) => {
            const pct = Math.min(100, Math.max(0, goal.progressPercentage));
            const isReached = pct >= 100;

            return (
              <Card
                key={goal.id}
                variant="default"
                className="flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--primary-soft)] text-[var(--primary)]">
                      <Target
                        className="size-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[var(--foreground)] truncate">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-[var(--muted-foreground)] truncate">
                        Dompet: {goal.walletName}
                      </p>
                    </div>
                  </div>
                  <Badge variant={isReached ? "income" : "neutral"}>
                    {pct.toFixed(pct % 1 === 0 ? 0 : 1)}%
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <span className="text-lg font-semibold text-[var(--foreground)]">
                      {formatIDR(goal.currentAmount, false)}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      dari {formatIDR(goal.targetAmount, false)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div
                    role="progressbar"
                    aria-valuenow={Math.round(pct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progres ${goal.name}`}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {goal.deadline && (
                    <p className="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
                      <Calendar className="size-3.5" strokeWidth={1.75} />
                      <span>Target: {formatShortDateID(goal.deadline)}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openCreateTransactionModal("TRANSFER")}
                  >
                    <MyFinancialIcon name="act-transfer" size={16} />
                    <span>Nabung</span>
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(goal)}
                    >
                      Ubah
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--expense)] hover:bg-[var(--expense-bg)] hover:text-[var(--expense)]"
                      onClick={() => setDeletingGoal(goal)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Akrilik Buat / Ubah Target Tabungan */}
      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingGoal ? "Ubah Target Tabungan" : "Buat Target Tabungan Baru"}
        description={
          editingGoal
            ? "Perbarui nama target, nominal tujuan, atau tenggat waktu."
            : "Hubungkan ke dompet khusus atau buat dompet tabungan baru secara otomatis."
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              form="saving-goal-form"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Menyimpan..."
            >
              <span>{editingGoal ? "Simpan Perubahan" : "Simpan Target"}</span>
            </Button>
          </>
        }
      >
        <form
          id="saving-goal-form"
          onSubmit={handleSubmit}
          className="space-y-4"
          noValidate
        >
          <div>
            <Label htmlFor="goal-name">Nama Target</Label>
            <Input
              id="goal-name"
              placeholder="Mis. Dana Darurat, Laptop Kerja, DP Motor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              hasError={Boolean(errors.name)}
            />
            <FieldError message={errors.name} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="goal-target">Target Nominal (IDR)</Label>
              <CurrencyInput
                id="goal-target"
                value={targetAmount}
                onChange={setTargetAmount}
                placeholder="10000000"
                hasError={Boolean(errors.targetAmount)}
              />
              <FieldError message={errors.targetAmount} />
            </div>

            <div>
              <Label htmlFor="goal-deadline">Tenggat (Opsional)</Label>
              <Input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          {!editingGoal && (
            <div className="space-y-3 pt-1">
              <div>
                <Label>Dompet Penyimpanan</Label>
                <Tabs
                  value={linkMode}
                  onValueChange={(val) => setLinkMode(val as WalletLinkMode)}
                  options={WALLET_LINK_MODES}
                  aria-label="Pilih mode dompet target tabungan"
                  className="w-full grid grid-cols-2"
                />
              </div>

              {linkMode === "NEW" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-[var(--radius-inner)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-3.5">
                  <div>
                    <Label htmlFor="goal-new-wallet-name">
                      Nama Dompet Baru
                    </Label>
                    <Input
                      id="goal-new-wallet-name"
                      placeholder="Mis. Kantong Dana Darurat"
                      value={newWalletName}
                      onChange={(e) => setNewWalletName(e.target.value)}
                      hasError={Boolean(errors.newWalletName)}
                    />
                    <FieldError message={errors.newWalletName} />
                  </div>
                  <div>
                    <Label htmlFor="goal-new-wallet-type">Tipe Dompet</Label>
                    <Select
                      id="goal-new-wallet-type"
                      value={newWalletType}
                      onChange={(e) =>
                        setNewWalletType(
                          e.target.value as Exclude<WalletType, "CREDIT_DEBT">
                        )
                      }
                    >
                      <option value="BANK">Rekening Bank</option>
                      <option value="EWALLET">E-Wallet</option>
                      <option value="CASH">Tunai</option>
                      <option value="INVESTMENT">Investasi</option>
                      <option value="OTHER">Lainnya</option>
                    </Select>
                  </div>
                </div>
              ) : (
                <div>
                  <Label htmlFor="goal-existing-wallet">
                    Pilih Dompet Aset Eksisting
                  </Label>
                  <Select
                    id="goal-existing-wallet"
                    value={existingWalletId}
                    onChange={(e) => setExistingWalletId(e.target.value)}
                    hasError={Boolean(errors.walletId)}
                  >
                    <option value="">Pilih dompet...</option>
                    {eligibleWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatIDR(w.currentBalance)})
                      </option>
                    ))}
                  </Select>
                  {eligibleWallets.length === 0 && (
                    <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                      Semua dompet aset sudah terhubung ke target lain. Pilih
                      tab &ldquo;Buat Dompet Baru&rdquo;.
                    </p>
                  )}
                  <FieldError message={errors.walletId} />
                </div>
              )}
            </div>
          )}
        </form>
      </Dialog>

      {/* Pop-up Konfirmasi Hapus Target Tabungan */}
      <ConfirmDeleteDialog
        open={Boolean(deletingGoal)}
        onOpenChange={(open) => {
          if (!open) setDeletingGoal(null);
        }}
        title="Hapus Target Tabungan?"
        itemName={deletingGoal?.name}
        description="Target tabungan akan dihapus, tetapi dompet dan saldo yang sudah terkumpul di dalamnya tetap aman."
        isDeleting={isDeleting}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
