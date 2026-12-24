import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums whitespace-nowrap",
  {
    variants: {
      variant: {
        income: "bg-[var(--income-bg)] text-[var(--income)]",
        expense: "bg-[var(--expense-bg)] text-[var(--expense)]",
        warning: "bg-[var(--warning-bg)] text-[var(--warning)]",
        "chart-pill": "bg-[var(--primary)] text-[var(--primary-foreground)]",
        neutral:
          "bg-[var(--surface-subtle)] text-[var(--muted-foreground)] border border-[var(--border-subtle)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
