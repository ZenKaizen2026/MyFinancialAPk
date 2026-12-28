import { Prisma, TransactionType, WalletClassification } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { centsToDecimalString, decimalStringToCents } from "@/lib/money";

interface MockWallet {
  id: string;
  userId: string;
  name: string;
  classification: WalletClassification;
  currentBalance: Prisma.Decimal;
}

interface MockCategory {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
}

interface MockTransaction {
  id: string;
  userId: string;
  walletId: string;
  toWalletId: string | null;
  categoryId: string | null;
  transferGroupId: string | null;
  type: TransactionType;
  amount: Prisma.Decimal;
  date: Date;
  note: string | null;
  createdAt: Date;
}

const state = {
  wallets: new Map<string, MockWallet>(),
  categories: new Map<string, MockCategory>(),
  transactions: new Map<string, MockTransaction>(),
  seq: 1,
};

function resetState() {
  state.wallets.clear();
  state.categories.clear();
  state.transactions.clear();
  state.seq = 1;

  state.wallets.set("w-shopee", {
    id: "w-shopee",
    userId: "user-1",
    name: "Wallet Shopee",
    classification: WalletClassification.ASSET,
    currentBalance: new Prisma.Decimal("52188.00"),
  });

  state.wallets.set("w-tunai", {
    id: "w-tunai",
    userId: "user-1",
    name: "Tunai",
    classification: WalletClassification.ASSET,
    currentBalance: new Prisma.Decimal("121000.00"),
  });

  state.categories.set("cat-ojol", {
    id: "cat-ojol",
    userId: "user-1",
    name: "Pendapatan Ojol",
    type: TransactionType.INCOME,
    icon: "cat-salary",
    color: "#236D64",
    isDefault: false,
  });
}

function hydrateTx(tx: MockTransaction) {
  const wallet = state.wallets.get(tx.walletId)!;
  const toWallet = tx.toWalletId ? state.wallets.get(tx.toWalletId) ?? null : null;
  const category = tx.categoryId ? state.categories.get(tx.categoryId) ?? null : null;
  return {
    ...tx,
    wallet: { name: wallet.name },
    toWallet: toWallet ? { name: toWallet.name } : null,
    category: category
      ? { name: category.name, color: category.color, icon: category.icon }
      : null,
  };
}

const txClient = {
  wallet: {
    findMany: vi.fn(async ({ where }: { where: { userId: string; id: { in: string[] } } }) => {
      return Array.from(state.wallets.values()).filter(
        (w) => w.userId === where.userId && where.id.in.includes(w.id),
      );
    }),
    update: vi.fn(
      async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { currentBalance: Prisma.Decimal };
      }) => {
        const w = state.wallets.get(where.id)!;
        w.currentBalance = data.currentBalance;
        return w;
      },
    ),
  },
  category: {
    findFirst: vi.fn(
      async ({
        where,
      }: {
        where: {
          id?: string;
          userId: string;
          type?: TransactionType;
          name?: { equals: string; mode: string };
        };
      }) => {
        return (
          Array.from(state.categories.values()).find((c) => {
            if (c.userId !== where.userId) return false;
            if (where.id && c.id !== where.id) return false;
            if (where.type && c.type !== where.type) return false;
            if (
              where.name &&
              c.name.toLowerCase() !== where.name.equals.toLowerCase()
            ) {
              return false;
            }
            return true;
          }) ?? null
        );
      },
    ),
    create: vi.fn(async ({ data }: { data: Omit<MockCategory, "id"> }) => {
      const created: MockCategory = { id: `cat-${state.seq++}`, ...data };
      state.categories.set(created.id, created);
      return created;
    }),
  },
  transaction: {
    findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => {
      const tx = state.transactions.get(where.id);
      if (!tx || tx.userId !== where.userId) return null;
      return tx;
    }),
    findMany: vi.fn(
      async ({
        where,
      }: {
        where: { userId: string; transferGroupId?: string };
      }) => {
        return Array.from(state.transactions.values()).filter((t) => {
          if (t.userId !== where.userId) return false;
          if (
            where.transferGroupId !== undefined &&
            t.transferGroupId !== where.transferGroupId
          ) {
            return false;
          }
          return true;
        });
      },
    ),
    create: vi.fn(
      async ({
        data,
      }: {
        data: Omit<MockTransaction, "id" | "createdAt">;
      }) => {
        const created: MockTransaction = {
          id: `tx-${state.seq++}`,
          ...data,
          createdAt: new Date("2026-12-28T10:00:00.000Z"),
        };
        state.transactions.set(created.id, created);
        return hydrateTx(created);
      },
    ),
    delete: vi.fn(async ({ where }: { where: { id: string } }) => {
      const tx = state.transactions.get(where.id);
      state.transactions.delete(where.id);
      return tx;
    }),
    deleteMany: vi.fn(
      async ({ where }: { where: { userId: string; id: { in: string[] } } }) => {
        let count = 0;
        for (const id of where.id.in) {
          const tx = state.transactions.get(id);
          if (tx && tx.userId === where.userId) {
            state.transactions.delete(id);
            count += 1;
          }
        }
        return { count };
      },
    ),
  },
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (cb: (tx: typeof txClient) => Promise<unknown>) =>
      cb(txClient),
    ),
  },
}));

import {
  createCodSettlement,
  createTransfer,
  deleteTransaction,
} from "@/services/transaction.service";

