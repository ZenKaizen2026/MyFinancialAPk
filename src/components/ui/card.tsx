"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "default" | "hero" | "wash" | "acrylic";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = "default", children, style, ...props }, ref) => {
    const [washFailed, setWashFailed] = React.useState(false);

    const variantClass: Record<CardVariant, string> = {
      default:
        "rounded-[var(--radius-card)] bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow duration-200",
      hero:
        "rounded-[var(--radius-card)] p-5 sm:p-6 text-white relative overflow-hidden shadow-[var(--shadow-primary-glow)]",
      wash:
        "rounded-[var(--radius-card)] bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow duration-200 relative overflow-hidden",
      acrylic:
        "rounded-[var(--radius-card)] surface-acrylic p-5 sm:p-6 text-[var(--foreground)]",
    };

    const heroStyle: React.CSSProperties | undefined =
      variant === "hero"
        ? {
            background: "var(--hero-card-bg)",
            ...style,
          }
        : style;

    return (
      <div
        ref={ref}
        className={cn(variantClass[variant], className)}
        style={heroStyle}
        {...props}
      >
        {variant === "hero" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          />
        )}

        {variant === "wash" && (
          <>
            {!washFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/images/card-header-wash.webp"
                alt=""
                aria-hidden="true"
                onError={() => setWashFailed(true)}
                className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full object-cover opacity-80 dark:hidden select-none"
              />
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-20 dark:hidden"
                style={{
                  background:
                    "radial-gradient(90% 100% at 50% 0%, var(--primary-accent), transparent 80%)",
                }}
              />
            )}
            {/* Dark Mode Soft Emerald-Teal Atmospheric Wash (menggantikan gambar terang) */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden dark:block absolute inset-x-0 top-0 h-32"
              style={{
                background:
                  "radial-gradient(95% 110% at 50% 0%, rgba(82, 199, 185, 0.24) 0%, rgba(45, 212, 191, 0.08) 52%, transparent 86%)",
              }}
            />
          </>
        )}

        <div className={cn((variant === "hero" || variant === "wash") && "relative z-10")}>
          {children}
        </div>
      </div>
    );
  }
);

Card.displayName = "Card";

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center justify-between gap-3 mb-4", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        "text-[17px] sm:text-[18px] font-medium tracking-[-0.01em] text-inherit",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs text-[var(--muted-foreground)]", className)}
      {...props}
    />
  );
}
