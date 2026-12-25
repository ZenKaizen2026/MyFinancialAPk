"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClassName?: string;
}

/**
 * Modal / Dialog Akrilik resmi MyFinancial (`docs/DESIGN.md` — Screenshot 4 + `glass.jpg`).
 * Menggunakan panel `.surface-acrylic` di atas backdrop blur gelap lembut.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidthClassName = "max-w-lg",
}: DialogProps) {
  const titleId = React.useId();
  const descriptionId = React.useId();

  React.useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      {/* Backdrop blur */}
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 bg-[var(--acrylic-backdrop)] backdrop-blur-md transition-opacity"
      />

      {/* Panel Akrilik */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "relative z-10 w-full rounded-[var(--radius-modal)] surface-acrylic p-5 sm:p-7 text-[var(--foreground)] max-h-[90vh] overflow-y-auto",
          maxWidthClassName
        )}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2
              id={titleId}
              className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--foreground)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-xs sm:text-sm text-[var(--muted-foreground)]"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup dialog"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-card)]/60 border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div>{children}</div>

        {footer && (
          <div className="mt-6 flex flex-wrap-reverse sm:flex-nowrap items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-[var(--border-subtle)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
