import {
  AssetLiquidity,
  Prisma,
  TransactionType,
  WalletClassification,
  WalletType,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceError } from "@/lib/service-error";
import { createWalletSchema, updateWalletSchema } from "@/lib/validations";

interface MockWallet {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  classification: WalletClassification;
  liquidityTier: AssetLiquidity | null;
  initialBalance: Prisma.Decimal;
  currentBalance: Prisma.Decimal;
  allowNegative: boolean;
  negativeLimit: Prisma.Decimal | null;
  currency: string;
  color: string | null;
  icon: string | null;
  createdAt: Date;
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

const { state, resetState, txClient } = vi.hoisted(() => {
  const s = {
    wallets: new Map<string, MockWallet>(),
    categories: new Map<string, MockCategory>(),
    transactions: new Map<string, MockTransaction>(),
    seq: 1,
  };

  function reset() {
    s.wallets.clear();
    s.categories.clear();
    s.transactions.clear();
    s.seq = 1;

    s.wallets.set("w-driver", {
      id: "w-driver",
      userId: "user-1",
      name: "ShopeePay Driver",
      type: WalletType.EWALLET,
      classification: WalletClassification.ASSET,
      liquidityTier: AssetLiquidity.CASH_LIQUID,
      initialBalance: new Prisma.Decimal("53779.00"),
      currentBalance: new Prisma.Decimal("53779.00"),
      allowNegative: true,
      negativeLimit: null,
      currency: "IDR",
      color: null,
      icon: "wallet-shopeepay",
      createdAt: new Date("2027-01-01T00:00:00.000Z"),
    });

    s.wallets.set("w-tunai", {
      id: "w-tunai",
      userId: "user-1",
      name: "Tunai",
      type: WalletType.CASH,
      classification: WalletClassification.ASSET,
      liquidityTier: AssetLiquidity.CASH_LIQUID,
      initialBalance: new Prisma.Decimal("100000.00"),
      currentBalance: new Prisma.Decimal("100000.00"),
      allowNegative: false,
      negativeLimit: null,
      currency: "IDR",
      color: null,
      icon: "nav-wallets",
      createdAt: new Date("2027-01-01T00:00:00.000Z"),
    });

    s.categories.set("cat-cod-income", {
      id: "cat-cod-income",
      userId: "user-1",
      name: "Pendapatan Ojol",
      type: TransactionType.INCOME,
      icon: "cat-salary",
      color: "#236D64",
      isDefault: false,
    });

    s.categories.set("cat-expense", {
      id: "cat-expense",
      userId: "user-1",
      name: "Operasional",
      type: TransactionType.EXPENSE,
      icon: "cat-transport",
      color: "#E11D48",
      isDefault: false,
    });
  }

  function hydrateTx(tx: MockTransaction) {
    const wallet = s.wallets.get(tx.walletId)!;
    const toWallet = tx.toWalletId ? (s.wallets.get(tx.toWalletId) ?? null) : null;
    const category = tx.categoryId ? (s.categories.get(tx.categoryId) ?? null) : null;
    return {
      ...tx,
      wallet: { name: wallet.name },
      toWallet: toWallet ? { name: toWallet.name } : null,
      category: category
        ? { name: category.name, color: category.color, icon: category.icon }
        : null,
    };
  }

  const walletMock = {
    findFirst: vi.fn(
      async ({ where }: { where: { id?: string; userId: string; name?: { equals: string } } }) => {
        for (const w of s.wallets.values()) {
          if (w.userId !== where.userId) continue;
          if (where.id && w.id !== where.id) continue;
          if (
            where.name &&
            w.name.toLowerCase() !== where.name.equals.toLowerCase()
          ) {
            continue;
          }
          return w;
        }
        return null;
      },
    ),
    findMany: vi.fn(
      async ({ where }: { where: { userId: string; id?: { in: string[] } } }) => {
        return Array.from(s.wallets.values()).filter((w) => {
          if (w.userId !== where.userId) return false;
          if (where.id?.in && !where.id.in.includes(w.id)) return false;
          return true;
        });
      },
    ),
    update: vi.fn(
      async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<MockWallet>;
      }) => {
        const w = s.wallets.get(where.id)!;
        Object.assign(w, data);
        return w;
      },
    ),
  };

  const categoryMock = {
    findFirst: vi.fn(
      async ({ where }: { where: { id?: string; userId: string } }) => {
        for (const c of s.categories.values()) {
          if (c.userId !== where.userId) continue;
          if (where.id && c.id !== where.id) continue;
          return c;
        }
        return null;
      },
    ),
  };

