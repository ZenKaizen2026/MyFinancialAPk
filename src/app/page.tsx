import Link from "next/link";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { HeroStageLoader } from "@/components/landing/hero-stage-loader";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const MVP_FEATURES = [
  {
    icon: "nav-wallets" as const,
    title: "Multi-Dompet & Rekening",
    description:
      "Pantau saldo BCA, e-wallet GoPay, hingga dompet tunai secara terpadu dengan akurasi Decimal tanpa selisih koma.",
  },
  {
    icon: "nav-cashflow" as const,
    title: "Visualisasi Arus Kas",
    description:
      "Pahami perbandingan pemasukan, pengeluaran, dan surplus bulanan lewat grafik interaktif yang tenang dan mudah dibaca.",
  },
  {
    icon: "nav-reports" as const,
    title: "Kategori & Laporan Akrilik",
    description:
      "Kelompokkan transaksi harian dengan kategori kustom Indonesia dan tinjau ringkasan keuangan kapan saja.",
  },
];

/**
 * Landing Page MyFinancial (`/`) sesuai `docs/DESIGN.md` Tahap 4.6.
 * Memuat stage 3D/interaktif secara lazy-load (`ssr: false`) dengan fallback gambar statis `.webp`.
 */
export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--foreground)] overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[680px] bg-canvas-wash"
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

        {/* Hero Section (2 Kolom) */}
        <main className="py-10 sm:py-16 space-y-16 sm:space-y-24">
          <section className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
            <div className="lg:col-span-6 space-y-6">
              <Badge variant="income" className="px-3 py-1 text-xs">
                Keuangan Pribadi Modern • IDR Presisi
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.025em] leading-[1.1] text-[var(--foreground)]">
                Pantau Arus Kas &amp; Saldo Lebih Tenang
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[var(--foreground-secondary)] leading-relaxed">
                Catat pemasukan, pengeluaran, dan saldo lintas dompet dalam satu
                dashboard bersih yang nyaman dipandang di Light maupun Dark Mode.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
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

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm text-[var(--muted-foreground)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-[var(--primary)]" />
                  Akurasi Decimal (15,2)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-[var(--primary)]" />
                  Multi-Dompet IDR
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-[var(--primary)]" />
                  Light &amp; Dark Mode
                </span>
              </div>
            </div>

            {/* Stage 3D/Interaktif Lazy-Loaded */}
            <div className="lg:col-span-6">
              <HeroStageLoader />
            </div>
          </section>

          {/* 3 Kartu Fitur Inti MVP */}
          <section aria-label="Fitur Utama MVP" className="space-y-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--primary)]">
                Dirancang untuk Kejelasan
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--foreground)]">
                Semua yang kamu butuhkan untuk kendali finansial harian
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {MVP_FEATURES.map((feat) => (
                <Card key={feat.title} variant="acrylic" className="space-y-3.5">
                  <span className="flex size-12 items-center justify-center rounded-[var(--radius-inner)] bg-[var(--primary-soft)] text-[var(--primary)]">
                    <MyFinancialIcon name={feat.icon} size={24} />
                  </span>
                  <h3 className="text-lg font-medium text-[var(--foreground)]">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                    {feat.description}
                  </p>
                </Card>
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
