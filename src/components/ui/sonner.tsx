"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";

/**
 * Toaster global adaptif Light & Dark Mode (`sonner`) dengan kontras tinggi.
 */
export function AcrylicToaster() {
  const { resolvedTheme } = useTheme();
  const activeTheme = resolvedTheme === "dark" ? "dark" : "light";

  return (
    <Toaster
      theme={activeTheme}
      position="bottom-right"
      duration={4000}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-[var(--radius-inner)] surface-popover !text-[var(--foreground)] !border-[var(--border-input)]",
          title: "!text-sm !font-semibold !text-[var(--foreground)]",
          description: "!text-xs !text-[var(--foreground-secondary)]",
          closeButton:
            "!bg-[var(--surface-subtle)] !text-[var(--foreground)] !border-[var(--border-input)] hover:!bg-[var(--surface-hover)]",
          success: "!border-[var(--income)]/40",
          error: "!border-[var(--expense)]/40",
        },
      }}
    />
  );
}
