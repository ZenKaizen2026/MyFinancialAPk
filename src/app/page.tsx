import Image from "next/image";
import Link from "next/link";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { HeroStageLoader } from "@/components/landing/hero-stage-loader";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface LandingFeatureCard {
  label: string;
  image: string;
  imageAlt: string;
  prefix: string;
  emphasis1: string;
  middle: string;
  emphasis2: string;
}

const MVP_FEATURES: LandingFeatureCard[] = [
  {
    label: "01 · MULTI-DOMPET",
    image: "/images/feature-multi-dompet.webp",
    imageAlt: "Ilustrasi pengelolaan multi-dompet dan rekening MyFinancial",
    prefix: "Pantau ",
    emphasis1: "BCA, GoPay, dan tunai",
    middle: " dalam satu tempat dengan ",
    emphasis2: "akurasi Decimal.",
  },
  {
    label: "02 · ARUS KAS",
    image: "/images/feature-cashflow.webp",
    imageAlt: "Ilustrasi visualisasi arus kas dan grafik keuangan MyFinancial",
    prefix: "Baca tren ",
    emphasis1: "pemasukan dan pengeluaran",
    middle: " bulanan lewat grafik yang ",
    emphasis2: "tenang & jelas.",
  },
  {
    label: "03 · KATEGORI & LAPORAN",
    image: "/images/feature-kategori-laporan.webp",
    imageAlt: "Ilustrasi pengelompokan kategori dan laporan keuangan MyFinancial",
    prefix: "Kelompokkan ",
    emphasis1: "kategori harianmu",
    middle: " dan tinjau ringkasan saldo ",
    emphasis2: "kapan saja.",
  },
];

/**
 * Landing Page MyFinancial (`/`) — Revisi Day 1 Pasca-Deploy:
 * - Hero terpusat vertikal: Judul → Stage 3D Lazy-Load → Deskripsi → CTA.
 * - 3 Kartu Fitur bergaya inset-media non-putih berbasis Design Tokens (`--surface-subtle` & `--bg-canvas`).
 */
export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--foreground)] overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-canvas-wash"
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Navbar Melayang */}
        <header className="flex h-20 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)] font-semibold text-sm">
              MF
            </span>
            <span className="text-base font-semibold tracking-[-0.02em]">
              MyFinancial
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "glass", size: "md" }))}
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "primary", size: "md" }),
                "hidden sm:inline-flex"
              )}
            >
              Mulai Gratis
            </Link>
          </div>
        </header>

        {/* Hero Section (Terpusat Vertikal) */}
        <main className="py-10 sm:py-14 space-y-20 sm:space-y-24">
          <section className="mx-auto flex max-w-4xl flex-col items-center text-center space-y-8">
            <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.025em] leading-[1.1] text-[var(--foreground)]">
              Pantau Arus Kas &amp; Saldo Lebih Tenang
            </h1>

            {/* Stage 3D/Interaktif Lazy-Loaded di Tengah */}
            <div className="w-full max-w-2xl mx-auto">
              <HeroStageLoader />
            </div>

            <div className="flex flex-col items-center space-y-6">
              <p className="max-w-2xl text-base sm:text-lg text-[var(--foreground-secondary)] leading-relaxed">
                Catat pemasukan, pengeluaran, dan saldo lintas dompet dalam satu
                dashboard bersih yang nyaman dipandang di Light maupun Dark Mode.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/register"
                  className={cn(buttonVariants({ variant: "primary", size: "lg" }))}
                >
                  <span>Mulai Gratis</span>
                </Link>
                <Link
                  href="/dashboard"
                  className={cn(buttonVariants({ variant: "glass", size: "lg" }))}
                >
                  <MyFinancialIcon name="nav-dashboard" size={20} />
                  <span>Lihat Demo Dashboard</span>
                </Link>
              </div>
            </div>
          </section>

          {/* 3 Kartu Fitur Inti MVP — Gaya Inset Media Non-Putih (Design Tokens) */}
          <section aria-label="Fitur Utama MVP" className="space-y-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
                Dirancang untuk Kejelasan
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--foreground)]">
                Semua yang kamu butuhkan untuk kendali finansial harian
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {MVP_FEATURES.map((feat) => (
                <article
                  key={feat.label}
                  className="group flex flex-col rounded-[28px] p-3 bg-[linear-gradient(180deg,var(--surface-subtle)_0%,var(--bg-canvas)_100%)] border border-[var(--glass-pill-border)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-all duration-200 hover:-translate-y-0.5"
                >
                  {/* Inset Media Window (16:10) */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-hover)]">
                    <Image
                      src={feat.image}
                      alt={feat.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-white/35 dark:ring-white/10"
                    />
                  </div>

                  {/* Editorial Highlight Copy */}
                  <div className="px-3 pt-4 pb-3 space-y-2">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)]">
                      {feat.label}
                    </p>
                    <p className="text-base sm:text-[17px] leading-[1.45] tracking-[-0.01em] text-[var(--muted-foreground)]">
                      {feat.prefix}
                      <strong className="font-semibold text-[var(--foreground)]">
                        {feat.emphasis1}
                      </strong>
                      {feat.middle}
                      <strong className="font-semibold text-[var(--foreground)]">
                        {feat.emphasis2}
                      </strong>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* CTA Penutup */}
          <section className="pb-12">
            <Card
              variant="hero"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 p-7 sm:p-10"
            >
              <div className="max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-white">
                  Siap merapikan arus kas pribadimu hari ini?
                </h2>
                <p className="mt-2 text-sm sm:text-base text-white/80">
                  Buat akun dalam hitungan detik atau coba langsung tampilan dashboard interaktif.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center rounded-[var(--radius-pill)] bg-white px-6 text-sm font-semibold text-[var(--primary)] hover:bg-white/90 transition-colors"
                >
                  Daftar Sekarang
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-[var(--radius-pill)] border border-white/35 bg-white/10 px-6 text-sm font-medium text-white backdrop-blur-md hover:bg-white/20 transition-colors"
                >
                  Masuk
                </Link>
              </div>
            </Card>
          </section>
        </main>
      </div>
    </div>
  );
}
