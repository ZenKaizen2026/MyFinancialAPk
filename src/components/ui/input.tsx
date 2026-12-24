import * as React from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        aria-invalid={hasError || undefined}
        className={cn(
          "flex h-11 w-full rounded-[var(--radius-input)] bg-[var(--surface-subtle)] border border-[var(--border-input)] px-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:border-[var(--primary)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          hasError &&
            "border-[var(--expense)] bg-[var(--expense-bg)]/30 focus-visible:ring-[var(--expense)]",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError, children, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          aria-invalid={hasError || undefined}
          className={cn(
            "flex h-11 w-full appearance-none rounded-[var(--radius-input)] bg-[var(--surface-subtle)] border border-[var(--border-input)] pl-3.5 pr-10 text-sm text-[var(--foreground)] transition-colors cursor-pointer",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:border-[var(--primary)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError &&
              "border-[var(--expense)] bg-[var(--expense-bg)]/30 focus-visible:ring-[var(--expense)]",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-[var(--muted-foreground)]"
        />
      </div>
    );
  }
);
Select.displayName = "Select";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5",
        className
      )}
      {...props}
    />
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--expense)]"
    >
      <AlertCircle className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
