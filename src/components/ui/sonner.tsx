"use client";

import { Toaster } from "sonner";

/**
 * Toaster global bergaya Frosted Acrylic Glass (`sonner`).
 */
export function AcrylicToaster() {
  return (
    <Toaster
      position="bottom-right"
      duration={4000}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-[var(--radius-inner)] surface-acrylic !text-[var(--foreground)] !border-[var(--acrylic-border)]",
          title: "!text-sm !font-medium !text-[var(--foreground)]",
          description: "!text-xs !text-[var(--muted-foreground)]",
        },
      }}
    />
  );
}
