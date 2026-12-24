import { Prisma, TransactionType } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  wallet: {
    findFirst: vi.fn(),
  },
  category: {
    findFirst: vi.fn(),
  },
  transaction: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  listTransactions,
  updateTransaction,
} from "@/services/transaction.service";

describe("transaction.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("membuat transaksi dengan nominal Decimal presisi jika dompet & kategori valid", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-a" });
    mockPrisma.category.findFirst.mockResolvedValue({
      id: "c-exp",
      type: TransactionType.EXPENSE,
    });
    mockPrisma.transaction.create.mockResolvedValue({
      id: "tx-1",
      walletId: "w-a",
      categoryId: "c-exp",
      type: TransactionType.EXPENSE,
      amount: new Prisma.Decimal("75000.50"),
      date: new Date("2026-12-10T10:00:00.000Z"),
      note: "Makan siang",
      createdAt: new Date("2026-12-10T10:00:00.000Z"),
      wallet: { name: "GoPay" },
      category: { name: "Makanan & Minuman", color: "#E5484D", icon: "cat-food" },
    });

    const tx = await createTransaction("user-a", {
      walletId: "w-a",
      categoryId: "c-exp",
      type: "EXPENSE",
      amount: "75000.5",
      date: "2026-12-10T10:00:00.000Z",
      note: "Makan siang",
    });

    expect(tx.amount).toBe("75000.50");
    expect(tx.walletName).toBe("GoPay");
    expect(tx.categoryName).toBe("Makanan & Minuman");
  });

  it("menolak 400 VALIDATION_ERROR jika tipe kategori tidak cocok dengan tipe transaksi", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue({ id: "w-a" });
    mockPrisma.category.findFirst.mockResolvedValue({
      id: "c-inc",
      type: TransactionType.INCOME,
    });

    await expect(
      createTransaction("user-a", {
        walletId: "w-a",
        categoryId: "c-inc",
        type: "EXPENSE",
        amount: "50000.00",
        date: "2026-12-10",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
    expect(mockPrisma.transaction.create).not.toHaveBeenCalled();
  });

  it("anti-IDOR: User A tidak bisa membuat transaksi memakai dompet User B", async () => {
    mockPrisma.wallet.findFirst.mockResolvedValue(null);
    mockPrisma.category.findFirst.mockResolvedValue({
      id: "c-exp",
      type: TransactionType.EXPENSE,
    });

    await expect(
      createTransaction("user-a", {
        walletId: "wallet-milik-user-b",
        categoryId: "c-exp",
        type: "EXPENSE",
        amount: "10000.00",
        date: "2026-12-10",
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("anti-IDOR: User A tidak bisa membaca, mengubah, atau menghapus transaksi User B", async () => {
    mockPrisma.transaction.findFirst.mockResolvedValue(null);

    await expect(getTransactionById("user-a", "tx-milik-user-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
    await expect(
      updateTransaction("user-a", "tx-milik-user-b", { note: "Edit ilegal" }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
    await expect(deleteTransaction("user-a", "tx-milik-user-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("mengembalikan metadata paginasi yang akurat pada listTransactions", async () => {
    mockPrisma.transaction.findMany.mockResolvedValue([]);
    mockPrisma.transaction.count.mockResolvedValue(25);

    const res = await listTransactions("user-a", {
      from: "2026-12-01",
      to: "2026-12-31",
      type: "EXPENSE",
      search: "kopi",
      page: 2,
      limit: 10,
    });

    expect(res.meta).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
    expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user-a",
          type: "EXPENSE",
        }),
        skip: 10,
        take: 10,
      }),
    );
  });
});
