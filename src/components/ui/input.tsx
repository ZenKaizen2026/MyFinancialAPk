import * as React from "react";
import { AlertCircle, ChevronDown, Eye, EyeOff, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, leftIcon, type = "text", ...props }, ref) => {
    const inputElement = (
      <input
        ref={ref}
        type={type}
        aria-invalid={hasError || undefined}
        className={cn(
          "flex h-11 w-full rounded-[var(--radius-input)] bg-[var(--surface-subtle)] border border-[var(--border-input)] px-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:border-[var(--primary)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          leftIcon && "pl-10",
          hasError &&
            "border-[var(--expense)] bg-[var(--expense-bg)]/30 focus-visible:ring-[var(--expense)]",
          className
        )}
        {...props}
      />
    );

    if (!leftIcon) {
      return inputElement;
    }

    return (
      <div className="relative w-full">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] flex items-center"
        >
          {leftIcon}
        </span>
        {inputElement}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  hasError?: boolean;
  leftIcon?: React.ReactNode;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, hasError, leftIcon, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);

    return (
      <div className="relative w-full">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] flex items-center"
        >
          {leftIcon ?? <Lock className="size-4" strokeWidth={1.75} />}
        </span>
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          aria-invalid={hasError || undefined}
          className={cn(
            "flex h-11 w-full rounded-[var(--radius-input)] bg-[var(--surface-subtle)] border border-[var(--border-input)] pl-10 pr-11 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:border-[var(--primary)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError &&
              "border-[var(--expense)] bg-[var(--expense-bg)]/30 focus-visible:ring-[var(--expense)]",
            className
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          title={visible ? "Sembunyikan password" : "Tampilkan password"}
          className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          {visible ? (
            <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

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
