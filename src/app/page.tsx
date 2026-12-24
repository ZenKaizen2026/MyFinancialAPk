export default function HomePage() {
  return (
    <main className="min-h-screen bg-canvas-wash px-6 py-16">
      <div className="mx-auto max-w-4xl">
        <div className="surface-acrylic rounded-[var(--radius-modal)] p-8 sm:p-12">
          <span className="inline-flex items-center rounded-full bg-[var(--income-bg)] px-3 py-1 text-xs font-medium text-[var(--income)]">
            MyFinancial Web-App · Pondasi Fase 2 Aktif
          </span>
          <h1 className="mt-4 text-3xl font-medium tracking-tight text-[var(--foreground)] sm:text-5xl">
            Keuangan Pribadi Lebih Tenang, Presisi, &amp; Terukur
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
            Pondasi Next.js (App Router), TypeScript strict, Tailwind CSS v4, Design Tokens
            MyFinancial v2.0, Better Auth, Recharts, dan PostgreSQL + Prisma (Decimal) siap
            dilanjutkan ke implementasi fitur MVP pada Fase 3.
          </p>
        </div>
      </div>
    </main>
  );
}
