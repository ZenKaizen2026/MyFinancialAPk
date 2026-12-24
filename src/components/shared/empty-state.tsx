"use client";

import * as React from "react";
import Image from "next/image";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  compact?: boolean;
}

/**
 * Empty State resmi (`MF-EMPTY-01`) memakai `/images/empty-state-finance.webp`
 * dengan fallback otomatis ke lingkaran frosted glass + ikon kustom `nav-wallets`.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  className,
  compact = false,
}: EmptyStateProps) {
  const [imageError, setImageError] = React.useState(false);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "py-6 px-4" : "py-10 px-6",
        className
      )}
    >
      {!imageError ? (
        <div className="mb-4 overflow-hidden rounded-2xl dark:ring-1 dark:ring-white/10">
          <Image
            src="/images/empty-state-finance.webp"
            alt="Belum ada data keuangan"
            width={compact ? 136 : 180}
            height={compact ? 102 : 135}
            onError={() => setImageError(true)}
            className="object-contain"
          />
        </div>
      ) : (
        <div className="mb-4 flex size-16 items-center justify-center rounded-full surface-acrylic text-[var(--primary)]">
          <MyFinancialIcon name="nav-wallets" size={32} />
        </div>
      )}

      <h3 className="text-base font-medium text-[var(--foreground)]">{title}</h3>
      <p className="mt-1 max-w-xs text-[13px] text-[var(--muted-foreground)]">
        {description}
      </p>

      {actionLabel && onAction && (
        <Button
          variant="primary"
          size="sm"
          onClick={onAction}
          className="mt-4"
        >
          <MyFinancialIcon name="act-add-plus" size={16} />
          <span>{actionLabel}</span>
        </Button>
      )}
    </div>
  );
}
