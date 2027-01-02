"use client";

import Link from "next/link";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBalanceDisplay } from "@/lib/money";
import {
  resolveWalletIcon,
  WALLET_TYPE_LABELS,
  type Wallet,
} from "@/lib/types";

interface WalletListCardProps {
  wallets: readonly Wallet[];
  onAddWallet?: () => void;
}

/**
 * Kartu Ringkasan Dompet (`Card variant="wash"` — memakai `/images/card-header-wash.webp`).
 */
export function WalletListCard({ wallets, onAddWallet }: WalletListCardProps) {
  const { isBalanceHidden } = useFinance();

  return (
    <Card variant="wash" className="flex flex-col justify-between h-full">
      <div>
        <CardHeader>
          <div>
            <CardTitle>Ringkasan Dompet</CardTitle>
            <CardDescription>Saldo lintas rekening & e-wallet</CardDescription>
          </div>
          <Link
            href="/wallets"
            className="text-xs font-medium text-[var(--primary)] hover:underline"
          >
            Kelola
          </Link>
        </CardHeader>

        {wallets.length === 0 ? (
          <EmptyState
            compact
            title="Belum ada dompet"
            description="Tambahkan rekening bank, e-wallet, atau tunai untuk mulai mencatat."
            actionLabel={onAddWallet ? "Tambah Dompet" : undefined}
            onAction={onAddWallet}
          />
        ) : (
          <div className="space-y-2.5">
            {wallets.map((wallet) => (
              <Link
                key={wallet.id}
                href="/wallets"
                className="flex items-center justify-between gap-3 rounded-[var(--radius-inner)] bg-[var(--surface-subtle)]/90 border border-[var(--border-subtle)] px-3.5 py-3 hover:bg-[var(--surface-hover)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--primary)]">
                    <MyFinancialIcon
                      name={resolveWalletIcon(wallet.type, wallet.icon)}
                      size={20}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--foreground)] truncate">
                      {wallet.name}
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {WALLET_TYPE_LABELS[wallet.type]}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold tabular-nums text-[var(--foreground)] shrink-0">
                  {formatBalanceDisplay(wallet.currentBalance, isBalanceHidden)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
