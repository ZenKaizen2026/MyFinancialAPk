import { Prisma, TransactionType } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createBudgetSchema,
  updateBudgetSchema,
} from "@/lib/validations";

const mockPrisma = vi.hoisted(() => ({
  category: {
    findFirst: vi.fn(),
  },
  budget: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  transaction: {
    groupBy: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createBudget,
  deleteBudget,
  evaluateBudgetAlertStatus,
  listBudgets,
  updateBudget,
} from "@/services/budget.service";

describe("budget.service & budget.schema", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("memvalidasi payload createBudget dan updateBudget dengan Zod", () => {
    const valid = createBudgetSchema.parse({
      categoryId: "c-food",
      month: "2026-12",
      limitAmount: "1500000.00",
    });
    expect(valid.alertThreshold).toBe(80);

    expect(() =>
      createBudgetSchema.parse({
        categoryId: "c-food",
        month: "12-2026",
        limitAmount: "1500000.00",
      }),
    ).toThrow();

    expect(() =>
      createBudgetSchema.parse({
        categoryId: "c-food",
        month: "2026-12",
        limitAmount: "0.00",
      }),
    ).toThrow();

    expect(() =>
      createBudgetSchema.parse({
        categoryId: "c-food",
        month: "2026-12",
        limitAmount: "100000.00",
        alertThreshold: 120,
      }),
    ).toThrow();

    expect(() => updateBudgetSchema.parse({})).toThrow();
  });

  it("menghitung status peringatan SAFE, WARNING, dan EXCEEDED secara presisi dengan BigInt", () => {
    expect(evaluateBudgetAlertStatus(50000000n, 100000000n, 80)).toBe("SAFE");
    expect(evaluateBudgetAlertStatus(80000000n, 100000000n, 80)).toBe("WARNING");
    expect(evaluateBudgetAlertStatus(100000000n, 100000000n, 80)).toBe("WARNING");
    expect(evaluateBudgetAlertStatus(100000001n, 100000000n, 80)).toBe("EXCEEDED");
  });

  it("listBudgets menggabungkan pengeluaran EXPENSE bulanan dan mengembalikan status peringatan akurat", async () => {
    mockPrisma.budget.findMany.mockResolvedValue([
      {
        id: "b-food",
        categoryId: "c-food",
        month: "2026-12",
        limitAmount: new Prisma.Decimal("1000000.00"),
        alertThreshold: 80,
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        category: { name: "Makanan & Minuman", color: "#E5484D", icon: "cat-food" },
      },
      {
        id: "b-shop",
        categoryId: "c-shop",
        month: "2026-12",
        limitAmount: new Prisma.Decimal("500000.00"),
        alertThreshold: 80,
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        category: { name: "Belanja", color: "#8B5CF6", icon: "cat-shopping" },
      },
    ]);

    mockPrisma.transaction.groupBy.mockResolvedValue([
      {
        categoryId: "c-food",
        _sum: { amount: new Prisma.Decimal("850000.00") },
      },
      {
        categoryId: "c-shop",
        _sum: { amount: new Prisma.Decimal("600000.00") },
      },
    ]);

    const result = await listBudgets("user-a", "2026-12");

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      categoryName: "Makanan & Minuman",
      spentAmount: "850000.00",
      remainingAmount: "150000.00",
      usagePercentage: 85,
      alertStatus: "WARNING",
    });
    expect(result[1]).toMatchObject({
      categoryName: "Belanja",
      spentAmount: "600000.00",
      remainingAmount: "-100000.00",
      usagePercentage: 120,
      alertStatus: "EXCEEDED",
    });

    // Pastikan hanya transaksi EXPENSE yang dihitung (TRANSFER/INCOME dikecualikan)
    expect(mockPrisma.transaction.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user-a",
          type: TransactionType.EXPENSE,
        }),
      }),
    );
  });

  it("menolak anggaran untuk kategori INCOME (400) dan duplikat kategori+bulan (409)", async () => {
    mockPrisma.category.findFirst.mockResolvedValueOnce({
      id: "c-inc",
      type: TransactionType.INCOME,
    });
    mockPrisma.budget.findFirst.mockResolvedValueOnce(null);

    await expect(
      createBudget("user-a", {
        categoryId: "c-inc",
        month: "2026-12",
        limitAmount: "2000000.00",
        alertThreshold: 80,
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    mockPrisma.category.findFirst.mockResolvedValueOnce({
      id: "c-food",
      type: TransactionType.EXPENSE,
    });
    mockPrisma.budget.findFirst.mockResolvedValueOnce({ id: "b-dup" });

    await expect(
      createBudget("user-a", {
        categoryId: "c-food",
        month: "2026-12",
        limitAmount: "1000000.00",
        alertThreshold: 80,
      }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
  });

  it("anti-IDOR: User A tidak bisa membuat, mengubah, atau menghapus anggaran milik User B", async () => {
    mockPrisma.category.findFirst.mockResolvedValue(null);
    mockPrisma.budget.findFirst.mockResolvedValue(null);

    await expect(
      createBudget("user-a", {
        categoryId: "cat-milik-user-b",
        month: "2026-12",
        limitAmount: "500000.00",
        alertThreshold: 80,
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });

    await expect(
      updateBudget("user-a", "budget-milik-user-b", { limitAmount: "999999.00" }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });

    await expect(
      deleteBudget("user-a", "budget-milik-user-b"),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });
});
