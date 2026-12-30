"use client";

import * as React from "react";
import { useFinance } from "@/components/providers/finance-provider";
import { cn } from "@/lib/utils";

interface CircularLoaderProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "size-12",
  md: "size-20",
  lg: "size-24",
} as const;

/**
 * Orbital Circular Loader (adaptasi referensi `animation-circularLoader.mp4`),
 * diselaraskan penuh dengan Design System Deep Fintech Teal MyFinancial (Light & Dark Mode).
 */
export function CircularLoader({
  label = "Memuat data keuangan...",
  size = "lg",
  className,
}: CircularLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn("flex flex-col items-center justify-center gap-4", className)}
    >
      <div className={cn("relative flex items-center justify-center", SIZE_MAP[size])}>
        {/* Ambient radial glow di balik cincin */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full blur-xl opacity-55 dark:opacity-70"
          style={{
            background:
              "radial-gradient(circle, var(--primary-accent) 0%, transparent 70%)",
          }}
        />

        {/* Cincin orbital 3D-tilt */}
        <div className="mf-loader-tilt relative flex size-full items-center justify-center rounded-full border border-[var(--primary)]/25 bg-[var(--surface-card)]/70 dark:bg-[#0B1917]/80 shadow-[var(--shadow-primary-glow)] backdrop-blur-md">
          {/* Dual arc sweep */}
          <svg
            viewBox="0 0 80 80"
            aria-hidden="true"
            className="mf-loader-arc absolute inset-0 size-full"
          >
            <defs>
              <linearGradient id="mfLoaderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--primary-accent)" stopOpacity="1" />
                <stop offset="65%" stopColor="var(--primary)" stopOpacity="0.85" />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="url(#mfLoaderGrad)"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeDasharray="138 78"
            />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="var(--primary-accent)"
              strokeOpacity="0.32"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="34 182"
              strokeDashoffset="-155"
            />
          </svg>

          {/* Orb inti yang berdenyut lembut */}
          <span
            aria-hidden="true"
            className="mf-loader-core relative flex size-3.5 items-center justify-center rounded-full bg-[var(--primary)] shadow-[0_0_16px_var(--primary-accent)]"
          >
            <span className="size-1.5 rounded-full bg-white/95" />
          </span>
        </div>
      </div>

      {label && (
        <p className="text-xs sm:text-sm font-medium tracking-[-0.01em] text-[var(--foreground-secondary)]">
          {label}
        </p>
      )}
    </div>
  );
}

/**
 * Overlay loading awal untuk App Shell Dashboard:
 * - Tampil saat data awal masih dimuat (`isInitialLoading === true`) agar angka Rp 0 tidak berkedip.
 * - Begitu frontend siap (`isInitialLoading === false`), fade-out halus tepat 0.5 detik (500ms) lalu langsung hilang.
 */
export function DashboardLoadingGate() {
  const { isInitialLoading } = useFinance();
  const [rendered, setRendered] = React.useState(true);
  const [fadingOut, setFadingOut] = React.useState(false);

  React.useEffect(() => {
    if (isInitialLoading) {
      setRendered(true);
      setFadingOut(false);
      return;
    }

    setFadingOut(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, 500);

    return () => window.clearTimeout(timer);
  }, [isInitialLoading]);

  if (!rendered) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-canvas)]/92 backdrop-blur-md transition-all duration-500 ease-out",
        fadingOut ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100"
      )}
    >
      <CircularLoader label="Menyiapkan ringkasan keuanganmu..." />
    </div>
  );
}
