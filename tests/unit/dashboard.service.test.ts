import {
  AssetLiquidity,
  Prisma,
  TransactionType,
  WalletClassification,
  WalletType,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  wallet: {
    findMany: vi.fn(),
  },
  transaction: {
    groupBy: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  getDashboardSummary,
  getFinancialSummary,
  getMonthWeekBucket,
} from "@/services/dashboard.service";

describe("dashboard.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("menghitung ringkasan saldo, cashflow bulanan bebas TRANSFER, kategori, dan seri 6 bulan secara presisi", async () => {
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-1",
        userId: "user-a",
        name: "BCA",
        type: WalletType.BANK,
        classification: WalletClassification.ASSET,
        liquidityTier: AssetLiquidity.CASH_LIQUID,
        initialBalance: new Prisma.Decimal("5000000.00"),
        currentBalance: new Prisma.Decimal("5750000.05"),
        currency: "IDR",
        color: "#2563EB",
        icon: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    // Panggilan pertama: windowTransactions (6 bulan), kedua: recentTransactions
    mockPrisma.transaction.findMany
      .mockResolvedValueOnce([
        {
          id: "tx-nov",
          type: TransactionType.INCOME,
          amount: new Prisma.Decimal("500000.00"),
          date: new Date("2026-11-15T10:00:00.000Z"),
          category: { id: "c-inc", name: "Gaji", color: "#2C7F75", icon: "cat-salary" },
        },
        {
          id: "tx-dec-1",
          type: TransactionType.INCOME,
          amount: new Prisma.Decimal("500000.10"),
          date: new Date("2026-12-01T08:00:00.000Z"),
          category: { id: "c-inc", name: "Gaji", color: "#2C7F75", icon: "cat-salary" },
        },
        {
          id: "tx-dec-trf",
          type: TransactionType.TRANSFER,
          amount: new Prisma.Decimal("1000000.00"),
          date: new Date("2026-12-03T08:00:00.000Z"),
          category: null,
        },
        {
          id: "tx-dec-2",
          type: TransactionType.EXPENSE,
          amount: new Prisma.Decimal("200000.00"),
          date: new Date("2026-12-05T12:00:00.000Z"),
          category: { id: "c-food", name: "Makanan & Minuman", color: "#E5484D", icon: "cat-food" },
        },
        {
          id: "tx-dec-3",
          type: TransactionType.EXPENSE,
          amount: new Prisma.Decimal("50000.05"),
          date: new Date("2026-12-05T18:00:00.000Z"),
          category: { id: "c-trans", name: "Transportasi", color: "#F59E0B", icon: "cat-transport" },
        },
      ])
      .mockResolvedValueOnce([
        {
          id: "tx-dec-3",
          walletId: "w-1",
          toWalletId: null,
          categoryId: "c-trans",
          type: TransactionType.EXPENSE,
          amount: new Prisma.Decimal("50000.05"),
          date: new Date("2026-12-05T18:00:00.000Z"),
          note: "Ojek online",
          createdAt: new Date("2026-12-05T18:00:00.000Z"),
          wallet: { name: "BCA" },
          toWallet: null,
          category: { name: "Transportasi", color: "#F59E0B", icon: "cat-transport" },
        },
      ]);

    const summary = await getDashboardSummary("user-a", "2026-12");

    expect(summary.month).toBe("2026-12");
    expect(summary.totalBalance).toBe("5750000.05");
    // TRANSFER 1.000.000 tidak masuk hitungan pemasukan maupun pengeluaran!
    expect(summary.monthlyIncome).toBe("500000.10");
    expect(summary.monthlyExpense).toBe("250000.05");
    expect(summary.netCashflow).toBe("250000.05");
    expect(summary.byCategory).toHaveLength(2);
    expect(summary.recentTransactions).toHaveLength(1);
    expect(summary.weeklySeries).toEqual([
      {
        week: 1,
        label: "M1",
        rangeLabel: "1–7",
        income: "500000.10",
        expense: "250000.05",
        net: "250000.05",
      },
      {
        week: 2,
        label: "M2",
        rangeLabel: "8–14",
        income: "0.00",
        expense: "0.00",
        net: "0.00",
      },
      {
        week: 3,
        label: "M3",
        rangeLabel: "15–21",
        income: "0.00",
        expense: "0.00",
        net: "0.00",
      },
      {
        week: 4,
        label: "M4",
        rangeLabel: "22–31",
        income: "0.00",
        expense: "0.00",
        net: "0.00",
      },
    ]);
  });

  it("memetakan tanggal 1–31 ke 4 bucket mingguan tetap (M1–M4) secara akurat", () => {
    expect(getMonthWeekBucket(1)).toBe(1);
    expect(getMonthWeekBucket(7)).toBe(1);
    expect(getMonthWeekBucket(8)).toBe(2);
    expect(getMonthWeekBucket(14)).toBe(2);
    expect(getMonthWeekBucket(15)).toBe(3);
    expect(getMonthWeekBucket(21)).toBe(3);
    expect(getMonthWeekBucket(22)).toBe(4);
    expect(getMonthWeekBucket(31)).toBe(4);
  });

  it("getFinancialSummary menghitung Net Worth, rasio likuiditas, aset vs liabilitas, dan cashflow bebas TRANSFER", async () => {
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        classification: WalletClassification.ASSET,
        liquidityTier: AssetLiquidity.CASH_LIQUID,
        currentBalance: new Prisma.Decimal("6000000.00"),
      },
      {
        classification: WalletClassification.ASSET,
        liquidityTier: AssetLiquidity.INVESTMENT_FIXED,
        currentBalance: new Prisma.Decimal("4000000.00"),
      },
      {
        classification: WalletClassification.LIABILITY,
        liquidityTier: null,
        currentBalance: new Prisma.Decimal("2500000.00"),
      },
    ]);

    mockPrisma.transaction.groupBy.mockResolvedValue([
      {
        type: TransactionType.INCOME,
        _sum: { amount: new Prisma.Decimal("8000000.00") },
      },
      {
        type: TransactionType.EXPENSE,
        _sum: { amount: new Prisma.Decimal("3500000.00") },
      },
    ]);

    const fin = await getFinancialSummary("user-a", "2026-12");

    expect(fin.totalAssets).toBe("10000000.00");
    expect(fin.liquidAssets).toBe("6000000.00");
    expect(fin.investmentAssets).toBe("4000000.00");
    expect(fin.totalLiabilities).toBe("2500000.00");
    expect(fin.netWorth).toBe("7500000.00");
    expect(fin.liquidityRatio).toBe(60);
    expect(fin.monthlyIncome).toBe("8000000.00");
    expect(fin.monthlyExpense).toBe("3500000.00");
    expect(fin.netCashflow).toBe("4500000.00");
  });

  it("menolak format bulan tidak valid dengan 400 VALIDATION_ERROR", async () => {
    await expect(getDashboardSummary("user-a", "12-2026")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
  });
});
