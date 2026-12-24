"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Membersihkan input pengguna menjadi format string desimal valid (`"150000.00"` atau `"150000"`).
 */
export function sanitizeCurrencyInput(raw: string): string {
  const normalized = raw.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const parts = normalized.split(".");
  if (parts.length <= 1) return parts[0] ?? "";
  const whole = parts[0] ?? "0";
  const frac = parts.slice(1).join("").slice(0, 2);
  return `${whole}.${frac}`;
}

export function normalizeToDecimalString(raw: string): string {
  const clean = sanitizeCurrencyInput(raw);
  if (!clean) return "";
  const [whole = "0", frac = ""] = clean.split(".");
  const normalizedWhole = whole.replace(/^0+(?=\d)/, "") || "0";
  const paddedFrac = frac.padEnd(2, "0").slice(0, 2);
  return `${normalizedWhole}.${paddedFrac}`;
}

export interface CurrencyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (decimalString: string) => void;
  hasError?: boolean;
}

/**
 * Input nominal Rupiah dengan prefix `Rp`, font `tabular-nums`,
 * dan sanitasi otomatis menuju string desimal presisi (`Decimal(15,2)`).
 */
export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, onBlur, hasError, className, placeholder = "0", ...props }, ref) => {
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange(sanitizeCurrencyInput(event.target.value));
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      if (value.trim()) {
        onChange(normalizeToDecimalString(value));
      }
      onBlur?.(event);
    };

    return (
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 text-sm font-medium text-[var(--muted-foreground)] select-none"
        >
          Rp
        </span>
        <input
          ref={ref}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-invalid={hasError || undefined}
          className={cn(
            "flex h-11 w-full rounded-[var(--radius-input)] bg-[var(--surface-subtle)] border border-[var(--border-input)] pl-11 pr-3.5 text-sm font-medium tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:border-[var(--primary)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError &&
              "border-[var(--expense)] bg-[var(--expense-bg)]/30 focus-visible:ring-[var(--expense)]",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);

CurrencyInput.displayName = "CurrencyInput";
