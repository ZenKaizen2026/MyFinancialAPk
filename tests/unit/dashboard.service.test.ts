import { Prisma, TransactionType, WalletType } from "@prisma/client";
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

import { getDashboardSummary } from "@/services/dashboard.service";

describe("dashboard.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("menghitung ringkasan saldo, cashflow bulanan, kategori, dan seri 6 bulan secara presisi", async () => {
    mockPrisma.wallet.findMany.mockResolvedValue([
      {
        id: "w-1",
        userId: "user-a",
        name: "BCA",
        type: WalletType.BANK,
        initialBalance: new Prisma.Decimal("5000000.00"),
        currency: "IDR",
        color: "#2563EB",
        icon: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    mockPrisma.transaction.groupBy.mockResolvedValue([
      {
        walletId: "w-1",
        type: TransactionType.INCOME,
        _sum: { amount: new Prisma.Decimal("1000000.10") },
      },
      {
        walletId: "w-1",
        type: TransactionType.EXPENSE,
        _sum: { amount: new Prisma.Decimal("250000.05") },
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
          categoryId: "c-trans",
          type: TransactionType.EXPENSE,
          amount: new Prisma.Decimal("50000.05"),
          date: new Date("2026-12-05T18:00:00.000Z"),
          note: "Ojek online",
          createdAt: new Date("2026-12-05T18:00:00.000Z"),
          wallet: { name: "BCA" },
          category: { name: "Transportasi", color: "#F59E0B", icon: "cat-transport" },
        },
      ]);

    const summary = await getDashboardSummary("user-a", "2026-12");

    expect(summary.month).toBe("2026-12");
    expect(summary.totalBalance).toBe("5750000.05");
    expect(summary.monthlyIncome).toBe("500000.10");
    expect(summary.monthlyExpense).toBe("250000.05");
    expect(summary.netCashflow).toBe("250000.05");

    expect(summary.byCategory).toHaveLength(2);
    expect(summary.byCategory[0]?.categoryName).toBe("Makanan & Minuman");
    expect(summary.byCategory[0]?.total).toBe("200000.00");
    expect(summary.byCategory[0]?.percentage).toBe(79.9);

    expect(summary.monthlySeries).toHaveLength(6);
    expect(summary.monthlySeries[4]).toMatchObject({
      month: "2026-11",
      income: "500000.00",
      expense: "0.00",
      net: "500000.00",
    });
    expect(summary.monthlySeries[5]).toMatchObject({
      month: "2026-12",
      income: "500000.10",
      expense: "250000.05",
      net: "250000.05",
    });

    expect(summary.recentTransactions).toHaveLength(1);
    expect(summary.recentTransactions[0]?.amount).toBe("50000.05");
  });

  it("menolak format bulan tidak valid dengan 400 VALIDATION_ERROR", async () => {
    await expect(getDashboardSummary("user-a", "12-2026")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
  });
});