  const transactionMock = {
    findFirst: vi.fn(
      async ({ where }: { where: { id: string; userId: string } }) => {
        const found = s.transactions.get(where.id);
        if (!found || found.userId !== where.userId) return null;
        return found;
      },
    ),
    findMany: vi.fn(
      async ({ where }: { where: { userId: string; transferGroupId?: string } }) => {
        return Array.from(s.transactions.values()).filter((t) => {
          if (t.userId !== where.userId) return false;
          if (where.transferGroupId && t.transferGroupId !== where.transferGroupId) {
            return false;
          }
          return true;
        });
      },
    ),
    create: vi.fn(async ({ data }: { data: Omit<MockTransaction, "id" | "createdAt"> }) => {
      const id = `tx-${s.seq++}`;
      const record: MockTransaction = {
        id,
        userId: data.userId,
        walletId: data.walletId,
        toWalletId: data.toWalletId ?? null,
        categoryId: data.categoryId ?? null,
        transferGroupId: data.transferGroupId ?? null,
        type: data.type,
        amount: data.amount,
        date: data.date,
        note: data.note ?? null,
        createdAt: new Date("2027-01-01T12:00:00.000Z"),
      };
      s.transactions.set(id, record);
      return hydrateTx(record);
    }),
    delete: vi.fn(async ({ where }: { where: { id: string } }) => {
      s.transactions.delete(where.id);
    }),
    deleteMany: vi.fn(async ({ where }: { where: { id: { in: string[] } } }) => {
      for (const id of where.id.in) {
        s.transactions.delete(id);
      }
    }),
    groupBy: vi.fn(async () => []),
  };

  return {
    state: s,
    resetState: reset,
    txClient: {
      wallet: walletMock,
      category: categoryMock,
      transaction: transactionMock,
    },
  };
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    ...txClient,
    $transaction: vi.fn(
      async <T>(cb: (client: typeof txClient) => Promise<T>): Promise<T> => cb(txClient),
    ),
  },
}));

import { getFinancialSummary } from "@/services/dashboard.service";
import {
  createCodSettlement,
  createTransaction,
  createTransfer,
  deleteTransaction,
} from "@/services/transaction.service";
import { updateWallet } from "@/services/wallet.service";

