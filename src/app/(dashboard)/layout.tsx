import { redirect } from "next/navigation";
import { FinanceProvider } from "@/components/providers/finance-provider";
import { TransactionModal } from "@/components/forms/transaction-modal";
import { ReportsAcrylicModal } from "@/components/layout/reports-acrylic-modal";
import { SidebarRail } from "@/components/layout/sidebar-rail";
import { Topbar } from "@/components/layout/topbar";
import { DashboardLoadingGate } from "@/components/shared/circular-loader";
import { getRequiredSession } from "@/lib/auth";

/**
 * App Shell Template (`docs/DESIGN.md` Tahap 4.1) untuk seluruh rute privat:
 * `/dashboard`, `/transactions`, `/cashflow`, `/wallets`, `/expenses`, `/categories`.
 * Zero import pustaka 3D di seluruh rute ini.
 */
export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getRequiredSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <FinanceProvider>
      <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--foreground)] overflow-x-clip">
        {/* Ambient Top Gradient Wash (non-putih lembut di Light, Deep Forest Slate di Dark) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-canvas-wash"
        />

        <div className="relative z-10 flex min-h-screen flex-col">
          <Topbar />

          <div className="flex flex-1">
            <SidebarRail />

            <main className="flex-1 min-w-0 px-4 pb-28 pt-2 lg:px-8 lg:pb-10">
              <div className="mx-auto max-w-[1440px]">{children}</div>
            </main>
          </div>
        </div>

        {/* Circular Loader Awal (transisi keluar 0.5 detik saat data siap) */}
        <DashboardLoadingGate />

        {/* Global Acrylic Modals */}
        <TransactionModal />
        <ReportsAcrylicModal />
      </div>
    </FinanceProvider>
  );
}
