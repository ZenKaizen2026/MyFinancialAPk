"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly TabOption<T>[];
  className?: string;
  "aria-label"?: string;
}

export function Tabs<T extends string>({
  value,
  onValueChange,
  options,
  className,
  "aria-label": ariaLabel = "Pilihan tampilan",
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center p-1 rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)]",
        className
      )}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onValueChange(opt.value)}
            className={cn(
              "px-3.5 py-1.5 text-xs sm:text-sm rounded-[var(--radius-pill)] transition-all duration-150 cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
              isActive
                ? "bg-[var(--surface-card)] text-[var(--foreground)] shadow-sm font-medium"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