describe("Selective Negative Balance (allowNegative & negativeLimit)", () => {
  beforeEach(() => {
    resetState();
    vi.clearAllMocks();
  });

  it("validates Zod schema rules for allowNegative and negativeLimit", () => {
    const valid = createWalletSchema.parse({
      name: "ShopeePay Driver",
      type: "EWALLET",
      initialBalance: "50000.00",
      allowNegative: true,
      negativeLimit: "500000.00",
    });
    expect(valid.allowNegative).toBe(true);
    expect(valid.negativeLimit).toBe("500000.00");

    // Tidak boleh set negativeLimit jika allowNegative = false
    const invalidLimitWithoutFlag = createWalletSchema.safeParse({
      name: "Tunai",
      type: "CASH",
      initialBalance: "100000.00",
      allowNegative: false,
      negativeLimit: "100000.00",
    });
    expect(invalidLimitWithoutFlag.success).toBe(false);

    const invalidDisableWithLimit = updateWalletSchema.safeParse({
      allowNegative: false,
      negativeLimit: "200000.00",
    });
    expect(invalidDisableWithLimit.success).toBe(false);
  });

  it("handles real-world COD Shopee Driver overdraft lifecycle (53.779 -> -99.446 -> -83.446 -> 0) and keeps Net Worth accurate", async () => {
    // 1. COD terpotong Rp 153.225 di dompet driver (saldo awal 53.779) dan terima tunai 153.225
    await createCodSettlement("user-1", {
      fromWalletId: "w-driver",
      toWalletId: "w-tunai",
      deductedAmount: "153225.00",
      cashReceived: "153225.00",
      date: "2027-01-01T10:00:00.000Z",
      note: "Orderan COD besar ditalangi Shopee",
    });

    expect(state.wallets.get("w-driver")!.currentBalance.toFixed(2)).toBe("-99446.00");
    expect(state.wallets.get("w-tunai")!.currentBalance.toFixed(2)).toBe("253225.00");

    // Verifikasi Net Worth: Aset Positif = 253.225, Kewajiban Sementara = 99.446, Net Worth = 153.779 (sama persis dgn awal 53.779 + 100.000!)
    const summaryAfterCod = await getFinancialSummary("user-1", "2027-01");
    expect(summaryAfterCod.totalPositiveAssets).toBe("253225.00");
    expect(summaryAfterCod.totalShortTermLiabilities).toBe("99446.00");
    expect(summaryAfterCod.negativeWalletsCount).toBe(1);
    expect(summaryAfterCod.netWorth).toBe("153779.00");

    // 2. Masuk pendapatan orderan/ongkir Rp 16.000 ke dompet driver -> saldo jadi -83.446
    await createTransaction("user-1", {
      type: TransactionType.INCOME,
      walletId: "w-driver",
      categoryId: "cat-cod-income",
      amount: "16000.00",
      date: "2027-01-01T11:00:00.000Z",
      note: "Pendapatan ongkir",
    });

    expect(state.wallets.get("w-driver")!.currentBalance.toFixed(2)).toBe("-83446.00");

    // 3. Pelunasan selisih Rp 83.446 lewat Transfer dari Tunai -> ShopeePay Driver -> saldo kembali 0.00
    await createTransfer("user-1", {
      fromWalletId: "w-tunai",
      toWalletId: "w-driver",
      amount: "83446.00",
      adminFee: "0.00",
      date: "2027-01-01T12:00:00.000Z",
      note: "Pelunasan selisih ShopeePay Driver",
    });

    expect(state.wallets.get("w-driver")!.currentBalance.toFixed(2)).toBe("0.00");
    expect(state.wallets.get("w-tunai")!.currentBalance.toFixed(2)).toBe("169779.00");

    const summarySettled = await getFinancialSummary("user-1", "2027-01");
    expect(summarySettled.totalPositiveAssets).toBe("169779.00");
    expect(summarySettled.totalShortTermLiabilities).toBe("0.00");
    expect(summarySettled.negativeWalletsCount).toBe(0);
    expect(summarySettled.netWorth).toBe("169779.00");
  });

  it("rejects negative balance on strict wallets (allowNegative = false) and enforces negativeLimit on flexible wallets", async () => {
    // Dompet ketat (Tunai = 100.000) menolak pengeluaran 150.000
    await expect(
      createTransaction("user-1", {
        type: TransactionType.EXPENSE,
        walletId: "w-tunai",
        categoryId: "cat-expense",
        amount: "150000.00",
        date: "2027-01-01T10:00:00.000Z",
        note: "Belanja melebihi kas",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    // Dompet fleksibel dengan negativeLimit 100.000 menolak transaksi yang membuat saldo < -100.000
    state.wallets.get("w-driver")!.negativeLimit = new Prisma.Decimal("100000.00");
    await expect(
      createTransaction("user-1", {
        type: TransactionType.EXPENSE,
        walletId: "w-driver",
        categoryId: "cat-expense",
        amount: "200000.00", // 53.779 - 200.000 = -146.221 < -100.000
        date: "2027-01-01T10:00:00.000Z",
        note: "Melebihi batas minus",
      }),
    ).rejects.toBeInstanceOf(ServiceError);
  });

  it("rejects deleting an INCOME transaction if rollback would make a strict wallet negative, and blocks disabling allowNegative while balance < 0", async () => {
    // Catat pemasukan 50.000 ke Tunai (100.000 -> 150.000), lalu keluarkan 120.000 (150.000 -> 30.000)
    const incomeTx = await createTransaction("user-1", {
      type: TransactionType.INCOME,
      walletId: "w-tunai",
      categoryId: "cat-cod-income",
      amount: "50000.00",
      date: "2027-01-01T08:00:00.000Z",
    });

    await createTransaction("user-1", {
      type: TransactionType.EXPENSE,
      walletId: "w-tunai",
      categoryId: "cat-expense",
      amount: "120000.00",
      date: "2027-01-01T09:00:00.000Z",
    });

    // Menghapus income 50.000 akan membuat saldo Tunai 30.000 - 50.000 = -20.000 -> wajib ditolak!
    await expect(deleteTransaction("user-1", incomeTx.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    // Buat saldo dompet driver menjadi minus (-10.000), lalu coba matikan allowNegative -> wajib ditolak!
    state.wallets.get("w-driver")!.currentBalance = new Prisma.Decimal("-10000.00");
    await expect(
      updateWallet("user-1", "w-driver", { allowNegative: false }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
  });
});
