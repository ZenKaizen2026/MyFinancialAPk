"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MyFinancialIcon,
  type MyFinancialIconName,
} from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { cn } from "@/lib/utils";

interface NavItem {
  id: string;
  label: string;
  href?: string;
  icon: MyFinancialIconName;
  action?: "reports";
}

const ACTIVE_NAV_ITEMS: readonly NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "nav-dashboard" },
  { id: "transactions", label: "Transaksi", href: "/transactions", icon: "nav-transactions" },
  { id: "cashflow", label: "Arus Kas", href: "/cashflow", icon: "nav-cashflow" },
  { id: "wallets", label: "Dompet", href: "/wallets", icon: "nav-wallets" },
  { id: "expenses", label: "Pengeluaran", href: "/expenses", icon: "nav-expenses" },
  { id: "reports", label: "Laporan", icon: "nav-reports", action: "reports" },
];

const RESERVED_NAV_ITEMS: readonly {
  id: string;
  label: string;
  icon: MyFinancialIconName;
}[] = [
  { id: "ai-assistant", label: "AI Assistant — Segera hadir (Pasca-MVP)", icon: "nav-ai-assistant" },
  { id: "recommendations", label: "Recommendations — Segera hadir (Pasca-MVP)", icon: "nav-recommendations" },
];

/**
 * Desktop (`>= 1024px`): Floating Icon Rail kiri (6 ikon aktif + 2 slot pasca-MVP non-aktif).
 * Mobile (`< 1024px`): Floating Bottom Pill Dock bergaya `.surface-acrylic`.
 */
export function SidebarRail() {
  const pathname = usePathname();
  const { openReportsModal, openCreateTransactionModal } = useFinance();

  const isRouteActive = (href?: string) => {
    if (!href) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Desktop Floating Icon Rail */}
      <aside
        aria-label="Navigasi utama"
        className="hidden lg:flex w-[88px] shrink-0 flex-col items-center pt-4 pb-8"
      >
        <nav className="sticky top-24 flex flex-col items-center gap-3">
          {ACTIVE_NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);

            if (item.action === "reports") {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={openReportsModal}
                  aria-label={item.label}
                  title={item.label}
                  className={cn(
                    "group relative flex size-11 items-center justify-center rounded-full border transition-all duration-150 cursor-pointer",
                    "bg-[var(--glass-pill-bg)] border-[var(--glass-pill-border)] backdrop-blur-md text-[var(--foreground-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--primary)]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  )}
                >
                  <MyFinancialIcon name={item.icon} size={24} />
                  <span className="pointer-events-none absolute left-14 z-40 hidden whitespace-nowrap rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] px-2.5 py-1 text-xs font-medium text-[var(--tooltip-fg)] shadow-lg group-hover:block">
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href ?? "/dashboard"}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                title={item.label}
                className={cn(
                  "group relative flex size-11 items-center justify-center rounded-full border transition-all duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                  active
                    ? "bg-[var(--primary)] border-transparent text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)]"
                    : "bg-[var(--glass-pill-bg)] border-[var(--glass-pill-border)] backdrop-blur-md text-[var(--foreground-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--primary)]"
                )}
              >
                <MyFinancialIcon name={item.icon} size={24} />
                <span className="pointer-events-none absolute left-14 z-40 hidden whitespace-nowrap rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] px-2.5 py-1 text-xs font-medium text-[var(--tooltip-fg)] shadow-lg group-hover:block">
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Pemisah tipis sebelum slot pasca-MVP */}
          <div className="my-1 h-px w-6 bg-[var(--border-input)]" aria-hidden="true" />

          {/* 2 Slot Terpesan Pasca-MVP (AI Assistant & Recommendations) */}
          {RESERVED_NAV_ITEMS.map((item) => (
            <div key={item.id} className="group relative">
              <button
                type="button"
                disabled
                aria-label={item.label}
                title={item.label}
                className="flex size-11 items-center justify-center rounded-full bg-[var(--glass-pill-bg)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] opacity-45 cursor-not-allowed"
              >
                <MyFinancialIcon name={item.icon} size={24} />
              </button>
              <span className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 z-40 hidden whitespace-nowrap rounded-[var(--radius-tile)] bg-[var(--tooltip-bg)] px-2.5 py-1 text-xs font-medium text-[var(--tooltip-fg)] shadow-lg group-hover:block">
                {item.label}
              </span>
            </div>
          ))}
        </nav>
      </aside>

      {/* Mobile Floating Bottom Pill Dock (< 1024px) */}
      <nav
        aria-label="Navigasi mobile"
        className="lg:hidden fixed bottom-4 inset-x-4 z-40 mx-auto max-w-md h-16 rounded-[var(--radius-pill)] surface-acrylic flex items-center justify-around px-2"
      >
        <Link
          href="/dashboard"
          aria-label="Dashboard"
          className={cn(
            "flex size-11 items-center justify-center rounded-full transition-colors",
            isRouteActive("/dashboard")
              ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)]"
              : "text-[var(--foreground-secondary)] hover:text-[var(--primary)]"
          )}
        >
          <MyFinancialIcon name="nav-dashboard" size={24} />
        </Link>
        <Link
          href="/transactions"
          aria-label="Transaksi"
          className={cn(
            "flex size-11 items-center justify-center rounded-full transition-colors",
            isRouteActive("/transactions")
              ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)]"
              : "text-[var(--foreground-secondary)] hover:text-[var(--primary)]"
          )}
        >
          <MyFinancialIcon name="nav-transactions" size={24} />
        </Link>
        <button
          type="button"
          onClick={() => openCreateTransactionModal("EXPENSE")}
          aria-label="Catat transaksi baru"
          className="flex size-12 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)] active:scale-95 transition-transform cursor-pointer"
        >
          <MyFinancialIcon name="act-add-plus" size={24} />
        </button>
        <Link
          href="/cashflow"
          aria-label="Arus Kas"
          className={cn(
            "flex size-11 items-center justify-center rounded-full transition-colors",
            isRouteActive("/cashflow")
              ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)]"
              : "text-[var(--foreground-secondary)] hover:text-[var(--primary)]"
          )}
        >
          <MyFinancialIcon name="nav-cashflow" size={24} />
        </Link>
        <Link
          href="/wallets"
          aria-label="Dompet"
          className={cn(
            "flex size-11 items-center justify-center rounded-full transition-colors",
            isRouteActive("/wallets")
              ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)]"
              : "text-[var(--foreground-secondary)] hover:text-[var(--primary)]"
          )}
        >
          <MyFinancialIcon name="nav-wallets" size={24} />
        </Link>
      </nav>
    </>
  );
}