function computeSnapshot() {
  let netWorth = 0n;
  for (const w of state.wallets.values()) {
    netWorth += decimalStringToCents(w.currentBalance.toString());
  }
  let totalIncome = 0n;
  let totalExpense = 0n;
  for (const tx of state.transactions.values()) {
    if (tx.type === TransactionType.TRANSFER) continue;
    const amt = decimalStringToCents(tx.amount.toString());
    if (tx.type === TransactionType.INCOME) totalIncome += amt;
    if (tx.type === TransactionType.EXPENSE) totalExpense += amt;
  }
  return {
    shopee: centsToDecimalString(
      decimalStringToCents(state.wallets.get("w-shopee")!.currentBalance.toString()),
    ),
    tunai: centsToDecimalString(
      decimalStringToCents(state.wallets.get("w-tunai")!.currentBalance.toString()),
    ),
    totalIncome: centsToDecimalString(totalIncome),
    totalExpense: centsToDecimalString(totalExpense),
    netWorth: centsToDecimalString(netWorth),
  };
}

describe("Fase 5 — Verifikasi Skenario Nyata Transfer Antar Dompet & Settlement COD", () => {
  beforeEach(() => {
    resetState();
    vi.clearAllMocks();
  });

  it("menjalankan Aksi 1 (COD), Aksi 2 (Transfer + Admin Fee), dan Aksi 3 (Hapus Transfer Rollback) secara presisi", async () => {
    // Kondisi Awal
    expect(computeSnapshot()).toEqual({
      shopee: "52188.00",
      tunai: "121000.00",
      totalIncome: "0.00",
      totalExpense: "0.00",
      netWorth: "173188.00",
    });

    // Aksi 1 (Mode COD): Saldo terpotong = Rp 51.000, Tunai diterima = Rp 63.000
    const codRes = await createCodSettlement("user-1", {
      fromWalletId: "w-shopee",
      toWalletId: "w-tunai",
      deductedAmount: "51000.00",
      cashReceived: "63000.00",
      incomeCategoryId: "cat-ojol",
      date: "2026-12-28T12:00:00.000Z",
      note: "Orderan ShopeeFood COD",
    });

    expect(codRes.transfer.type).toBe(TransactionType.TRANSFER);
    expect(codRes.transfer.amount).toBe("51000.00");
    expect(codRes.incomeTransaction?.type).toBe(TransactionType.INCOME);
    expect(codRes.incomeTransaction?.amount).toBe("12000.00");
    expect(codRes.transferGroupId).toBeTruthy();

    expect(computeSnapshot()).toEqual({
      shopee: "1188.00",
      tunai: "184000.00",
      totalIncome: "12000.00",
      totalExpense: "0.00",
      netWorth: "185188.00",
    });

    // Aksi 2 (Transfer + Biaya Admin): Transfer Rp 50.000 dari Tunai ke Wallet Shopee, adminFee Rp 1.000
    const transferRes = await createTransfer("user-1", {
      fromWalletId: "w-tunai",
      toWalletId: "w-shopee",
      amount: "50000.00",
      adminFee: "1000.00",
      date: "2026-12-28T13:00:00.000Z",
      note: "Top-up saldo driver",
    });

    expect(transferRes.transfer.type).toBe(TransactionType.TRANSFER);
    expect(transferRes.transfer.amount).toBe("50000.00");
    expect(transferRes.adminFeeTransaction?.type).toBe(TransactionType.EXPENSE);
    expect(transferRes.adminFeeTransaction?.amount).toBe("1000.00");
    expect(transferRes.transferGroupId).toBeTruthy();

    expect(computeSnapshot()).toEqual({
      shopee: "51188.00",
      tunai: "133000.00",
      totalIncome: "12000.00",
      totalExpense: "1000.00",
      netWorth: "184188.00",
    });

    // Aksi 3 (Hapus Transfer Aksi 2): Kedua record (TRANSFER + EXPENSE adminFee) terhapus & saldo rollback persis ke setelah Aksi 1
    const delRes = await deleteTransaction("user-1", transferRes.transfer.id);
    expect(delRes.deletedIds).toHaveLength(2);

    expect(computeSnapshot()).toEqual({
      shopee: "1188.00",
      tunai: "184000.00",
      totalIncome: "12000.00",
      totalExpense: "0.00",
      netWorth: "185188.00",
    });
  });

  it("hanya membuat TRANSFER tanpa INCOME pada Mode COD ketika tunai diterima === saldo terpotong", async () => {
    const res = await createCodSettlement("user-1", {
      fromWalletId: "w-shopee",
      toWalletId: "w-tunai",
      deductedAmount: "20000.00",
      cashReceived: "20000.00",
      date: "2026-12-28T14:00:00.000Z",
    });

    expect(res.transfer.amount).toBe("20000.00");
    expect(res.incomeTransaction).toBeNull();
    expect(computeSnapshot().totalIncome).toBe("0.00");
    expect(computeSnapshot().netWorth).toBe("173188.00");
  });

  it("menolak transfer jika saldo dompet asal tidak cukup untuk nominal + biaya admin", async () => {
    await expect(
      createTransfer("user-1", {
        fromWalletId: "w-shopee",
        toWalletId: "w-tunai",
        amount: "52000.00",
        adminFee: "1000.00",
        date: "2026-12-28T15:00:00.000Z",
      }),
    ).rejects.toThrow("Saldo dompet tidak mencukupi");
  });
});
