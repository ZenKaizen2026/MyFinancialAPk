"use client";

import * as React from "react";
import Image from "next/image";
import { useTheme } from "next-themes";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { formatIDR } from "@/lib/money";

/**
 * Visual 3D/Interaktif Ringan khusus Landing Page (`/`).
 * Memadukan fallback resmi `/images/hero-3d-fallback-light.webp` & `dark.webp`
 * dengan kartu akrilik melayang responsif kursor (`perspective` 3D ringan, hemat GPU,
 * otomatis non-aktif jika `prefers-reduced-motion` aktif).
 */
export default function HeroStage() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [tilt, setTilt] = React.useState({ rx: 0, ry: 0 });

  React.useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";
  const fallbackSrc = isDark
    ? "/images/hero-3d-fallback-dark.webp"
    : "/images/hero-3d-fallback-light.webp";

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 10).toFixed(2)),
      ry: Number((x * 12).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative aspect-[16/10] w-full select-none"
      style={{ perspective: "1200px" }}
    >
      <div
        className="relative h-full w-full rounded-[var(--radius-modal)] overflow-hidden surface-acrylic transition-transform duration-200 ease-out"
        style={{
          transform: reducedMotion
            ? undefined
            : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Lapisan visual dasar fallback statis light/dark */}
        <Image
          src={fallbackSrc}
          alt="Pratinjau 3D antarmuka MyFinancial bergaya kaca akrilik"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />

        {/* Overlay halus untuk keterbacaan kartu akrilik mengambang */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)]/55 via-transparent to-transparent"
        />

        {/* Floating Acrylic Card 1: Total Saldo */}
        <div
          className="absolute left-4 bottom-4 sm:left-6 sm:bottom-6 w-[210px] sm:w-[245px] rounded-[var(--radius-card)] surface-acrylic p-4"
          style={{ transform: reducedMotion ? undefined : "translateZ(28px)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--muted-foreground)]">
              Total Saldo
            </span>
            <span className="rounded-full bg-[var(--income-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--income)] tabular-nums">
              +8.8%
            </span>
          </div>
          <p className="mt-1.5 text-lg sm:text-xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--foreground)]">
            {formatIDR("28400000.00")}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
            4 dompet tersinkron presisi
          </p>
        </div>

        {/* Floating Acrylic Card 2: Cash Flow Pill */}
        <div
          className="hidden sm:flex absolute right-5 top-5 items-center gap-2.5 rounded-[var(--radius-pill)] surface-acrylic px-3.5 py-2"
          style={{ transform: reducedMotion ? undefined : "translateZ(36px)" }}
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
            <MyFinancialIcon name="nav-cashflow" size={16} />
          </span>
          <div className="leading-tight">
            <p className="text-[10px] text-[var(--muted-foreground)]">Arus Kas Bersih</p>
            <p className="text-xs font-semibold tabular-nums text-[var(--foreground)]">
              +{formatIDR("7180000.00")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
