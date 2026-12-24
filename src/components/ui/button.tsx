import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "rounded-[var(--radius-pill)] bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] hover:shadow-[var(--shadow-primary-glow)]",
        glass:
          "rounded-[var(--radius-pill)] bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md text-[var(--foreground)] hover:bg-[var(--surface-card)]",
        secondary:
          "rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] text-[var(--foreground)] border border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]",
        ghost:
          "rounded-[var(--radius-pill)] bg-transparent text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]",
        destructive:
          "rounded-[var(--radius-pill)] bg-[var(--expense)] text-white hover:opacity-90",
        icon:
          "size-11 rounded-full bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md text-[var(--foreground)] hover:bg-[var(--surface-card)]",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-10 px-5 text-sm",
        lg: "h-11 px-6 text-sm",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  loadingText?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      isLoading = false,
      loadingText,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const resolvedSize = variant === "icon" && !size ? "icon" : size;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={cn(buttonVariants({ variant, size: resolvedSize }), className)}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>{loadingText ?? "Memproses..."}</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

export { buttonVariants };
