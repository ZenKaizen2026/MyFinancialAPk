"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  itemName?: string;
  confirmLabel?: string;
  isDeleting?: boolean;
  onConfirm: () => void | Promise<void>;
}

/**
 * Pop-up konfirmasi hapus standar MyFinancial menggunakan panel `.surface-acrylic`
 * (seragam dengan modal Catat Transaksi / Pemasukan / Dompet).
 */
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  itemName,
  confirmLabel = "Ya, Hapus",
  isDeleting = false,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isDeleting) onOpenChange(nextOpen);
      }}
      title={title}
      description="Tindakan ini bersifat permanen dan tidak dapat dibatalkan."
      maxWidthClassName="max-w-md"
      footer={
        <>
          <Button
            variant="ghost"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            variant="destructive"
            isLoading={isDeleting}
            loadingText="Menghapus..."
            onClick={onConfirm}
          >
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{confirmLabel}</span>
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5 rounded-[var(--radius-inner)] bg-[var(--expense-bg)]/60 border border-[var(--expense)]/25 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--expense-bg)] text-[var(--expense)]">
          <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="space-y-1 text-sm min-w-0">
          {itemName && (
            <p className="font-semibold text-[var(--foreground)] break-words">
              {itemName}
            </p>
          )}
          <p className="text-xs leading-relaxed text-[var(--foreground-secondary)]">
            {description}
          </p>
        </div>
      </div>
    </Dialog>
  );
}
