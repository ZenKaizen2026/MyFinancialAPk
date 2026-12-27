"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";
import { formatIDR } from "@/lib/money";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "M";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "F";
  return `${first}${second}`.toUpperCase();
}

/**
 * Topbar Global MyFinancial sesuai aturan kustomisasi `docs/DESIGN.md`:
 * - Kiri: Logo + 1 wide pill `Expenses` sendirian menempel tepat di samping logo, diperlebar ke kanan.
 * - Tanpa pill `AI Agents` & `Recommendations` (dipindah ke slot sidebar).
 * - Kanan: ThemeToggle, Profil dropdown, Notifikasi, Pengaturan.
 */
export function Topbar() {
  const router = useRouter();
  const { user, summary, openReportsModal } = useFinance();
  const [profileOpen, setProfileOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    setProfileOpen(false);
    try {
      await signOut();
      toast.success("Berhasil keluar dari akun.");
    } catch {
      toast.error("Gagal memutus sesi, mengarahkan ke halaman masuk.");
    }
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 h-20 px-4 lg:px-8 flex items-center justify-between gap-3">
      {/* Kiri: Logo + 1 Wide Pill Expenses menempel tepat di samping logo */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
        <Link
          href="/dashboard"
          aria-label="MyFinancial Dashboard"
          className="flex items-center gap-2.5 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)] font-semibold text-sm tracking-tight">
            MF
          </span>
          <span className="hidden xl:inline text-base font-semibold tracking-[-0.02em] text-[var(--foreground)]">
            MyFinancial
          </span>
        </Link>

        {/* Wide Pill Expenses sendirian menempel tepat di samping logo */}
        <Link
          href="/expenses"
          className="group flex h-11 flex-1 min-w-0 max-w-[230px] sm:flex-none sm:min-w-[260px] md:min-w-[320px] items-center justify-between gap-2 sm:gap-3 rounded-[var(--radius-pill)] bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md px-3 sm:px-4 text-sm text-[var(--foreground)] shadow-[var(--shadow-card)] hover:bg-[var(--surface-card)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          <span className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
              <MyFinancialIcon name="nav-expenses" size={16} />
            </span>
            <span className="font-medium truncate text-xs sm:text-sm">Expenses</span>
          </span>
          <span className="text-xs sm:text-sm font-semibold tabular-nums text-[var(--foreground-secondary)] group-hover:text-[var(--primary)] transition-colors whitespace-nowrap">
            {formatIDR(summary.totalExpense)}
          </span>
        </Link>
      </div>

      {/* Kanan: ThemeToggle, Profil Dropdown, Notifikasi, Pengaturan */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <ThemeToggle />

        <Button
          variant="icon"
          size="icon"
          aria-label="Notifikasi"
          title="Notifikasi"
          className="hidden sm:inline-flex"
          onClick={() =>
            toast.info("Belum ada notifikasi baru", {
              description: "Ringkasan arus kas bulan ini berjalan normal.",
            })
          }
        >
          <MyFinancialIcon name="act-notification" size={20} />
        </Button>

        <Button
          variant="icon"
          size="icon"
          aria-label="Pengaturan Kategori"
          title="Pengaturan & Kategori"
          className="hidden md:inline-flex"
          onClick={() => router.push("/categories")}
        >
          <MyFinancialIcon name="act-settings" size={20} />
        </Button>

        {/* Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            className="flex h-11 items-center gap-2.5 rounded-[var(--radius-pill)] bg-[var(--glass-pill-bg)] border border-[var(--glass-pill-border)] backdrop-blur-md pl-1.5 pr-3 text-left transition-colors hover:bg-[var(--surface-card)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-semibold text-[var(--primary-foreground)]">
              {getInitials(user.name)}
            </span>
            <span className="hidden sm:flex flex-col leading-tight">
              <span className="text-xs font-medium text-[var(--foreground)] max-w-[110px] truncate">
                {user.name}
              </span>
              <span className="text-[11px] text-[var(--muted-foreground)]">
                Akun Pribadi
              </span>
            </span>
            <ChevronDown
              strokeWidth={1.75}
              aria-hidden="true"
              className="size-4 text-[var(--muted-foreground)]"
            />
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 rounded-[var(--radius-inner)] surface-popover p-2 z-50 text-[var(--foreground)]"
            >
              <div className="px-3 py-2.5 border-b border-[var(--border-subtle)] mb-1">
                <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                  {user.name}
                </p>
                <p className="text-xs font-medium text-[var(--foreground-secondary)] truncate mt-0.5">
                  {user.email}
                </p>
              </div>
              <Link
                href="/wallets"
                role="menuitem"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 rounded-[var(--radius-tile)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <MyFinancialIcon name="nav-wallets" size={16} />
                <span>Kelola Dompet</span>
              </Link>
              <Link
                href="/categories"
                role="menuitem"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 rounded-[var(--radius-tile)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <MyFinancialIcon name="act-settings" size={16} />
                <span>Kelola Kategori</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  openReportsModal();
                }}
                className="flex w-full items-center gap-2.5 rounded-[var(--radius-tile)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                <MyFinancialIcon name="nav-reports" size={16} />
                <span>Laporan Keuangan</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="mt-1 flex w-full items-center gap-2.5 rounded-[var(--radius-tile)] px-3 py-2 text-sm font-medium text-[var(--expense)] hover:bg-[var(--expense-bg)] transition-colors cursor-pointer"
              >
                <MyFinancialIcon name="act-logout" size={16} />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
